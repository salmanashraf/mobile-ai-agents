'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { runSetup } = require('../cli/commands/setup');
const { detectProject, collectProjectReadiness } = require('../cli/lib/setup-readiness');
const { inspectMcpConfiguration } = require('../cli/commands/mcp');
const packageRoot = path.resolve(__dirname, '..');
const entries = new Map([['mobile-harness', ['agents/cross-platform/mobile-harness/agent.md']], ['mobile-mcp-qa', ['skills/cross-platform/mobile-mcp-qa.md']]]);
function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'guided-setup-'));
  const cwd = path.join(root, 'app with spaces'); const home = path.join(root, 'home');
  fs.mkdirSync(cwd); fs.mkdirSync(home);
  t.after(() => fs.rmSync(root, { force: true, recursive: true }));
  return { root, cwd, homedir: home, packageRoot, interactive: false, appRoots: [], env: { PATH: '' }, entriesForPlatform: () => entries,
    spawnSync: () => ({ status: 1, stdout: '', stderr: '' }) };
}
function write(cwd, file, body) { const full = path.join(cwd, file); fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, body); }
function entry(client) { return client === 'cursor' ? '.cursor/rules/mobile-harness.mdc' : `${client === 'claude' ? '.claude' : '.agents'}/skills/mobile-harness/SKILL.md`; }
function tree(cwd) {
  return fs.readdirSync(cwd, { withFileTypes: true }).flatMap(item => item.isDirectory() ? tree(path.join(cwd, item.name)).map(p => `${item.name}/${p}`) : [item.name]).sort();
}

for (const client of ['claude', 'codex', 'cursor', 'antigravity']) {
  test(`setup installs ${client} locally and preserves authored instructions and the user's home`, async t => {
    const fx = project(t);
    for (const file of ['AGENTS.md', 'CLAUDE.md', '.cursor/rules/team.mdc']) write(fx.cwd, file, `User-owned ${file}\n`);
    write(fx.homedir, '.codex/config.toml', 'model = "my-model"\n');
    const result = await runSetup(['--client', client, '--connect', 'mobile-mcp,github,jira,figma'], fx);
    assert.equal(result.status, 'prepared'); assert.equal(result.instructions.status, 'installed');
    for (const file of ['AGENTS.md', 'CLAUDE.md', '.cursor/rules/team.mdc']) assert.equal(fs.readFileSync(path.join(fx.cwd, file), 'utf8'), `User-owned ${file}\n`);
    assert.equal(fs.readFileSync(path.join(fx.homedir, '.codex/config.toml'), 'utf8'), 'model = "my-model"\n');
    const wrapper = fs.readFileSync(path.join(fx.cwd, entry(client)), 'utf8');
    for (const link of wrapper.matchAll(/\]\(([^)]+)\)/g)) assert.ok(fs.existsSync(path.resolve(fx.cwd, path.dirname(entry(client)), link[1])));
    assert.ok(inspectMcpConfiguration({ cwd: fx.cwd, homedir: fx.homedir }).some(item => item.client === client));
    assert.equal(result.verification, 'not-run');
    assert.ok(result.connections.results.every(item => item.status === 'configured-unverified'));
    const once = fs.readFileSync(path.join(fx.cwd, '.mobile-ai-agents/setup.json'), 'utf8');
    assert.equal((await runSetup(['--client', client], fx)).status, 'prepared');
    assert.equal(fs.readFileSync(path.join(fx.cwd, '.mobile-ai-agents/setup.json'), 'utf8'), once);
    assert.equal(result.project.build, 'not-run');
  });
}

test('read-only checks and help leave a fresh project unchanged', async t => {
  const fx = project(t);
  assert.deepEqual(await runSetup(['--help'], { ...fx, spawnSync: () => { throw new Error('must not probe'); } }), { help: true });
  const report = await runSetup(['--client', 'claude', '--connect', 'mobile-mcp,figma', '--check'], fx);
  assert.equal(report.status, 'checked');
  assert.ok(report.connections.results.every(item => item.status === 'not-configured'));
  assert.deepEqual(tree(fx.cwd), []);
});

