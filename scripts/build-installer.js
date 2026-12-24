/**
 * Build a standalone Windows installer (single Setup exe) with Inno Setup.
 * Requires production/Life-Time-Tracker-win-x64 built by scripts/package-windows.js.
 *
 * Usage: node scripts/build-installer.js
 * Env: ISCC_PATH (optional) - path to ISCC.exe
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const issFile = path.join(root, 'packaging', 'installer.iss');
const releaseDir = path.join(root, 'production', 'Life-Time-Tracker-win-x64');
const candidates = [
    process.env.ISCC_PATH,
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Inno', 'ISCC.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Inno Setup 6', 'ISCC.exe'),
    'C:/Program Files (x86)/Inno Setup 6/ISCC.exe',
    'C:/Program Files/Inno Setup 6/ISCC.exe',
    'C:/Program Files/Inno Setup 7/ISCC.exe'
].filter(Boolean);

if (!fs.existsSync(releaseDir)) {
    console.error('missing ' + releaseDir + '; run "npm run package:win" first');
    process.exit(1);
}
const iscc = candidates.find((p) => fs.existsSync(p));
if (!iscc) {
    console.error('ISCC.exe not found. Install Inno Setup 6 or set ISCC_PATH.');
    process.exit(1);
}

const res = spawnSync(iscc, [issFile], { cwd: root, stdio: 'inherit' });
if (res.status !== 0) process.exit(res.status || 1);

const setupName = 'Life-Time-Tracker-Setup-0.1.17-win-x64.exe';
const setupPath = path.join(root, 'production', setupName);
if (!fs.existsSync(setupPath)) {
    console.error('expected installer not found: ' + setupPath);
    process.exit(1);
}
const hash = crypto.createHash('sha256').update(fs.readFileSync(setupPath)).digest('hex');
fs.writeFileSync(setupPath + '.sha256', `${hash}  ${setupName}\n`);
const sizeMb = (fs.statSync(setupPath).size / 1048576).toFixed(1);
console.log('Installer built:', setupPath, '(' + sizeMb + ' MB)');
console.log('SHA256:', hash);
