'use strict';
const { spawnSync } = require('node:child_process');

const HELP = 'Usage: mobile-ai-agents pr-check --base origin/main --scope PATH [--scope PATH] [--head HEAD] [--json]\nRead-only full PR and local path check. Scopes are literal repository-relative paths, not globs. Fetch the base separately. PASS is not code review or release approval.';

function parseArgs(args) {
  const options = { base: 'origin/main', head: 'HEAD', scopes: [] };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (['--help', '-h'].includes(flag)) { options.help = true; continue; }
    if (flag === '--json') { options.json = true; continue; }
    if (!['--base', '--head', '--scope'].includes(flag)) throw new Error('Unknown pr-check option: ' + flag);
    const value = args[++i];
    if (!value || value.startsWith('-')) throw new Error(flag + ' requires a value.');
    if (flag === '--scope') options.scopes.push(value);
    else options[flag.slice(2)] = value;
  }
  return options;
}

function validateScope(scope) {
  const value = scope.replace(/\/+$/, '');
  if (!value || value.startsWith('/') || value.includes('\\') ||
      /[\x00-\x1f*?\[\]]/.test(value) || /^[A-Za-z]:/.test(value) ||
      value.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error('Invalid scope ' + JSON.stringify(scope) + ': use a literal repository-relative path.');
  }
  return value;
}

function collectPrScope({ cwd = process.cwd(), base = 'origin/main', head = 'HEAD', scopes = [] } = {}) {
  if (!scopes.length) throw new Error('At least one --scope is required.');
  const allowed = [...new Set(scopes.map(validateScope))];
  function git(args, location = cwd) {
    const r = spawnSync('git', args, { cwd: location, encoding: 'utf8', timeout: 15000, maxBuffer: 16 * 1024 * 1024 });
    if (r.error || r.status !== 0) throw new Error('Git check failed (' + args[0] + '): ' + (r.stderr || r.error?.message || 'command failed').trim());
    return r.stdout;
  }
  const root = git(['rev-parse', '--show-toplevel']).trim();
  const run = args => git(args, root);
  const resolve = ref => run(['rev-parse', '--verify', '--end-of-options', ref + '^{commit}']).trim();
  const baseSha = resolve(base), headSha = resolve(head);
  const mergeBase = run(['merge-base', baseSha, headSha]).trim();
  const paths = args => run(args).split('\0').filter(Boolean);
  const branchFiles = paths(['diff', '--name-only', '-z', '--no-renames', mergeBase, headSha, '--']);
  const stagedFiles = paths(['diff', '--cached', '--name-only', '-z', '--no-renames', 'HEAD', '--']);
  const unstagedFiles = paths(['diff', '--name-only', '-z', '--no-renames', '--']);
  const untrackedFiles = paths(['ls-files', '--others', '--exclude-standard', '-z', '--']);
  const changedFiles = [...new Set([...branchFiles, ...stagedFiles, ...unstagedFiles, ...untrackedFiles])].sort();
  const outOfScope = changedFiles.filter(file => !allowed.some(scope => file === scope || file.startsWith(scope + '/')));
  return { status: outOfScope.length ? 'FAIL' : 'PASS', root,
    base: { ref: base, sha: baseSha }, head: { ref: head, sha: headSha }, mergeBase,
    scopes: allowed, branchFiles, stagedFiles, unstagedFiles, untrackedFiles, changedFiles, outOfScope,
    note: 'Path scope only. No fetch, code review, merge, or release performed. Ignored files excluded; local base freshness is not verified.' };
}

async function cmdPrCheck(args) {
  const options = parseArgs(args);
  if (options.help) { console.log(HELP); return; }
  const report = collectPrScope(options);
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('PR scope: ' + report.status);
    console.log('Base: ' + report.base.ref + ' (' + report.base.sha + ')');
    console.log('Head: ' + report.head.ref + ' (' + report.head.sha + ')');
    for (const file of report.changedFiles) console.log('  ' + (report.outOfScope.includes(file) ? 'OUTSIDE' : 'allowed') + ' ' + JSON.stringify(file));
    console.log(report.note);
  }
  if (report.status === 'FAIL') process.exitCode = 1;
  return report;
}
module.exports = { cmdPrCheck, collectPrScope, parseArgs };
