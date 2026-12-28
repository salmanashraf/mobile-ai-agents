const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { cmdVerify, discover, validatePlan, gradleChecks, parseArgs, overall, redact } = require('../cli/commands/verify');
const { getGuidance } = require('../cli/lib/verify-codex');
const { runBounded } = require('../cli/lib/verify-process');
function project(t, files = { 'package.json': JSON.stringify({ scripts: { test: 'node test.cjs', build: 'node build.cjs' } }) }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-verify-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true }); fs.writeFileSync(path.join(root, name), content); }
  return root;
}
function quiet(fn) {
  const log = console.log, error = console.error, exit = process.exitCode;
  console.log = console.error = () => {};
  try { return fn(); } finally { console.log = log; console.error = error; process.exitCode = exit; }
}
const noGuidance = () => ({ status: 'UNAVAILABLE', actions: [] });
function run(root, runner, args = [], deps = {}) {
  return quiet(() => cmdVerify(args, { cwd: root, runner, guidance: noGuidance, ...deps }));
}

test('preview discovers npm checks without execution, model probes or writes', t => {
  const root = project(t);
  let calls = 0;
  const plan = run(root, () => { calls++; }, ['--preview']);
  assert.equal(calls, 0); assert.equal(plan.checks.length, 2);
  assert.equal(fs.existsSync(path.join(root, '.mobile-ai-agents')), false);
});

test('successful command exits remain PARTIAL and save separate evidence on reruns', t => {
  const root = project(t); const calls = [];
  const runner = (cmd, args, options) => { calls.push({ cmd, args, options }); return { status: 0, stdout: 'ok', stderr: '' }; };
  const first = run(root, runner), second = run(root, runner);
  assert.equal(first.status, 'PARTIAL'); assert.equal(first.device.status, 'UNVERIFIED');
  assert.notEqual(first.reportDir, second.reportDir);
  const saved = JSON.parse(fs.readFileSync(path.join(root, first.reportDir, 'result.json')));
  assert.equal(saved.checks.length, 2); assert.equal(saved.checks[0].status, 'PASS');
  assert.match(saved.checks[0].logSha256, /^[a-f0-9]{64}$/);
  assert.ok(calls.every(c => c.options.shell === false && c.options.timeout === 300000));
  assert.ok(fs.existsSync(path.join(root, first.reportDir, 'DEVICE_QA_REQUEST.md')));
});

for (const [result, status] of [ [{ status: 1, stdout: 'failed' }, 'FAIL'], [{ error: { code: 'ETIMEDOUT' } }, 'TIMEOUT'], [{ error: { code: 'ENOENT' } }, 'FAIL'], [{ status: 0, error: { code: 'ENOBUFS' } }, 'FAIL'] ]) {
  test('failed/missing/timed-out/bounded checks cannot pass: ' + JSON.stringify(result), t => {
    const root = project(t); let calls = 0;
    const report = run(root, () => { calls++; return calls === 1 ? result : { status: 0 }; });
    assert.equal(report.status, 'FAIL'); assert.equal(report.checks[0].status, status); assert.equal(calls, 2);
    assert.equal(report.checks[1].status, 'PASS');
  });
}

test('unsupported project stays blocked; no model is needed', t => {
  const root = project(t, {}); let calls = 0;
  const report = run(root, () => { calls++; });
  assert.equal(report.status, 'BLOCKED'); assert.equal(calls, 0); assert.equal(report.guidance.status, 'NOT_RUN');
  assert.equal(report.unverified.length, 3);
});

test('Gradle discovery uses actual unique tasks and records discovery execution', t => {
  const root = project(t, { gradlew: '#!/bin/sh\n' });
  const calls = [];
  const report = run(root, (cmd, args) => { calls.push(args); return { status: 0, stdout: args[0] === 'tasks' ? 'app:desktopTest - Host tests\napp:assembleDebug - Android build\n' : 'ok' }; });
  assert.equal(report.checks.length, 3);
  assert.deepEqual(calls.slice(1).map(a => a[0]), ['app:desktopTest', 'app:assembleDebug']);
  assert.equal(report.status, 'PARTIAL');
  assert.deepEqual(gradleChecks('a:testDebugUnitTest - A\nb:testDebugUnitTest - B\n'), []);
  assert.equal(gradleChecks('no task proof here').length, 0);
});

test('Flutter disables automatic pub and Swift package scope is explicit', t => {
  const flutter = project(t, { 'pubspec.yaml': 'name: test\n' });
  assert.ok(discover(flutter).checks.every(c => c.args.includes('--no-pub')));
  const swift = project(t, { 'Package.swift': '// swift-tools-version: 5.9\n' });
  assert.equal(discover(swift).platform, 'Swift package');
});

test('invalid plans, paths and options fail before execution', t => {
  const root = project(t); let calls = 0;
  for (const args of [['--out', '../outside'], ['--plan', '/tmp/other.json'], ['--client', 'other'], ['--timeout', '0'], ['--json', '--device'], ['--unknown']]) {
    assert.throws(() => run(root, () => { calls++; }, args));
  }
  const valid = { version: 1, checks: [{ id: 'tests', kind: 'test', command: 'npm', args: ['test'] }] };
  for (const bad of [{ version: 2, checks: [] }, { ...valid, extra: true }, { version: 1, checks: [{ ...valid.checks[0], command: '/bin/sh' }] },
    { version: 1, checks: [{ ...valid.checks[0], cwd: '../escape' }] }, { version: 1, checks: [{ ...valid.checks[0], args: ['publish'] }] },
    { version: 1, checks: [{ ...valid.checks[0], command: 'node', args: ['-e', 'code'] }] }, { version: 1, checks: [valid.checks[0], valid.checks[0]] }]) assert.throws(() => validatePlan(bad, root));
  assert.equal(calls, 0);
});

