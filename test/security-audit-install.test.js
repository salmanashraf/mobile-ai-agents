'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const canonical = fs.readFileSync(path.join(root, 'templates/security-audit-report.md'), 'utf8');

test('the portable workflow carries the complete canonical report without external template reads', () => {
  const workflow = fs.readFileSync(path.join(root, 'workflows/security-audit-loop.md'), 'utf8');
  assert.ok(workflow.includes('```markdown\n' + canonical + '```'));
});

for (const platform of ['android', 'ios', 'flutter', 'rn', 'gaming', 'all']) {
  test(`Codex ${platform} install includes the usable security loop and existing audit modules`, t => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'security-loop-install-'));
    t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
    const result = spawnSync(process.execPath, [path.join(root, 'cli/index.js'), 'install', '--tool', 'codex', '--platform', platform], {
      cwd, encoding: 'utf8', shell: false, timeout: 15000, maxBuffer: 2 * 1024 * 1024
    });
    assert.equal(result.status, 0, result.stderr);
    const installed = fs.readFileSync(path.join(cwd, 'AGENTS.md'), 'utf8');
    assert.ok(installed.includes('### security-audit-loop\n'));
    assert.ok(installed.includes(canonical));
    assert.ok(installed.includes('### security-audit\n'));
    assert.ok(installed.includes('### security-scanner\n'));
  });
}

test('the standalone shell installer also carries the portable loop into Codex', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'security-loop-shell-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  for (const name of ['agents', 'skills', 'workflows']) fs.cpSync(path.join(root, name), path.join(cwd, name), { recursive: true });
  fs.copyFileSync(path.join(root, 'install.sh'), path.join(cwd, 'install.sh'));
  const result = spawnSync('bash', ['install.sh', '--tool', 'codex', '--platform', 'gaming'], {
    cwd, encoding: 'utf8', shell: false, timeout: 15000, maxBuffer: 2 * 1024 * 1024
  });
  assert.equal(result.status, 0, result.stderr);
  const installed = fs.readFileSync(path.join(cwd, 'AGENTS.md'), 'utf8');
  assert.ok(installed.includes('## WORKFLOW: security-audit-loop\n'));
  assert.ok(installed.includes(canonical));
});