test('ambiguous or absent coding tools never select silently or write files', async t => {
  const fx = project(t);
  const result = await runSetup([], { ...fx, spawnSync: command => ({ status: ['claude', 'codex'].includes(command) ? 0 : 1 }) });
  assert.equal(result.status, 'selection-needed'); assert.deepEqual(tree(fx.cwd), []);
  assert.equal((await runSetup([], fx)).status, 'selection-needed');
});

test('interactive choices configure only the selected tool and services', async t => {
  const fx = project(t); const answers = ['3', 'mobile-mcp,figma'];
  const output = { write() {} };
  const result = await runSetup([], { ...fx, interactive: true, output, ask: async () => answers.shift() });
  assert.equal(result.client, 'cursor');
  assert.deepEqual(result.selectedConnections, ['mobile-mcp', 'figma']);
  assert.equal(fs.existsSync(path.join(fx.cwd, '.agents')), false);
  const servers = JSON.parse(fs.readFileSync(path.join(fx.cwd, '.cursor/mcp.json'))).mcpServers;
  assert.deepEqual(Object.keys(servers), ['mobile-mcp', 'figma']);
});

test('unknown flags, invalid choices and incomplete values fail before any probe or write', async t => {
  const fx = project(t); fx.spawnSync = () => { throw new Error('probe called before validation'); };
  for (const args of [['--client'], ['--client', 'bad'], ['--platform', 'bad'], ['--connect', 'bad'], ['--connect', 'constructor'], ['--connect', '__proto__'], ['--__proto__'], ['--_'], ['--check', 'false'], ['--token', 'SENTINEL'], ['oops']]) {
    await assert.rejects(runSetup(args, fx), error => !error.message.includes('probe called'));
    assert.deepEqual(tree(fx.cwd), []);
  }
});

test('instruction conflicts block all config writes and preserve user content', async t => {
  const fx = project(t); write(fx.cwd, '.claude/skills/mobile-harness/SKILL.md', 'My harness');
  const before = tree(fx.cwd);
  const result = await runSetup(['--client', 'claude', '--connect', 'mobile-mcp'], fx);
  assert.equal(result.status, 'blocked'); assert.deepEqual(tree(fx.cwd), before);
  assert.equal(fs.readFileSync(path.join(fx.cwd, '.claude/skills/mobile-harness/SKILL.md'), 'utf8'), 'My harness');
});

test('edited managed guides are preserved, with no partial addition of requested connections', async t => {
  const fx = project(t);
  await runSetup(['--client', 'antigravity', '--connect', 'mobile-mcp'], fx);
  const guide = path.join(fx.cwd, '.mobile-ai-agents/toolkit/workflows/mobile-harness.md');
  fs.appendFileSync(guide, '\nOwner edits\n');
  const config = fs.readFileSync(path.join(fx.cwd, '.agents/mcp_config.json'), 'utf8');
  const result = await runSetup(['--client', 'antigravity', '--connect', 'mobile-mcp,figma'], fx);
  assert.equal(result.status, 'blocked');
  assert.ok(fs.readFileSync(guide, 'utf8').endsWith('Owner edits\n'));
  assert.equal(fs.readFileSync(path.join(fx.cwd, '.agents/mcp_config.json'), 'utf8'), config);
});

test('malformed configuration and redirected paths fail safely without exposing content', async t => {
  const fx = project(t);
  write(fx.cwd, '.mcp.json', '{"secret":"NEVER-ECHO-THIS",');
  const before = tree(fx.cwd);
  const result = await runSetup(['--client', 'claude', '--connect', 'figma'], fx);
  assert.equal(result.status, 'blocked'); assert.ok(!JSON.stringify(result).includes('NEVER-ECHO-THIS'));
  assert.deepEqual(tree(fx.cwd), before);
  fs.unlinkSync(path.join(fx.cwd, '.mcp.json'));
  fs.symlinkSync(fx.homedir, path.join(fx.cwd, '.claude'), 'dir');
  assert.equal((await runSetup(['--client', 'claude', '--connect', 'figma'], fx)).status, 'blocked');
  assert.deepEqual(fs.readdirSync(fx.homedir), []);
  assert.equal(fs.existsSync(path.join(fx.cwd, '.mcp.json')), false);
});

