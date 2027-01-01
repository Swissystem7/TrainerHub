const test = require('node:test');
const assert = require('node:assert/strict');
const BC = require('../js/benchmark-checkin.js');
const Tempo = require('../js/live-tempo-cue.js');

// Private browsing and embedded views can make the localStorage getter itself throw.
function withBlockedStorage(fn) {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('Access is denied for this document.');
    }
  });
  try {
    fn();
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
}

test('journal and reserves check-in works when the browser blocks storage', () => {
  withBlockedStorage(() => {
    assert.deepEqual(BC.listBenchmarkEntries(), []);
    assert.equal(BC.saveBenchmarkEntry({ score: 10 }), false);
  });
});

test('the rest alert switch works when the browser blocks storage', () => {
  withBlockedStorage(() => {
    assert.doesNotThrow(() => Tempo.getRestCountdownAlert(5, false));
    assert.doesNotThrow(() => Tempo.getRestCountdownAlert(5));
  });
});
