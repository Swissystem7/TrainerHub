'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const { buildAssetLinks, validateFingerprint, validatePackageName, readConfig } = require('../scripts/assetlinks.js');

// Synthetic fixtures only — format-valid values that are not any real
// app's fingerprint or package. The repo ships no real values on purpose.
const GOOD_FP = '00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF';
const GOOD_PKG = 'com.example.trainerhub';

test('missing fingerprint fails', () => {
  assert.throws(() => buildAssetLinks({ packageName: GOOD_PKG, sha256Fingerprint: '' }), /fingerprint is missing/);
  assert.throws(() => buildAssetLinks({ packageName: GOOD_PKG }), /fingerprint is missing/);
  assert.throws(() => validateFingerprint(''), /missing/);
  assert.throws(() => validateFingerprint(undefined), /missing/);
});

test('malformed fingerprints fail', () => {
  const bad = [
    '00112233445566778899AABBCCDDEEFF00112233445566778899AABBCCDDEEFF', // no colons
    '00:11:22:33', // too few bytes
    GOOD_FP + ':00', // too many bytes
    GOOD_FP.replace('AA', 'ZZ'), // non-hex
    GOOD_FP.replace(/:/g, '-'), // wrong separator
    'not a fingerprint'
  ];
  bad.forEach((fp) => {
    assert.throws(() => validateFingerprint(fp), /malformed/, fp);
  });
});

test('missing or malformed package name fails', () => {
  assert.throws(() => buildAssetLinks({ packageName: '', sha256Fingerprint: GOOD_FP }), /package name is missing/);
  assert.throws(() => validatePackageName('TrainerHub'), /malformed/);
  assert.throws(() => validatePackageName('com.'), /malformed/);
});

test('a valid fingerprint and package produce the assetlinks document', () => {
  const links = buildAssetLinks({ packageName: GOOD_PKG, sha256Fingerprint: GOOD_FP.toLowerCase() });
  assert.equal(links.length, 1);
  assert.deepEqual(links[0].relation, ['delegate_permission/common.handle_all_urls']);
  assert.equal(links[0].target.namespace, 'android_app');
  assert.equal(links[0].target.package_name, GOOD_PKG);
  // Lowercase input is normalized to the canonical uppercase form.
  assert.deepEqual(links[0].target.sha256_cert_fingerprints, [GOOD_FP]);
});

test('the shipped config carries the decided package name and no invented fingerprint', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'play.config.json'), 'utf8'));
  // Package name decided by the owner (2026-12-31); the fingerprint does
  // not exist yet and must stay empty — the generator keeps failing on it
  // until the real Play app-signing SHA-256 is pasted in.
  assert.equal(cfg.packageName, 'com.swissystem7.trainerhub');
  assert.equal(cfg.sha256Fingerprint, '');
  assert.equal(fs.existsSync(path.join(root, '.well-known', 'assetlinks.json')), false,
    'with no real fingerprint configured, the route must stay 404 — no file');
});

test('the CLI fails cleanly and writes nothing while the config is empty', () => {
  const script = path.join(root, 'scripts', 'assetlinks.js');
  let status = 0;
  try {
    execFileSync(process.execPath, [script, '--write'], { cwd: root, stdio: 'pipe' });
  } catch (err) {
    status = err.status;
  }
  assert.equal(status, 1);
  assert.equal(fs.existsSync(path.join(root, '.well-known', 'assetlinks.json')), false);
});

test('readConfig prefers env over the config file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'assetlinks-'));
  const cfgPath = path.join(dir, 'play.config.json');
  fs.writeFileSync(cfgPath, JSON.stringify({ packageName: GOOD_PKG, sha256Fingerprint: GOOD_FP }));
  const fromFile = readConfig({}, cfgPath);
  assert.equal(fromFile.packageName, GOOD_PKG);
  assert.equal(fromFile.sha256Fingerprint, GOOD_FP);
  const fromEnv = readConfig({ PLAY_PACKAGE_NAME: 'com.example.other', PLAY_SHA256_FINGERPRINT: GOOD_FP }, cfgPath);
  assert.equal(fromEnv.packageName, 'com.example.other');
});
