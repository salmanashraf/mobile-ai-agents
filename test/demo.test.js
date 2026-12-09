'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { createAndroidDemo } = require('../cli/commands/demo');
const { execFileSync } = require('node:child_process');
const { detectPlatform } = require('../cli/commands/mobile-test');

test('copies only source fixture files and refuses existing user directories', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'android-demo-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const output = createAndroidDemo({ cwd });
  assert.equal(detectPlatform(output), 'Android');
  assert.deepEqual(fs.readdirSync(output).sort(), ['.gitignore', 'AndroidManifest.xml', 'MainActivity.java', 'README.md', 'build.sh', 'fix.patch']);
  assert.match(fs.readFileSync(path.join(output, 'MainActivity.java'), 'utf8'), /Habit saved:/);
  const before = fs.readFileSync(path.join(output, 'MainActivity.java'), 'utf8');
  assert.throws(() => createAndroidDemo({ cwd }), /exist/i);
  assert.equal(fs.readFileSync(path.join(output, 'MainActivity.java'), 'utf8'), before);
});

test('reference fix applies to copied source and adds blank-input rejection', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'android-demo-patch-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const output = createAndroidDemo({ cwd });
  execFileSync('patch', ['-p1', '-i', 'fix.patch'], { cwd: output });
  const source = fs.readFileSync(path.join(output, 'MainActivity.java'), 'utf8');
  assert.match(source, /if \(name.isEmpty\(\)\)/);
  assert.match(source, /setError\("Enter a habit name"\)/);
});