test('JSON merge preserves unrelated settings, credentials and custom/disabled servers', async t => {
  const fx = project(t);
  const custom = { command: 'custom', env: { PRIVATE_KEY: 'do-not-print' } };
  write(fx.cwd, '.cursor/mcp.json', JSON.stringify({ theme: 'custom', mcpServers: { github: custom, 'mobile-mcp': { command: 'npx', args: ['-y', '@mobilenext/mobile-mcp@latest'], disabled: true } } }));
  const result = await runSetup(['--client', 'cursor', '--connect', 'github,mobile-mcp,figma'], fx);
  const config = JSON.parse(fs.readFileSync(path.join(fx.cwd, '.cursor/mcp.json')));
  assert.deepEqual(config.mcpServers.github, custom); assert.equal(config.theme, 'custom');
  assert.equal(result.connections.results.find(s => s.id === 'github').status, 'existing-needs-review');
  assert.equal(result.connections.results.find(s => s.id === 'mobile-mcp').status, 'disabled');
  assert.ok(!JSON.stringify(result).includes('do-not-print'));
});

test('Codex custom TOML is preserved; tool-owned TOML can add a connection on rerun', async t => {
  const fx = project(t); const file = '.codex/config.toml';
  const original = 'model = "user-choice"\n# PRIVATE_SENTINEL\n'; write(fx.cwd, file, original);
  const custom = await runSetup(['--client', 'codex', '--connect', 'figma'], fx);
  assert.equal(custom.connections.results[0].status, 'manual-merge-needed');
  assert.equal(fs.readFileSync(path.join(fx.cwd, file), 'utf8'), original);
  assert.ok(!JSON.stringify(custom).includes('PRIVATE_SENTINEL'));
  fs.unlinkSync(path.join(fx.cwd, file));
  assert.equal((await runSetup(['--client', 'codex', '--connect', 'mobile-mcp'], fx)).status, 'prepared');
  assert.equal((await runSetup(['--client', 'codex', '--connect', 'figma'], fx)).status, 'prepared');
  const content = fs.readFileSync(path.join(fx.cwd, file), 'utf8');
  assert.ok(content.includes('[mcp_servers.mobile-mcp]')); assert.ok(content.includes('[mcp_servers.figma]'));
});

test('authentication probes never leak raw output or imply verified model/MCP access', async t => {
  const fx = project(t);
  fx.spawnSync = (command, args) => ({ status: command === 'agy' ? (args[0] === '--version' ? 0 : 1) : 1, stdout: 'SENSITIVE_OUTPUT', stderr: 'SENSITIVE_OUTPUT' });
  const result = await runSetup(['--client', 'antigravity'], fx);
  assert.equal(result.authentication.status, 'sign-in-needed'); assert.ok(!JSON.stringify(result).includes('SENSITIVE_OUTPUT'));
  assert.equal(result.verification, 'not-run');
});

test('project detection distinguishes backend JavaScript, RN, Flutter and KMP', t => {
  const fx = project(t);
  write(fx.cwd, 'package.json', '{"dependencies":{"express":"latest"}}'); assert.equal(detectProject(fx.cwd), 'unknown');
  write(fx.cwd, 'package.json', '{"dependencies":{"react-native":"latest"}}'); assert.equal(detectProject(fx.cwd), 'rn');
  write(fx.cwd, 'pubspec.yaml', 'name: app'); assert.equal(detectProject(fx.cwd), 'flutter');
  fs.unlinkSync(path.join(fx.cwd, 'pubspec.yaml')); fs.unlinkSync(path.join(fx.cwd, 'package.json'));
  write(fx.cwd, 'build.gradle.kts', 'plugins { alias(libs.plugins.kotlin.multiplatform) }'); assert.equal(detectProject(fx.cwd), 'kmp');
  const result = collectProjectReadiness('kmp', { ...fx, hostPlatform: 'linux' });
  assert.ok(result.checks.some(item => item.id === 'xcode' && item.status === 'WARN'));
  assert.equal(result.build, 'not-run'); assert.equal(result.mobileMcpAccess, 'unverified');
});

test('read-only inspection separates an existing connection from a newly requested one', async t => {
  const fx = project(t);
  await runSetup(['--client', 'claude', '--connect', 'mobile-mcp'], fx);
  const before = fs.readFileSync(path.join(fx.cwd, '.mcp.json'), 'utf8');
  const report = await runSetup(['--client', 'claude', '--connect', 'mobile-mcp,figma', '--check'], fx);
  assert.equal(report.connections.results[0].status, 'configured-unverified');
  assert.equal(report.connections.results[1].status, 'not-configured');
  assert.equal(fs.readFileSync(path.join(fx.cwd, '.mcp.json'), 'utf8'), before);
});

