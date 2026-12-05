'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { inspectBuildContext } = require('../cli/lib/build-context');
const { buildPrompt, cmdBuild } = require('../cli/commands/build');
function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'build-context-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true})); return cwd;
}
test('status lists context without reading file contents or launching clients', t => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd,'TASKS.md'),'private instructions');
  const result = spawnSync(process.execPath,[path.resolve(__dirname,'../cli/index.js'),'build','--status','--json'],{cwd,encoding:'utf8',timeout:10000,env:{...process.env,PATH:''}});
  assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout);
  assert.deepEqual(report.files,['TASKS.md']); assert.equal(report.canResume,true);
  assert.equal(report.verification,'not-performed');
  assert.ok(!result.stdout.includes('private instructions'));
  assert.deepEqual(fs.readdirSync(cwd),['TASKS.md']);
});
test('custom handoff supports spaces and appears in resume without private contents', t => {
  const cwd=fixture(t);
  fs.mkdirSync(path.join(cwd,'planning'));
  fs.writeFileSync(path.join(cwd,'planning/Next steps.md'),'private project text');
  const report=inspectBuildContext(cwd,'planning/Next steps.md');
  assert.equal(report.selectedContext,'planning/Next steps.md'); assert.equal(report.canResume,true);
  const prompt=buildPrompt({_:[],resume:true,context:'planning/Next steps.md'},cwd);
  assert.match(prompt,/planning\/Next steps.md/); assert.ok(!prompt.includes('private project text'));
});
test('missing and empty context never imply resumable work', t => {
  const cwd=fixture(t); assert.equal(inspectBuildContext(cwd).canResume,false);
  fs.writeFileSync(path.join(cwd,'TASKS.md'),'');
  assert.equal(inspectBuildContext(cwd).canResume,false);
  for (const name of ['missing.md','TASKS.md','.']) assert.throws(()=>inspectBuildContext(cwd,name),/non-empty file/);
});
test('external files, symlinks, and traversal cannot become selected context', t => {
  const cwd=fixture(t); const outside=fixture(t);
  fs.writeFileSync(path.join(outside,'private.md'),'private');
  fs.symlinkSync(path.join(outside,'private.md'),path.join(cwd,'link.md'));
  for (const name of ['link.md',path.join(outside,'private.md'),path.relative(cwd,path.join(outside,'private.md'))]) assert.throws(()=>inspectBuildContext(cwd,name),/within this project/);
});
test('conflicting status options fail before setup or launch', () => {
  for (const args of [['--status','--mobile-mcp'],['--status','--resume'],['--status','--preview'],['--context','handoff.md']]) {
    assert.throws(()=>cmdBuild(args),/--status|--context/);
  }
});
