'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { installAntigravity } = require('../cli/lib/antigravity-install');
const { setupMcpClient, inspectMcpConfiguration } = require('../cli/commands/mcp');
const packageRoot = path.resolve(__dirname, '..');
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-onboard-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, 'App with spaces');
  const home = path.join(root, 'home');
  fs.mkdirSync(cwd); fs.mkdirSync(home);
  return { root, cwd, home };
}
function run(cliRoot, args, { cwd, home }) {
  const offline = path.join(home, 'offline.cjs');
  fs.writeFileSync(offline, `for (const name of ['node:http', 'node:https']) { const mod = require(name); mod.get = mod.request = () => { throw new Error('Network disabled for install validation'); }; } global.fetch = () => { throw new Error('Network disabled'); };`);
  const result = spawnSync(process.execPath, ['--require', offline, path.join(cliRoot, 'cli/index.js'), ...args], {
    cwd, env: { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: path.join(home, '.codex') }, encoding: 'utf8', timeout: 30000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result;
}
const entries = new Map([
  ['mobile-harness', ['agents/cross-platform/mobile-harness/agent.md']],
  ['mobile-mcp-qa', ['skills/cross-platform/mobile-mcp-qa.md']],
]);

test('Antigravity install resolves local guides, reruns safely, and updates owned files', t => {
  const { cwd } = fixture(t);
  const first = installAntigravity({ packageRoot, cwd, entries });
  assert.ok(first.changed > 0);
  const wrapper = fs.readFileSync(path.join(cwd, '.agents/skills/mobile-harness/SKILL.md'), 'utf8');
  for (const match of wrapper.matchAll(/\]\(([^)]+)\)/g)) {
    assert.ok(fs.statSync(path.resolve(cwd, '.agents/skills/mobile-harness', match[1])).isFile());
  }
  assert.ok(Buffer.byteLength(wrapper) < 24000);
  assert.equal(installAntigravity({ packageRoot, cwd, entries }).changed, 0);
  const file = '.mobile-ai-agents/toolkit/docs/antigravity.md';
  fs.writeFileSync(path.join(cwd, file), 'previous installed version');
  const manifestFile = path.join(cwd, '.mobile-ai-agents/antigravity-install.json');
  const manifest = JSON.parse(fs.readFileSync(manifestFile));
  manifest.files[file] = require('node:crypto').createHash('sha256').update('previous installed version').digest('hex');
  fs.writeFileSync(manifestFile, JSON.stringify(manifest));
  assert.equal(installAntigravity({ packageRoot, cwd, entries }).changed, 1);
  assert.equal(fs.readFileSync(path.join(cwd, file), 'utf8'), fs.readFileSync(path.join(packageRoot, 'docs/antigravity.md'), 'utf8'));
});

test('conflicting skill is preserved before any toolkit files are written', t => {
  const { cwd } = fixture(t);
  const file = path.join(cwd, '.agents/skills/mobile-harness/SKILL.md');
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, 'my own harness');
  assert.throws(() => installAntigravity({ packageRoot, cwd, entries }), /Preserved existing file/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'my own harness');
  assert.equal(fs.existsSync(path.join(cwd, '.mobile-ai-agents')), false);
});

test('locally edited owned files are preserved', t => {
  const { cwd } = fixture(t);
  installAntigravity({ packageRoot, cwd, entries });
  const file = path.join(cwd, '.mobile-ai-agents/toolkit/skills/cross-platform/mobile-mcp-qa.md');
  fs.appendFileSync(file, '\nMy changes\n');
  assert.throws(() => installAntigravity({ packageRoot, cwd, entries }), /Preserved existing file/);
  assert.ok(fs.readFileSync(file, 'utf8').endsWith('My changes\n'));
});

test('linked destination cannot escape the project', t => {
  const { cwd, root } = fixture(t);
  const outside = path.join(root, 'outside'); fs.mkdirSync(outside);
  fs.symlinkSync(outside, path.join(cwd, '.agents'), 'dir');
  assert.throws(() => installAntigravity({ packageRoot, cwd, entries }), /Refusing symlink/);
  assert.deepEqual(fs.readdirSync(outside), []);
  assert.equal(fs.existsSync(path.join(cwd, '.mobile-ai-agents')), false);
});

test('Antigravity MCP setup preserves servers and is detected before global clients', t => {
  const { cwd, home } = fixture(t);
  const file = path.join(cwd, '.agents/mcp_config.json');
  fs.mkdirSync(path.dirname(file)); fs.writeFileSync(file, JSON.stringify({ theme: 'dark', mcpServers: { figma: { url: 'https://example.com/mcp' } } }));
  setupMcpClient('codex', { cwd, homedir: home });
  assert.equal(setupMcpClient('antigravity', { cwd, homedir: home }).file, file);
  assert.equal(setupMcpClient('antigravity', { cwd, homedir: home }).changed, false);
  const config = JSON.parse(fs.readFileSync(file));
  assert.equal(config.theme, 'dark'); assert.equal(config.mcpServers.figma.url, 'https://example.com/mcp');
  assert.equal(inspectMcpConfiguration({ cwd, homedir: home })[0].client, 'antigravity');
  fs.writeFileSync(file, 'invalid json');
  assert.throws(() => setupMcpClient('antigravity', { cwd }), /Invalid JSON/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'invalid json');
});