test('a client switch upgrades shared unchanged guides but preserves the former client entrypoints', async t => {
  const fx = project(t);
  await runSetup(['--client', 'claude'], fx);
  const first = fs.readFileSync(path.join(fx.cwd, entry('claude')), 'utf8');
  assert.equal((await runSetup(['--client', 'codex'], fx)).status, 'prepared');
  assert.equal(fs.readFileSync(path.join(fx.cwd, entry('claude')), 'utf8'), first);
  assert.ok(fs.existsSync(path.join(fx.cwd, entry('codex'))));
});

test('the npm tarball installs four tool entrypoints offline with clean JSON output', t => {
  const fx = project(t);
  const pack = spawnSync('npm', ['pack', '--json', '--pack-destination', fx.root], { cwd: packageRoot, encoding: 'utf8', timeout: 30000 });
  assert.equal(pack.status, 0, pack.stderr);
  const extract = path.join(fx.root, 'extracted'); fs.mkdirSync(extract);
  const unpack = spawnSync('tar', ['-xzf', path.join(fx.root, JSON.parse(pack.stdout)[0].filename), '-C', extract], { encoding: 'utf8' });
  assert.equal(unpack.status, 0, unpack.stderr);
  const preload = path.join(fx.root, 'offline.cjs');
  fs.writeFileSync(preload, `for (const mod of ['node:http','node:https']) { require(mod).get = require(mod).request = () => { throw new Error('Network forbidden'); }; } global.fetch = () => { throw new Error('Network forbidden'); };`);
  for (const client of ['claude', 'codex', 'cursor', 'antigravity']) {
    const child = path.join(fx.root, client); fs.mkdirSync(child);
    const result = spawnSync(process.execPath, ['--require', preload, path.join(extract, 'package/cli/index.js'), 'setup', '--client', client, '--platform', 'cross', '--connect', 'mobile-mcp,figma', '--json'], {
      cwd: child, env: { ...process.env, HOME: fx.homedir, USERPROFILE: fx.homedir, CODEX_HOME: path.join(fx.homedir, '.codex'), PATH: '' }, encoding: 'utf8', timeout: 30000,
    });
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout); assert.equal(report.status, 'prepared');
    assert.ok(fs.existsSync(path.join(child, entry(client))));
    assert.equal(report.connections.results[0].status, 'configured-unverified');
    for (const link of fs.readFileSync(path.join(child, entry(client)), 'utf8').matchAll(/\]\(([^)]+)\)/g)) assert.ok(fs.existsSync(path.resolve(child, path.dirname(entry(client)), link[1])));
  }
});

test('Windows SDK executable names are checked without a shell', t => {
  const fx = project(t);
  const sdk = path.join(fx.root, 'AppData/Android/Sdk');
  for (const file of ['platform-tools/adb.exe', 'emulator/emulator.exe']) write(sdk, file, 'fixture');
  const commands = [];
  const report = collectProjectReadiness('android', { ...fx, hostPlatform: 'win32', env: { PATH: '', LOCALAPPDATA: path.join(fx.root, 'AppData') }, spawnSync: (command, args, opts) => {
    commands.push(command); assert.equal(opts.shell, false);
    if (args[0] === 'devices') return { status: 0, stdout: 'List of devices attached\nqa\tdevice\n' };
    if (args[0] === '-list-avds') return { status: 0, stdout: 'Pixel_9_Pro\n' };
    return { status: 0, stdout: 'available' };
  } });
  assert.ok(commands.some(command => command.endsWith('adb.exe')));
  assert.ok(commands.some(command => command.endsWith('emulator.exe')));
  assert.equal(report.checks.find(item => item.id === 'android-devices').status, 'PASS');
  assert.equal(report.mobileMcpAccess, 'unverified');
});

test('check-only next steps add a missing requested server before asking to authenticate it', async t => {
  const fx = project(t);
  await runSetup(['--client', 'claude'], fx);
  const result = await runSetup(['--client', 'claude', '--connect', 'figma', '--check'], fx);
  assert.equal(result.instructions.status, 'installed');
  assert.ok(result.nextActions.some(action => action.includes('setup --client claude') && action.includes('--connect figma')));
});

