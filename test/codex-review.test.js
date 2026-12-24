const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { collectPatches, reviewWithCodex, cmdReview, parseArgs } = require('../cli/commands/review');
const file = { filename: 'app/Profile.kt', patch: '@@ -0,0 +1 @@\n+GlobalScope.launch { save() }' };
const snapshot = { head: 'a'.repeat(40), base: 'b'.repeat(40), mergeBase: 'b'.repeat(40), files: [file], omitted: [] };
const finding = { file: file.filename, line: 1, severity: 'CRITICAL', evidence: 'GlobalScope.launch { save() }', problem: 'Work outlives its owner.', fix: 'Use the owner scope.' };

function fake(options = {}) {
  const calls = [];
  const runner = (command, args, settings) => {
    calls.push({ command, args, settings });
    if (args[0] === 'login') return options.auth || { status: 0, stdout: 'signed in' };
    if (options.failure) return options.failure;
    const out = args[args.indexOf('--output-last-message') + 1];
    if (!options.noOutput) fs.writeFileSync(out, options.raw ?? JSON.stringify({ findings: [finding] }));
    return { status: 0, stderr: 'private diagnostic', stdout: 'not the final contract' };
  };
  return { runner, calls, env: { PATH: '/bin', HOME: '/user', OPENAI_API_KEY: 'private', GH_TOKEN: 'private', OTHER_SECRET: 'private' } };
}

test('Codex sign-in adapter passes structured output, disables tools and cleans temporary files', () => {
  const f = fake();
  assert.deepEqual(reviewWithCodex(snapshot, { timeout: 120 }, f), [finding]);
  const call = f.calls[1];
  assert.equal(call.command, 'codex');
  assert.equal(call.settings.shell, false);
  assert.equal(call.settings.timeout, 120000);
  assert.deepEqual(Object.keys(call.settings.env).sort(), ['HOME', 'PATH']);
  assert.ok(call.args.includes('--ignore-user-config'));
  assert.ok(call.args.includes('read-only'));
  assert.ok(call.args.includes('shell_tool'));
  assert.ok(call.args.includes('project_doc_max_bytes=0'));
  assert.equal(fs.existsSync(call.settings.cwd), false);
  assert.ok(call.settings.input.includes(file.patch.replace(/\n/g, '\\n')));
});

for (const options of [ { raw: 'bad JSON' }, { noOutput: true },
  { raw: JSON.stringify({ findings: [{ ...finding, line: 100 }] }) },
  { failure: { error: { code: 'ETIMEDOUT', message: 'private timeout' } } },
  { failure: { status: 1, stderr: 'private failure' } } ]) {
  test('invalid or interrupted review fails without exposing diagnostics: ' + JSON.stringify(options), () => {
    const f = fake(options);
    assert.throws(() => reviewWithCodex(snapshot, { timeout: 30 }, f), e => !e.message.includes('private'));
    assert.equal(fs.existsSync(f.calls.at(-1).settings.cwd), false);
  });
}

test('missing login/CLI stops before reviewing', () => {
  for (const auth of [{ status: 1 }, { error: { code: 'ENOENT' } }]) {
    const f = fake({ auth });
    assert.throws(() => reviewWithCodex(snapshot, { timeout: 30 }, f), /Codex/);
    assert.equal(f.calls.length, 1);
    assert.equal(fs.existsSync(f.calls[0].settings.cwd), false);
  }
});

test('empty findings is valid', () => {
  assert.deepEqual(reviewWithCodex(snapshot, { timeout: 30 }, fake({ raw: '{"findings":[]}' })), []);
});

test('invalid flags and limits fail before a launch', () => {
  for (const args of [['--client', 'claude'], ['--base'], ['--base', '-evil'],
    ['--timeout', '0'], ['--timeout', '181'], ['--post'], ['--json', '--json'], ['unexpected']]) {
    assert.throws(() => parseArgs(args));
  }
});

test('HEAD changes discard completed output', () => {
  let reads = 0;
  assert.throws(() => cmdReview(['--json'], { ...fake(), collect: () => ({ ...snapshot, head: ++reads === 1 ? snapshot.head : 'c'.repeat(40) }) }), /HEAD changed/);
});

test('collector reads committed merge-base patches without executing configured diff tools', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-review-git-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = args => {
    const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr); return r.stdout.trim();
  };
  git(['init', '-q']); git(['config', 'user.email', 'test@example.invalid']); git(['config', 'user.name', 'Test']);
  fs.writeFileSync(path.join(dir, 'README.md'), 'base'); git(['add', '.']); git(['commit', '-qm', 'base']);
  const base = git(['rev-parse', 'HEAD']);
  fs.writeFileSync(path.join(dir, 'With spaces.kt'), 'fun save() = Unit\n');
  git(['add', '.']); git(['commit', '-qm', 'feature']);
  fs.writeFileSync(path.join(dir, 'With spaces.kt'), 'UNCOMMITTED_SECRET\n');
  fs.writeFileSync(path.join(dir, 'Untracked.kt'), 'UNTRACKED_SECRET');
  git(['config', 'diff.external', '/does-not-exist']);
  git(['config', 'diff.relative', 'true']);
  fs.mkdirSync(path.join(dir, 'subfolder'));
  const result = collectPatches(dir, base);
  assert.equal(result.files.length, 1);
  assert.equal(result.files[0].filename, 'With spaces.kt');
  assert.match(result.files[0].patch, /fun save/);
  assert.doesNotMatch(result.files[0].patch, /UNCOMMITTED_SECRET|UNTRACKED_SECRET/);
  assert.equal(result.mergeBase, base);
  assert.equal(collectPatches(path.join(dir, 'subfolder'), base).files[0].filename, 'With spaces.kt');
  assert.throws(() => collectPatches(dir, 'missing-branch'), /base ref/);
});
