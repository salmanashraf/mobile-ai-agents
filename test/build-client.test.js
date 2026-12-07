'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { detectBuildClients } = require('../cli/lib/build-client');
const { cmdBuild } = require('../cli/commands/build');

function deps(available, calls = []) {
  return {
    inspectMcpConfiguration: () => [],
    setupMcpClient: client => { calls.push(`setup:${client}`); return {changed:false}; },
    spawnSync: (client, args, opts) => {
      if (args[0] === '--version') {
        assert.equal(opts.timeout,5000); assert.equal(opts.shell,false);
        calls.push(`probe:${client}`);
        return available.includes(client) ? {status:0} : {error:{code:'ENOENT'}};
      }
      calls.push(`launch:${client}`); return {status:0};
    },
  };
}
test('detects exactly one installed client while preserving unknown authentication', () => {
  for (const client of ['codex','claude']) {
    const report=detectBuildClients(deps([client]));
    assert.equal(report.selectedClient,client);
    assert.equal(report.clients[0].authentication,'not-checked');
  }
});
test('missing or multiple clients never silently select a provider', () => {
  assert.equal(detectBuildClients(deps([])).status,'unavailable');
  assert.equal(detectBuildClients(deps(['claude','codex'])).status,'selection-required');
  const calls=[];
  assert.throws(()=>cmdBuild(['App','--client','auto','--mobile-mcp'],deps(['claude','codex'],calls)),/Choose --client/);
  assert.deepEqual(calls,['probe:claude','probe:codex']);
});
test('resolved client is configured and launched in the right order', () => {
  const calls=[];
  cmdBuild(['App','--client','auto','--mobile-mcp'],deps(['codex'],calls));
  assert.deepEqual(calls,['probe:claude','probe:codex','setup:codex','launch:codex']);
});
test('preview stays offline even with automatic selection', () => {
  const calls=[];
  cmdBuild(['App','--client','auto','--preview'],deps([],calls));
  assert.deepEqual(calls,[]);
});
test('invalid build inputs fail before probing clients', () => {
  const calls=[];
  assert.throws(()=>cmdBuild(['--client','auto'],deps([],calls)),/Describe your app/);
  assert.deepEqual(calls,[]);
});