test('npm package supports fresh offline instruction setup for four coding tools', t => {
  const { root } = fixture(t);
  const pack = spawnSync('npm', ['pack', '--json', '--pack-destination', root], { cwd: packageRoot, encoding: 'utf8', timeout: 30000 });
  assert.equal(pack.status, 0, pack.stderr);
  const tarball = path.join(root, JSON.parse(pack.stdout)[0].filename);
  const extracted = path.join(root, 'extracted'); fs.mkdirSync(extracted);
  const unpack = spawnSync('tar', ['-xzf', tarball, '-C', extracted], { encoding: 'utf8' });
  assert.equal(unpack.status, 0, unpack.stderr);
  for (const client of ['claude', 'codex', 'cursor', 'antigravity']) {
    const fx = fixture(t);
    run(path.join(extracted, 'package'), ['install', '--tool', client, '--platform', 'android', '--mobile-mcp'], fx);
    assert.equal(inspectMcpConfiguration({ cwd: fx.cwd, homedir: fx.home })[0].client, client);
    const entry = {
      claude: path.join(fx.home, '.claude/commands/mobile-harness.md'),
      codex: path.join(fx.cwd, 'AGENTS.md'),
      cursor: path.join(fx.cwd, '.cursor/rules/mobile-harness.mdc'),
      antigravity: path.join(fx.cwd, '.agents/skills/mobile-harness/SKILL.md'),
    }[client];
    assert.ok(fs.statSync(entry).size > 0, entry);
    if (client === 'antigravity') {
      const skillDir = path.join(fx.cwd, '.agents/skills');
      assert.ok(fs.existsSync(path.join(skillDir, 'mobile-harness-workflow/SKILL.md')));
      for (const name of fs.readdirSync(skillDir)) {
        const source = fs.readFileSync(path.join(skillDir, name, 'SKILL.md'), 'utf8');
        assert.ok(source.startsWith(`---\nname: ${name}\ndescription: `));
        for (const match of source.matchAll(/\]\(([^)]+)\)/g)) {
          assert.ok(fs.existsSync(path.resolve(skillDir, name, match[1])), match[1]);
        }
      }
    }
  }
});

test('shell Antigravity installer works from the app directory', t => {
  const fx = fixture(t);
  const result = spawnSync('bash', [path.join(packageRoot, 'install.sh'), '--tool', 'antigravity', '--platform', 'flutter', '--mobile-mcp'], {
    cwd: fx.cwd, env: { ...process.env, HOME: fx.home }, encoding: 'utf8', timeout: 30000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(fs.existsSync(path.join(fx.cwd, '.agents/skills/widget-generator/SKILL.md')));
  assert.ok(fs.existsSync(path.join(fx.cwd, '.agents/mcp_config.json')));
});

test('invalid installer choices fail before writing project files', t => {
  const fx = fixture(t);
  for (const args of [['--tool', 'typo'], ['--platform', 'typo'], ['--tool'], ['--unknown'], ['--tool', 'copilot', '--mobile-mcp']]) {
    const result = spawnSync(process.execPath, [path.join(packageRoot, 'cli/index.js'), 'install', ...args], { cwd: fx.cwd, env: { ...process.env, HOME: fx.home }, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.deepEqual(fs.readdirSync(fx.cwd), []);
  }
});


test('all-tools setup includes Antigravity and all supported MCP clients', t => {
  const fx = fixture(t);
  run(packageRoot, ['install', '--tool', 'all', '--platform', 'cross', '--mobile-mcp'], fx);
  assert.deepEqual(new Set(inspectMcpConfiguration({ cwd: fx.cwd, homedir: fx.home }).map(item => item.client)),
    new Set(['claude', 'cursor', 'codex', 'windsurf', 'antigravity']));
  assert.ok(fs.existsSync(path.join(fx.cwd, '.agents/skills/mobile-harness/SKILL.md')));
});

test('mobile-test prepares an Antigravity request without claiming device execution', t => {
  const fx = fixture(t);
  const result = run(packageRoot, ['mobile-test', '--client', 'antigravity', '--json'], fx);
  const report = JSON.parse(result.stdout);
  assert.equal(report.client, 'antigravity');
  assert.equal(fs.realpathSync(report.setup.file), fs.realpathSync(path.join(fx.cwd, '.agents/mcp_config.json')));
  assert.ok(fs.statSync(report.requestFile).size > 0);
  assert.equal(report.passed, undefined);
});
