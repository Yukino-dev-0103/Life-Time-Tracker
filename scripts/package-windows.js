/**
 * Package the rewritten frontend + embedded tracker backend into a Windows NW.js app folder,
 * plus a zip archive and SHA256 checksum (unsigned).
 *
 * Usage: node scripts/package-windows.js [--skip-build]
 * Env: NW_VERSION (default 0.123.0), NW_ARCHIVE (optional local zip path)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');
const { spawnSync } = require('child_process');
const { createRequire } = require('module');

const root = path.resolve(__dirname, '..');
process.on('uncaughtException', (e) => console.error('UNCAUGHT', e));
process.on('exit', (code) => { if (code !== 0) console.error('PROCESS EXIT', code); });
const version = process.env.NW_VERSION || '0.123.0';
const runtimeName = 'nwjs-v' + version + '-win-x64';
const runtimeUrl = 'https://dl.node-webkit.org/v' + version + '/' + runtimeName + '.zip';
const cacheDir = path.join(root, 'cache', 'nwjs');
const runtimeZip = process.env.NW_ARCHIVE || path.join(cacheDir, runtimeName + '.zip');
const releaseName = 'Life-Time-Tracker-win-x64';
const releaseRoot = path.join(root, 'production', releaseName);
const tarExe = process.platform === 'win32' && fs.existsSync('C:/Windows/System32/tar.exe') ? 'C:/Windows/System32/tar.exe' : 'tar';

function run(cmd, args, options) {
    const res = spawnSync(cmd, args, Object.assign({ stdio: 'inherit', cwd: root }, options || {}));
    if (res.status !== 0) {
        throw new Error(cmd + ' ' + args.join(' ') + ' failed with exit code ' + res.status);
    }
}

function download(url, dest, redirects) {
    redirects = redirects || 0;
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        const req = https.get(url, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                file.close();
                fs.rmSync(dest, { force: true });
                if (redirects > 5) return reject(new Error('too many redirects'));
                return download(res.headers.location, dest, redirects + 1).then(resolve, reject);
            }
            if (res.statusCode !== 200) {
                file.close();
                fs.rmSync(dest, { force: true });
                return reject(new Error('download failed: HTTP ' + res.statusCode));
            }
            const total = Number(res.headers['content-length'] || 0);
            let received = 0;
            let lastPrint = 0;
            res.on('data', chunk => {
                received += chunk.length;
                if (Date.now() - lastPrint > 2000) {
                    lastPrint = Date.now();
                    const pct = total ? ((received / total) * 100).toFixed(1) + '%' : '';
                    console.log('  downloading NW.js ' + pct + ' (' + (received / 1048576).toFixed(1) + ' MB)');
                }
            });
            res.pipe(file);
            file.on('finish', () => file.close(resolve));
            res.on('error', reject);
        });
        req.on('error', (err) => { file.close(); reject(err); });
    });
}

function safeCopyDir(src, dest) {
    fs.cpSync(src, dest, {
        recursive: true,
        dereference: false,
        filter: (srcPath) => {
            if (path.basename(srcPath) === '.bin') return false;
            try {
                if (fs.lstatSync(srcPath).isSymbolicLink()) return false;
            } catch (e) { /* ignore */ }
            return true;
        }
    });
}

function copyRuntimeDeps() {
    const destNm = path.join(releaseRoot, 'node_modules');
    fs.mkdirSync(destNm, { recursive: true });
    // Copy the upgraded tracker package together with its own node_modules (Express 5 + Mongoose 8).
    const trackerSrc = path.join(root, 'packages', 'tracker');
    safeCopyDir(trackerSrc, path.join(destNm, 'tracker'));
    return 1;
}

function updateIcon(exePath, icoPath) {
    return new Promise((resolve) => {
        try {
            const winresourcer = require(path.join(root, 'node_modules', 'winresourcer'));
            winresourcer({
                operation: 'Update',
                exeFile: exePath,
                resourceType: 'Icongroup',
                resourceName: 'IDR_MAINFRAME',
                lang: 1033,
                resourceFile: icoPath
            }, (err) => {
                if (err) {
                    console.warn('  icon update skipped:', err && err.message ? err.message : err);
                } else {
                    console.log('  icon updated');
                }
                resolve();
            });
        } catch (e) {
            console.warn('  icon update skipped:', e.message);
            resolve();
        }
    });
}