test('a concurrent MCP edit is detected before applying any planned configuration', t => {
  const { planConnections, applyConnections } = require('../cli/lib/setup-connections');
  const fx = project(t); write(fx.cwd, '.mcp.json', '{}\n');
  const plan = planConnections('claude', ['figma'], fx);
  write(fx.cwd, '.mcp.json', '{"owner":"edited while planning"}\n');
  assert.throws(() => applyConnections(plan, fx.cwd), /changed during setup/);
  assert.equal(fs.readFileSync(path.join(fx.cwd, '.mcp.json'), 'utf8'), '{"owner":"edited while planning"}\n');
});


test('interactive client selection rejects inherited object names before writing', async t => {
  const fx = project(t);
  await assert.rejects(runSetup([], { ...fx, interactive: true, output: { write() {} }, ask: async () => 'constructor' }), /No coding tool selected/);
  assert.deepEqual(tree(fx.cwd), []);
});

test('timed-out prerequisite probes remain unverified and avoid install or repair diagnoses', t => {
  const fx = project(t); const sdk = path.join(fx.root, 'sdk');
  for (const file of ['platform-tools/adb', 'emulator/emulator']) write(sdk, file, '');
  const failure = Object.assign(new Error('PRIVATE_SENTINEL'), { code: 'ETIMEDOUT' });
  const report = collectProjectReadiness('kmp', { ...fx, hostPlatform: 'darwin', env: { PATH: '', ANDROID_HOME: sdk },
    spawnSync: () => ({ status: null, error: failure, signal: 'SIGTERM', stdout: 'PRIVATE_SENTINEL', stderr: 'PRIVATE_SENTINEL' }),
  });
  for (const id of ['java', 'adb', 'android-devices', 'android-emulator', 'xcode', 'ios-simulators']) {
    const item = report.checks.find(check => check.id === id);
    assert.equal(item.status, 'WARN', id); assert.equal(item.reason, 'timeout', id);
    assert.match(item.action, /[Rr]e(?:run|try)/);
  }
  assert.equal(report.build, 'not-run'); assert.equal(report.mobileMcpAccess, 'unverified');
  assert.ok(!JSON.stringify(report).includes('PRIVATE_SENTINEL')); assert.deepEqual(tree(fx.cwd), []);
});

test('an interrupted sign-in probe suggests rechecking without claiming sign-out or exposing output', async t => {
  const fx = project(t);
  for (const result of [
    { status: null, signal: 'SIGTERM', error: Object.assign(new Error('PRIVATE_SENTINEL'), { code: 'ETIMEDOUT' }) },
    { status: null, signal: 'SIGTERM' },
  ]) {
    const report = await runSetup(['--client', 'claude', '--platform', 'cross', '--connect', 'none', '--check'], {
      ...fx, spawnSync: (command, args) => command === 'claude'
        ? args[0] === '--version' ? { status: 0, stdout: 'Claude' } : { ...result, stdout: 'PRIVATE_SENTINEL', stderr: 'PRIVATE_SENTINEL' }
        : { status: 1 },
    });
    assert.equal(report.authentication.status, 'unverified');
    assert.match(report.authentication.action, /Rerun.*--check/);
    assert.ok(!report.nextActions.some(action => action === 'claude auth login'));
    assert.ok(!JSON.stringify(report).includes('PRIVATE_SENTINEL')); assert.deepEqual(tree(fx.cwd), []);
  }
});

test('a client found on PATH whose version check fails does not imply sign-out', async t => {
  const fx = project(t); const bin = path.join(fx.root, 'bin'); write(bin, 'claude', '');
  const report = await runSetup(['--client', 'claude', '--platform', 'cross', '--connect', 'none', '--check'], {
    ...fx, env: { PATH: bin }, spawnSync: () => ({ status: null, error: Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' }) }),
  });
  assert.equal(report.clients.find(item => item.id === 'claude').cli, 'unverified');
  assert.equal(report.authentication.status, 'unverified'); assert.match(report.authentication.action, /Rerun/);
  assert.ok(!report.nextActions.some(action => action === 'claude auth login')); assert.deepEqual(tree(fx.cwd), []);
});
