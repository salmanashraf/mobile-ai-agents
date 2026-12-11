'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const cli = path.resolve(__dirname, '../cli/index.js');

function project(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-help-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}
function help(cwd, args) {
  const result = spawnSync(process.execPath, [cli, 'memory', ...args], {
    cwd, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('memory <command>'), 'prints memory usage');
  assert.equal(result.stderr, '');
}

test('memory subcommand help never creates a store in a fresh project', t => {
  const cwd = project(t);
  for (const command of ['init', 'capture', 'status', 'search', 'timeline', 'inject', 'checkpoint']) {
    for (const flag of ['--help', '-h']) {
      help(cwd, [command, flag]);
      assert.deepEqual(fs.readdirSync(cwd), []);
    }
  }
});

test('capture help ignores a requested write and preserves existing memory byte-for-byte', t => {
  const cwd = project(t);
  const dir = path.join(cwd, '.mobile-ai-agents/memory');
  fs.mkdirSync(dir, { recursive: true });
  const files = {
    'config.json': '{"version":1,"project":"keep-me"}\n',
    'events.jsonl': '{"type":"note","text":"existing memory"}\n',
    'index.md': '# User-maintained index\n',
  };
  for (const [file, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, file), body);
  help(cwd, ['capture', '--help', '--text', 'must not be captured']);
  for (const [file, body] of Object.entries(files)) assert.equal(fs.readFileSync(path.join(dir, file), 'utf8'), body);
  assert.deepEqual(fs.readdirSync(dir).sort(), Object.keys(files).sort());
});


test('a short-help-looking option value is captured as user text', t => {
  const cwd = project(t);
  const result = spawnSync(process.execPath, [cli, 'memory', 'capture', '--text', '-h'], {
    cwd, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 0, result.stderr);
  const events = fs.readFileSync(path.join(cwd, '.mobile-ai-agents/memory/events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(events.length, 1);
  assert.equal(events[0].text, '-h');
});
