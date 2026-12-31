// Play preflight: build /.well-known/assetlinks.json from configuration.
//
// TrainerHub ships to Android as a TWA (the app itself is a PWA on GitHub
// Pages; there is no native wrapper in this repo). A TWA only opens
// full-screen when the origin serves a Digital Asset Links file that names
// the Android package and the SHA-256 fingerprint of the Play app-signing
// key. Both values exist only after Aviran creates the app in Play Console,
// so neither is ever hardcoded or invented here:
//
//   package name  <- play.config.json "packageName"  or env PLAY_PACKAGE_NAME
//   fingerprint   <- play.config.json "sha256Fingerprint" or env PLAY_SHA256_FINGERPRINT
//
// Missing or malformed values are a hard failure: the generator exits
// non-zero and writes nothing, so the route stays a clean 404 instead of
// serving a partial or wrong file. Note the file only takes effect at the
// origin root (https://<host>/.well-known/assetlinks.json); on the current
// GitHub Pages project path it must be placed in the user-pages repo or
// under a custom domain — see docs/play-release.md.
const fs = require('node:fs');
const path = require('node:path');

const CONFIG_PATH = path.join(__dirname, '..', 'play.config.json');
const OUTPUT_PATH = path.join(__dirname, '..', '.well-known', 'assetlinks.json');
const FINGERPRINT_RE = /^([0-9A-Fa-f]{2}:){31}[0-9A-Fa-f]{2}$/;
const PACKAGE_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

function validateFingerprint(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('SHA-256 fingerprint is missing (set "sha256Fingerprint" in play.config.json or PLAY_SHA256_FINGERPRINT)');
  }
  const fp = value.trim();
  if (!FINGERPRINT_RE.test(fp)) {
    throw new Error('SHA-256 fingerprint is malformed: expected 32 colon-separated hex bytes (AA:BB:...), got ' + JSON.stringify(fp.slice(0, 24)) + '...');
  }
  return fp.toUpperCase();
}

function validatePackageName(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('Android package name is missing (set "packageName" in play.config.json or PLAY_PACKAGE_NAME)');
  }
  const name = value.trim();
  if (!PACKAGE_RE.test(name)) {
    throw new Error('Android package name is malformed: expected reverse-domain form like com.example.app, got ' + JSON.stringify(name));
  }
  return name;
}

function buildAssetLinks(input) {
  const opts = input || {};
  const packageName = validatePackageName(opts.packageName);
  const fingerprint = validateFingerprint(opts.sha256Fingerprint);
  return [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: packageName,
      sha256_cert_fingerprints: [fingerprint]
    }
  }];
}

function readConfig(env, configPath) {
  const e = env || process.env;
  let file = {};
  const p = configPath || CONFIG_PATH;
  if (fs.existsSync(p)) {
    file = JSON.parse(fs.readFileSync(p, 'utf8'));
  }
  return {
    packageName: e.PLAY_PACKAGE_NAME || file.packageName || '',
    sha256Fingerprint: e.PLAY_SHA256_FINGERPRINT || file.sha256Fingerprint || ''
  };
}

function main(argv) {
  const write = (argv || process.argv.slice(2)).includes('--write');
  let links;
  try {
    links = buildAssetLinks(readConfig());
  } catch (err) {
    console.error('assetlinks: ' + err.message);
    console.error('assetlinks: nothing written — /.well-known/assetlinks.json stays 404 until the configuration is complete.');
    process.exitCode = 1;
    return;
  }
  const json = JSON.stringify(links, null, 2) + '\n';
  if (write) {
    fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    fs.writeFileSync(OUTPUT_PATH, json);
    console.log('assetlinks: wrote ' + path.relative(process.cwd(), OUTPUT_PATH));
  } else {
    process.stdout.write(json);
  }
}

if (require.main === module) main();

module.exports = { buildAssetLinks, validateFingerprint, validatePackageName, readConfig };
