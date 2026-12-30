// npm run check:html and check:a11y-static read the list of pages from git. Without
// git they used to find 0 pages and report success.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const noGit = spawnSync('git', ['--version']).status !== 0 && 'git not installed';

for (const script of ['check-html.js', 'check-a11y-static.js']) {
  const run = (env) =>
    spawnSync(process.execPath, [path.join(ROOT, 'scripts', script)], { cwd: ROOT, encoding: 'utf8', env });

  test(script + ' fails when it cannot list the pages', () => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^path$/i.test(name)));
    const result = run({ ...env, PATH: path.join(ROOT, 'no-such-folder') });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /git/);
    assert.doesNotMatch(result.stdout, /issues: none/);
  });

  test(script + ' reads the pages of the site', { skip: noGit }, () => {
    const result = run(process.env);
    assert.ok(Number(/(\d+) HTML file/.exec(result.stdout)?.[1]) > 15, result.stdout + result.stderr);
  });
}
