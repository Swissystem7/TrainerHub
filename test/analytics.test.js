'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ANALYTICS_SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'analytics.js'), 'utf8');

test('does not append Vercel analytics script on github.io hosts', function () {
  const appended = [];
  const win = {};
  const ctx = {
    window: win,
    location: { protocol: 'https:', hostname: 'swissystem7.github.io' },
    document: {
      querySelector: function () {
        return null;
      },
      createElement: function (tag) {
        return { tagName: tag };
      },
      head: {
        appendChild: function (el) {
          appended.push(el);
        }
      }
    },
    URL: URL
  };
  vm.runInNewContext(ANALYTICS_SRC, ctx);
  assert.equal(appended.length, 0);
});
