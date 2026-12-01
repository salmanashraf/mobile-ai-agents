'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildPrompt } = require('../cli/commands/build');
const { spawnSync } = require('child_process');
test('resume references saved files without embedding their private contents or modifying them', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-resume-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  fs.writeFileSync(path.join(cwd,'TASKS.md'),'private project detail');
  const prompt = buildPrompt({_:[],resume:true},cwd);
  assert.match(prompt,/RESUME MODE/);
  assert.match(prompt,/TASKS.md/);
  assert.ok(!prompt.includes('private project detail'));
  assert.equal(fs.readFileSync(path.join(cwd,'TASKS.md'),'utf8'),'private project detail');
  assert.match(prompt,/new conversation using project files/);
});
test('resume rejects absent context, directory impostors, and conflicting new requirements', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-resume-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  assert.throws(()=>buildPrompt({_:[],resume:true},cwd),/No saved build context/);
  fs.mkdirSync(path.join(cwd,'TASKS.md'));
  assert.throws(()=>buildPrompt({_:[],resume:true},cwd),/No saved build context/);
  assert.throws(()=>buildPrompt({_:['Another app'],resume:true},cwd),/without a new goal/);
});
test('existing docs layout resumes from backlog without embedding private data', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-resume-docs-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  fs.mkdirSync(path.join(cwd,'docs'));
  fs.writeFileSync(path.join(cwd,'docs/BACKLOG.md'),'private backlog content');
  fs.writeFileSync(path.join(cwd,'docs/LOOP.md'),'private loop content');
  const prompt = buildPrompt({_:[],resume:true},cwd);
  assert.match(prompt,/docs\/BACKLOG.md/);
  assert.match(prompt,/docs\/LOOP.md/);
  assert.ok(!prompt.includes('private backlog content'));
  assert.ok(!prompt.includes('private loop content'));
});
test('resume does not follow context links outside the project', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-resume-links-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-outside-'));
  t.after(()=>{fs.rmSync(cwd,{recursive:true,force:true});fs.rmSync(outside,{recursive:true,force:true});});
  fs.writeFileSync(path.join(outside,'BACKLOG.md'),'outside private context');
  fs.symlinkSync(outside,path.join(cwd,'docs'),'dir');
  assert.throws(()=>buildPrompt({_:[],resume:true},cwd),/No saved build context/);
});
test('CLI preview works from a docs-based app without launching an AI client or modifying files', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-resume-cli-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  fs.mkdirSync(path.join(cwd,'docs'));
  fs.writeFileSync(path.join(cwd,'docs/BACKLOG.md'),'sensitive task contents');
  const result = spawnSync(process.execPath,[path.resolve(__dirname,'../cli/index.js'),'build','--resume','--preview'],{cwd,encoding:'utf8',timeout:10000});
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/docs\/BACKLOG.md/);
  assert.ok(!result.stdout.includes('sensitive task contents'));
  assert.deepEqual(fs.readdirSync(cwd),['docs']);
  assert.equal(fs.readFileSync(path.join(cwd,'docs/BACKLOG.md'),'utf8'),'sensitive task contents');
});
