'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { collectPrScope, parseArgs } = require('../cli/commands/pr-check');

function repo(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-scope-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const write = (file, content = 'baseline\n') => {
    fs.mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
    fs.writeFileSync(path.join(cwd, file), content);
  };
  git('init', '-q'); git('config', 'user.email', 'fixture@example.test'); git('config', 'user.name', 'Test');
  write('app/main.txt'); write('other/main.txt');
  git('add', '.'); git('commit', '-qm', 'baseline'); git('branch', 'base');
  return { cwd, git, write };
}

test('rejects inherited unrelated commits with a clean working tree', t => {
  const { cwd, git, write } = repo(t);
  write('other/main.txt', 'inherited\n'); git('add', '.'); git('commit', '-qm', 'unrelated');
  write('app/main.txt', 'intended\n'); git('add', '.'); git('commit', '-qm', 'intended');
  const sha = git('rev-parse', 'HEAD');
  const r = collectPrScope({ cwd, base: 'base', scopes: ['app'] });
  assert.equal(r.status, 'FAIL'); assert.deepEqual(r.outOfScope, ['other/main.txt']);
  assert.deepEqual(r.branchFiles, ['app/main.txt', 'other/main.txt']);
  assert.equal(git('status', '--porcelain'), ''); assert.equal(git('rev-parse', 'HEAD'), sha);
});

test('checks every local category from the root without changing files', t => {
  const { cwd, git, write } = repo(t);
  write('other/main.txt', 'staged\n'); git('add', 'other/main.txt');
  write('other/main.txt'); // Worktree cancels staged edit, but index must still be checked.
  write('app/main.txt', 'unstaged\n'); write('other/new file.txt');
  const before = git('status', '--porcelain=v1', '-z');
  const r = collectPrScope({ cwd: path.join(cwd, 'app'), base: 'base', scopes: ['app/'] });
  assert.deepEqual(r.stagedFiles, ['other/main.txt']);
  assert.deepEqual(r.unstagedFiles, ['app/main.txt', 'other/main.txt']);
  assert.deepEqual(r.untrackedFiles, ['other/new file.txt']);
  assert.equal(git('status', '--porcelain=v1', '-z'), before);
  assert.equal(fs.readFileSync(path.join(cwd, 'app/main.txt'), 'utf8'), 'unstaged\n');
});

test('checks both rename paths and directory boundaries', t => {
  const { cwd, git, write } = repo(t);
  git('mv', 'other/main.txt', 'app/moved.txt'); git('commit', '-qm', 'move');
  write('app-other/file.txt');
  const r = collectPrScope({ cwd, base: 'base', scopes: ['app'] });
  assert.deepEqual(r.outOfScope, ['app-other/file.txt', 'other/main.txt']);
  assert.ok(r.branchFiles.includes('app/moved.txt'));
});

test('uses the merge base rather than including base-only changes', t => {
  const { cwd, git, write } = repo(t), feature = git('branch', '--show-current');
  git('checkout', '-q', 'base'); write('other/main.txt', 'base only\n');
  git('add', '.'); git('commit', '-qm', 'base'); git('checkout', '-q', feature);
  write('app/main.txt', 'feature\n'); git('add', '.'); git('commit', '-qm', 'feature');
  const r = collectPrScope({ cwd, base: 'base', scopes: ['app'] });
  assert.equal(r.status, 'PASS'); assert.deepEqual(r.changedFiles, ['app/main.txt']);
  assert.notEqual(r.base.sha, r.mergeBase);
});

test('fails closed for invalid scope, missing refs, and bad arguments', t => {
  const { cwd } = repo(t);
  assert.throws(() => collectPrScope({ cwd, base: 'missing', scopes: ['app'] }), /Git check failed/);
  assert.throws(() => collectPrScope({ cwd, base: 'base' }), /scope/);
  for (const scope of ['.', '../app', '/app', 'app/../other', 'app//x', 'app/*', 'C:/app', 'app\\x']) {
    assert.throws(() => collectPrScope({ cwd, base: 'base', scopes: [scope] }), /Invalid scope/);
  }
  assert.throws(() => parseArgs(['--scope']), /requires a value/);
  assert.throws(() => parseArgs(['--approve']), /Unknown/);
  assert.deepEqual(parseArgs(['--scope', 'app', '--scope', 'other']).scopes, ['app', 'other']);
});

test('CLI reports JSON and nonzero exit on violations', t => {
  const { cwd, write } = repo(t); write('other/new.txt');
  const cli = path.resolve(__dirname, '../cli/index.js');
  const args = [cli, 'pr-check', '--base', 'base', '--scope', 'app', '--json'];
  const fail = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
  assert.equal(fail.status, 1); assert.equal(JSON.parse(fail.stdout).status, 'FAIL');
  const pass = spawnSync(process.execPath, [...args, '--scope', 'other'], { cwd, encoding: 'utf8' });
  assert.equal(pass.status, 0); assert.equal(JSON.parse(pass.stdout).status, 'PASS');
});