test('symlink metadata and output parents are rejected before running checks', t => {
  const root = project(t), outside = project(t, {});
  fs.symlinkSync(outside, path.join(root, 'redirect'));
  assert.throws(() => run(root, () => { throw Error('must not run'); }, ['--out', 'redirect/evidence']), /symbolic/);
  fs.unlinkSync(path.join(root, 'package.json')); fs.symlinkSync(path.join(outside, 'secret.json'), path.join(root, 'package.json'));
  assert.throws(() => discover(root), /symbolic/);
});

test('guidance failures preserve deterministic report and raw logs stay out of model facts', t => {
  const root = project(t);
  const report = run(root, () => ({ status: 0, stdout: 'Authorization: Bearer private-value\napi_key=secret-value\n' }), [], { guidance: () => { throw Error('model offline'); } });
  assert.equal(report.status, 'PARTIAL'); assert.equal(report.guidance.status, 'UNAVAILABLE');
  const log = fs.readFileSync(path.join(root, report.reportDir, report.checks[0].log), 'utf8');
  assert.doesNotMatch(log, /private-value|secret-value/);
  assert.doesNotMatch(redact('npm_1234567890123'), /1234567890123/);
  assert.equal(overall([{ kind: 'test', status: 'PASS' }, { kind: 'build', status: 'PASS' }]), 'PARTIAL');
});

test('device handoff is opt-in and cannot certify device behavior', t => {
  const root = project(t); let deviceCalls = 0;
  const report = run(root, () => ({ status: 0 }), ['--device'], { isTTY: true, deviceRunner: (cmd, args, options) => { deviceCalls++; assert.equal(cmd, 'codex'); assert.equal(options.shell, false); return { status: 0 }; } });
  assert.equal(deviceCalls, 1); assert.equal(report.device.status, 'UNVERIFIED');
  assert.throws(() => run(root, () => ({ status: 0 }), ['--device'], { isTTY: false }), /interactive/);
});

test('model guidance uses saved auth, isolated flags and only check metadata', t => {
  const calls = [];
  const guidance = getGuidance([{ id: 'tests', kind: 'test', command: 'npm', args: ['--secret=PRIVATE_ARG'], status: 'FAIL', exitCode: 1, log: 'PRIVATE_LOG' }], {
    env: { PATH: process.env.PATH, HOME: os.homedir(), GH_TOKEN: 'PRIVATE_TOKEN', OPENAI_API_KEY: 'PRIVATE_KEY' },
    runner: (cmd, args, options) => {
      calls.push(options);
      if (args[0] === 'login') return { status: 0 };
      assert.doesNotMatch(options.input, /PRIVATE/);
      assert.equal(options.env.GH_TOKEN, undefined); assert.equal(options.env.OPENAI_API_KEY, undefined);
      assert.ok(args.includes('read-only')); assert.ok(args.includes('--ignore-user-config'));
      fs.writeFileSync(args[args.indexOf('--output-last-message') + 1], '{"actions":[{"checkId":"tests","action":"Inspect the local test log."}]}');
      return { status: 0 };
    }
  });
  assert.equal(guidance.status, 'AVAILABLE'); assert.equal(fs.existsSync(calls[0].cwd), false);
});

test('malformed model output cannot introduce a passing verdict or erase check evidence', t => {
  const root = project(t); let modelDir;
  const report = run(root, () => ({ status: 0 }), [], { guidance: getGuidance, modelRunner: (cmd, args, options) => {
    modelDir = options.cwd;
    if (args[0] === 'login') return { status: 0 };
    fs.writeFileSync(args[args.indexOf('--output-last-message') + 1], '{"status":"PASS","actions":[]}');
    return { status: 0 };
  } });
  assert.equal(report.status, 'PARTIAL'); assert.equal(report.checks.length, 2);
  assert.equal(report.guidance.status, 'UNAVAILABLE'); assert.equal(fs.existsSync(modelDir), false);
});

test('real local scripts produce execution evidence and expected failure without source edits', t => {
  const root = project(t, { 'package.json': JSON.stringify({ scripts: { test: 'node check.cjs', build: 'node build.cjs' } }),
    'check.cjs': 'console.log("fixture test executed"); process.exit(1);', 'build.cjs': 'console.log("fixture build executed");' });
  const before = fs.readFileSync(path.join(root, 'check.cjs'), 'utf8');
  const report = run(root, undefined);
  assert.deepEqual(report.checks.map(c => [c.kind, c.status]), [['test', 'FAIL'], ['build', 'PASS']]);
  assert.match(fs.readFileSync(path.join(root, report.reportDir, 'npm-test.log'), 'utf8'), /fixture test executed/);
  assert.equal(fs.readFileSync(path.join(root, 'check.cjs'), 'utf8'), before);
});

test('real subprocess deadline and output cap stop checks and cannot return success', () => {
  const timed = runBounded(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { cwd: os.tmpdir(), timeout: 100, maxBuffer: 4096 });
  assert.equal(timed.error.code, 'ETIMEDOUT'); assert.equal(timed.status, null);
  const big = runBounded(process.execPath, ['-e', 'process.stdout.write("x".repeat(8192)); setInterval(() => {}, 1000)'], { cwd: os.tmpdir(), timeout: 2000, maxBuffer: 128 });
  assert.equal(big.error.code, 'ENOBUFS'); assert.equal(big.status, null);
});