function sha256(file) {
    return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

(async () => {
    if (!process.argv.includes('--skip-build')) {
        console.log('==> Building frontend');
        run('npm', ['--prefix', 'frontend', 'run', 'build'], { shell: process.platform === 'win32' });
    }
    if (!fs.existsSync(path.join(root, 'frontend', 'dist', 'index.html'))) {
        throw new Error('frontend/dist/index.html not found; run build first');
    }

    console.log('==> NW.js runtime v' + version);
    fs.mkdirSync(cacheDir, { recursive: true });
    if (!fs.existsSync(runtimeZip)) {
        console.log('  downloading ' + runtimeUrl);
        await download(runtimeUrl, runtimeZip);
    } else {
        console.log('  using cached ' + path.relative(root, runtimeZip));
    }

    console.log('==> Preparing release folder');
    fs.rmSync(releaseRoot, { recursive: true, force: true });
    const extractDir = path.join(root, 'cache', 'nwjs-extract-' + version);
    fs.rmSync(extractDir, { recursive: true, force: true });
    fs.mkdirSync(extractDir, { recursive: true });
    fs.mkdirSync(releaseRoot, { recursive: true });
    run(tarExe, ['-xf', runtimeZip, '-C', extractDir]);
    const innerDir = path.join(extractDir, runtimeName);
    if (!fs.existsSync(innerDir)) {
        throw new Error('unexpected archive layout: ' + innerDir + ' missing');
    }
    fs.cpSync(innerDir, releaseRoot, { recursive: true });
    fs.rmSync(extractDir, { recursive: true, force: true });

    // Keep only common locales to reduce package size.
    const localesDir = path.join(releaseRoot, 'locales');
    if (fs.existsSync(localesDir)) {
        const keep = ['en-US', 'en-GB', 'zh-CN', 'zh-TW', 'zh-HK'];
        for (const entry of fs.readdirSync(localesDir)) {
            if (!keep.some(lang => entry === lang + '.pak' || entry.startsWith(lang + '.pak.'))) {
                fs.rmSync(path.join(localesDir, entry), { force: true });
            }
        }
    }

    // Rename nw.exe -> Life-Time-Tracker.exe
    const nwExe = path.join(releaseRoot, 'nw.exe');
    const appExe = path.join(releaseRoot, 'Life-Time-Tracker.exe');
    if (fs.existsSync(nwExe)) fs.renameSync(nwExe, appExe);

    console.log('==> Copying app files');
    fs.cpSync(path.join(root, 'frontend', 'dist'), path.join(releaseRoot, 'dist'), { recursive: true });
    fs.copyFileSync(path.join(root, 'packaging', 'nw-manifest.json'), path.join(releaseRoot, 'package.json'));
    fs.mkdirSync(path.join(releaseRoot, 'backend'), { recursive: true });
    fs.copyFileSync(path.join(root, 'packaging', 'backend-entry.js'), path.join(releaseRoot, 'backend', 'entry.js'));
    fs.copyFileSync(path.join(root, 'app.ico'), path.join(releaseRoot, 'app.ico'));

    console.log('==> Copying backend runtime modules');
    let depCount = 0;
    try { depCount = copyRuntimeDeps(); } catch (e) { console.error('copyRuntimeDeps ERROR', e); throw e; }
    console.log('  copied ' + depCount + ' runtime packages');

    if (fs.existsSync(appExe) && fs.existsSync(path.join(releaseRoot, 'app.ico'))) {
        await updateIcon(appExe, path.join(releaseRoot, 'app.ico'));
    }

    const notice = [
        'Life Time Tracker (Windows x64, unsigned)',
        '',
        '本次构建未进行代码签名：首次运行可能被 Windows SmartScreen 提示“未知发布者”，',
        '请点击“更多信息 -> 仍要运行”。运行前需要本机已安装并启动 MongoDB（默认 27017 端口）。',
        ''
    ].join('\r\n');
    fs.writeFileSync(path.join(releaseRoot, 'README-unsigned.txt'), notice);

    console.log('==> Creating zip archive');
    const zipName = 'Life-Time-Tracker-' + require(path.join(root, 'packaging', 'nw-manifest.json')).version + '-win-x64.zip';
    const zipPath = path.join(root, 'production', zipName);
    fs.rmSync(zipPath, { force: true });
    run(tarExe, ['-a', '-cf', zipPath, '-C', path.join(root, 'production'), releaseName]);
    const hash = sha256(zipPath);
    fs.writeFileSync(zipPath + '.sha256', hash + '  ' + zipName + '\n');

    console.log('==> Done');
    console.log('  folder : ' + releaseRoot);
    console.log('  zip    : ' + zipPath);
    console.log('  sha256 : ' + hash);
})().catch(err => {
    console.error(err);
    process.exit(1);
});
