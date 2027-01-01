// scan.html promises «אפשר לתקן את הצ׳יפים»: gear the model saw by mistake and the
// person switched off must leave the workout. Refs #827.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THScan = require('../js/scan-match.js');

const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'scan.html'), 'utf8');
const { exercises } = JSON.parse(fs.readFileSync(path.join(root, 'data/exercises.json'), 'utf8'));
const DETECTED = [
  { tag: 'bench', confidence: 0.62 },
  { tag: 'chair', confidence: 0.9 }
];
const needs = (result, tag) => result.matching_exercises.filter((ex) => ex.required_tags.includes(tag)).length;

test('a detected item the person switched off does not reach the workout', () => {
  const before = THScan.buildScanResult(exercises, { detected_equipment: DETECTED });
  assert.ok(needs(before, 'bench') > 0, 'the library has bench exercises to lose');

  const after = THScan.buildScanResult(exercises, { detected_equipment: DETECTED, selected_tags: ['bodyweight', 'chair'] });
  assert.equal(needs(after, 'bench'), 0);
  assert.deepEqual(after.available_tags, ['bodyweight', 'chair']);
  assert.doesNotMatch(after.notes_he, /ספסל/);
  // The detection itself is kept, so the item can be switched back on.
  assert.deepEqual(after.detected_equipment.map((row) => row.tag), ['bench', 'chair']);
});

test('switching everything off leaves a bodyweight workout', () => {
  const result = THScan.buildScanResult(exercises, { detected_equipment: DETECTED, selected_tags: [] });
  assert.deepEqual(result.available_tags, ['bodyweight']);
  assert.match(result.notes_he, /^בלי ציוד מלבד משקל גוף/);
  assert.ok(result.matching_exercises.length > 0);
});

test('without a selection every detection still counts', () => {
  const result = THScan.buildScanResult(exercises, { available_tags: ['mat'], detected_equipment: DETECTED });
  assert.deepEqual(result.available_tags, ['bodyweight', 'mat', 'bench', 'chair']);
});

test('the notes name gear added by hand next to detected gear', () => {
  const result = THScan.buildScanResult(exercises, {
    detected_equipment: DETECTED,
    selected_tags: ['bodyweight', 'chair', 'dumbbell']
  });
  assert.match(result.notes_he, /משקולת/);
  assert.match(result.notes_he, /כיסא/);
});

// Runs the page's own inline script on a minimal document.
function openPage() {
  const script = page.match(/<script>\s*(\(\(\) => \{[\s\S]*?\}\)\(\);)\s*<\/script>/)[1];
  const elements = {};
  let chips = [];
  function element() {
    const attrs = {};
    const on = {};
    return {
      attrs, on, textContent: '', innerHTML: '', hidden: false,
      getAttribute: (k) => attrs[k] ?? null,
      setAttribute: (k, v) => { attrs[k] = String(v); },
      removeAttribute: (k) => { delete attrs[k]; },
      addEventListener: (type, fn) => { on[type] = fn; },
      getContext: () => ({ drawImage() {} }),
      toDataURL: () => 'data:image/jpeg;base64,AAAA'
    };
  }
  const get = (id) => {
    elements[id] ||= element();
    return elements[id];
  };
  Object.defineProperty(get('equipChips'), 'innerHTML', {
    set(html) {
      chips = [...html.matchAll(/data-tag="([^"]+)" aria-pressed="([^"]+)"/g)].map(([, tag, pressed]) => {
        const chip = element();
        Object.assign(chip.attrs, { 'data-tag': tag, 'aria-pressed': pressed });
        chip.closest = () => chip;
        return chip;
      });
    }
  });
  const reply = { detected_environment: THScan.manualEnvironment(), detected_equipment: DETECTED };
  const context = {
    THScan,
    TH: { esc: String },
    document: { getElementById: get, querySelectorAll: () => chips },
    navigator: {},
    fetch: async (url) => ({
      ok: true,
      blob: async () => ({ type: 'image/jpeg' }),
      json: async () => (url === './data/exercises.json' ? { exercises } : reply)
    })
  };
  context.window = context;
  context.TH_SCAN_ENDPOINT = 'https://scan.test/';
  vm.runInNewContext(script, context);
  const chip = (tag) => chips.find((c) => c.attrs['data-tag'] === tag);
  return { get, chip, tap: (tag) => get('equipChips').on.click({ target: chip(tag) }) };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

test('on the page, tapping a detected chip off and on updates the workout', async () => {
  const { get, chip, tap } = openPage();
  await settle();
  get('snap').on.click();
  get('preview').onload();
  await settle();
  assert.equal(chip('bench').attrs['aria-pressed'], 'true');
  assert.match(get('notes').textContent, /ספסל/);

  tap('bench');
  assert.equal(chip('bench').attrs['aria-pressed'], 'false');
  assert.doesNotMatch(get('notes').textContent, /ספסל/);
  assert.match(get('notes').textContent, /כיסא/);

  tap('bench');
  assert.match(get('notes').textContent, /ספסל/);
});
