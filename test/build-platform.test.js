'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cmdBuild } = require('../cli/commands/build');

function dependencies(status, calls) {
  return {
    spawnSync: (client,args) => {
      assert.deepEqual(args,['--version']); calls.push(client); return {status:0};
    },
    inspectMcpConfiguration: () => [],
    collectAndroidDoctor: () => {
      calls.push('android-doctor');
      return {status,platform:'android',checks:[{status,id:'android-devices',summary:'Device check',action:'Connect your test device.'}]};
    },
  };
}
test('platform readiness includes doctor failures and returns a failing exit status', t => {
  const previous=process.exitCode; t.after(()=>{process.exitCode=previous;});
  process.exitCode=0;
  const calls=[];
  const report=cmdBuild(['--check','--platform','android','--client','codex','--json'],dependencies('FAIL',calls));
  assert.equal(report.platform.status,'FAIL'); assert.equal(process.exitCode,1);
  assert.match(report.platformVerification,/no app built/);
  assert.deepEqual(calls,['codex','android-doctor']);
});
test('platform warnings stay visible without failing an explicitly selected client', t => {
  const previous=process.exitCode; t.after(()=>{process.exitCode=previous;});
  process.exitCode=0;
  const report=cmdBuild(['--check','--platform','android','--client','claude'],dependencies('WARN',[]));
  assert.equal(report.platform.status,'WARN'); assert.equal(process.exitCode,0);
});
test('auto client ambiguity does not hide the Android report', t => {
  const previous=process.exitCode; t.after(()=>{process.exitCode=previous;});
  process.exitCode=0;
  const calls=[];
  const report=cmdBuild(['--check','--client','auto','--platform','android','--json'],dependencies('PASS',calls));
  assert.equal(report.status,'selection-required'); assert.equal(report.platform.status,'PASS');
  assert.equal(process.exitCode,1); assert.deepEqual(calls,['claude','codex','android-doctor']);
});
test('unsupported platform and conflicting modes fail before running tools', () => {
  for (const args of [['--check','--platform','ios'],['App','--platform','android'],['--status','--platform','android'],['--check','--platform']]) {
    assert.throws(()=>cmdBuild(args,{spawnSync:()=>{throw new Error('Unexpected probe');}}),/platform/);
  }
});
