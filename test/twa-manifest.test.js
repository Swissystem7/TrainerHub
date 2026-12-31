'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const twa = JSON.parse(fs.readFileSync(path.join(root, 'twa-manifest.json'), 'utf8'));
const web = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));

test('twa-manifest identity matches the owner decisions', () => {
  assert.equal(twa.packageId, 'com.swissystem7.trainerhub');
  assert.equal(twa.host, 'swissystem7.github.io');
  assert.equal(twa.startUrl, '/TrainerHub/');
  assert.equal(twa.display, 'standalone');
});

test('twa-manifest branding is derived from the web manifest, not invented', () => {
  assert.equal(twa.name, web.name);
  assert.equal(twa.launcherName, web.short_name);
  assert.equal(twa.themeColor.toLowerCase(), web.theme_color.toLowerCase());
  assert.equal(twa.backgroundColor.toLowerCase(), web.background_color.toLowerCase());
  assert.equal(twa.webManifestUrl, 'https://swissystem7.github.io/TrainerHub/manifest.webmanifest');
});

test('twa-manifest icons point at icons that exist in this repo', () => {
  const prefix = 'https://swissystem7.github.io/TrainerHub/';
  [twa.iconUrl, twa.maskableIconUrl].forEach((url) => {
    assert.ok(url.startsWith(prefix), url);
    const rel = url.slice(prefix.length);
    assert.equal(fs.existsSync(path.join(root, rel)), true, rel + ' must exist');
  });
  const maskable = web.icons.find((i) => i.purpose === 'maskable');
  assert.ok(maskable, 'web manifest must keep a maskable icon');
  assert.ok(twa.maskableIconUrl.endsWith(maskable.src), 'maskable icon must be the web manifest maskable icon');
});

test('signing key config is the bubblewrap default and no key material is in the repo', () => {
  assert.deepEqual(twa.signingKey, { path: './android.keystore', alias: 'android' });
  assert.equal(fs.existsSync(path.join(root, 'android.keystore')), false,
    'the keystore is created by the owner locally and must never be committed');
});
