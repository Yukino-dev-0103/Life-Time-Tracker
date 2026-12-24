/**
 * Copy all collections (documents + indexes) of a database between two MongoDB instances.
 *
 * Usage:
 *   node scripts/migrate-mongo.js --from mongodb://127.0.0.1:27019 --to mongodb://127.0.0.1:27017 --db lifeTimeTracker
 * Optional: --overwrite (drop target collections first), --dry-run
 */
'use strict';

const path = require('path');
const { MongoClient } = require(path.join(__dirname, '..', 'packages', 'tracker', 'node_modules', 'mongodb'));

function arg(name, fallback) {
    const idx = process.argv.indexOf('--' + name);
    if (idx < 0) return fallback;
    const next = process.argv[idx + 1];
    if (!next || next.startsWith('--')) return true;
    return next;
}

const FROM = arg('from', 'mongodb://127.0.0.1:27019');
const TO = arg('to', 'mongodb://127.0.0.1:27017');
const DB_NAME = arg('db', 'lifeTimeTracker');
const OVERWRITE = !!arg('overwrite', false);
const DRY_RUN = !!arg('dry-run', false);

async function copyCollection(sourceDb, targetDb, name) {
    const src = sourceDb.collection(name);
    const dst = targetDb.collection(name);
    const sourceCount = await src.countDocuments();
    const existingCount = await dst.countDocuments();
    if (existingCount > 0) {
        if (!OVERWRITE) {
            throw new Error('target collection ' + name + ' is not empty (' + existingCount + '); pass --overwrite to replace it');
        }
        if (!DRY_RUN) {
            await dst.drop();
            await targetDb.createCollection(name);
        }
    }
    console.log('  ' + name + ': source=' + sourceCount + ' existingTarget=' + existingCount);
    if (DRY_RUN || sourceCount === 0) return { name, copied: 0, indexes: 0 };

    // Cursor-based copy preserves BSON types (ObjectId, Date, etc.)
    const cursor = src.find({});
    let batch = [];
    let copied = 0;
    for await (const doc of cursor) {
        batch.push(doc);
        if (batch.length >= 200) {
            await dst.insertMany(batch, { ordered: true });
            copied += batch.length;
            batch = [];
        }
    }
    if (batch.length) {
        await dst.insertMany(batch, { ordered: true });
        copied += batch.length;
    }

    // Copy non-_id_ indexes
    let indexCount = 0;
    let indexes = [];
    try {
        indexes = await src.listIndexes().toArray();
    } catch (e) {
        // collection may not exist on source? already checked count; ignore
    }
    for (const idx of indexes) {
        if (idx.name === '_id_') continue;
        const spec = Object.assign({}, idx);
        delete spec.v;
        delete spec.ns;
        delete spec.background;
        await dst.createIndexes([spec]);
        indexCount++;
    }
    return { name, copied, indexes: indexCount };
}

(async () => {
    const sourceClient = new MongoClient(FROM, { serverSelectionTimeoutMS: 10000 });
    const targetClient = new MongoClient(TO, { serverSelectionTimeoutMS: 10000 });
    try {
        await sourceClient.connect();
        await targetClient.connect();
        const sourceInfo = await sourceClient.db('admin').command({ buildInfo: 1 });
        const targetInfo = await targetClient.db('admin').command({ buildInfo: 1 });
        console.log('Source:', FROM, 'MongoDB', sourceInfo.version);
        console.log('Target:', TO, 'MongoDB', targetInfo.version);

        const sourceDb = sourceClient.db(DB_NAME);
        const targetDb = targetClient.db(DB_NAME);
        const collections = await sourceDb.listCollections({}, { nameOnly: true }).toArray();
        const names = collections.map(c => c.name).filter(n => !n.startsWith('system.'));
        console.log('Copying database "' + DB_NAME + '" collections:', names.join(', '));

        const results = [];
        for (const name of names) {
            results.push(await copyCollection(sourceDb, targetDb, name));
        }
        console.log('Summary:');
        for (const r of results) {
            console.log('  ' + r.name.padEnd(20), 'copied=' + r.copied, 'indexes=' + r.indexes);
        }
        if (!DRY_RUN) {
            let mismatch = false;
            for (const r of results) {
                const targetCount = await targetDb.collection(r.name).countDocuments();
                if (targetCount !== r.copied) {
                    console.error('COUNT MISMATCH', r.name, 'expected', r.copied, 'got', targetCount);
                    mismatch = true;
                }
            }
            if (mismatch) process.exitCode = 1;
            else console.log('All collection counts verified.');
        }
    } finally {
        await sourceClient.close().catch(() => {});
        await targetClient.close().catch(() => {});
    }
})().catch(err => { console.error(err); process.exit(1); });
