'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { getGuidance } = require('../lib/verify-codex');
const { runBounded } = require('../lib/verify-process');
const ROOT = path.resolve(__dirname, '../..');
const HELP = `Usage: mobile-ai-agents verify [--client codex] [--preview] [--json]
Run discovered test/build checks and save verification reports. No API key required.
Options: --plan project-plan.json --timeout 30..600 --out relative/directory
         --device (open Codex for device QA after checks; requires a terminal)
Preview inspects files only. Project check commands execute local project code.
Device QA remains unverified by this runner; a prepared request is not device evidence.`;

function parseArgs(args) {
  const opts = { client: 'codex', timeout: 300, out: '.mobile-ai-agents/verification' };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (seen.has(flag)) throw new Error('Duplicate verify option: ' + flag);
    seen.add(flag);
    if (['--help', '-h', '--preview', '--json', '--device'].includes(flag)) { opts[flag === '-h' ? 'help' : flag.slice(2)] = true; continue; }
    if (!['--client', '--timeout', '--out', '--plan'].includes(flag)) throw new Error('Unknown verify option: ' + flag);
    const value = args[++i];
    if (!value || value.startsWith('-') || /[\x00-\x1f]/.test(value)) throw new Error(flag + ' requires a value.');
    opts[flag.slice(2)] = value;
  }
  if (opts.client !== 'codex') throw new Error('verify currently supports --client codex only.');
  opts.timeout = Number(opts.timeout);
  if (!Number.isInteger(opts.timeout) || opts.timeout < 30 || opts.timeout > 600) throw new Error('--timeout must be 30 to 600 seconds per check.');
  if (opts.device && opts.json) throw new Error('--device needs interactive output; omit --json.');
  return opts;
}

function localPath(root, relative, create = false) {
  if (typeof relative !== 'string' || !relative || path.isAbsolute(relative) || /[\\\x00-\x1f]/.test(relative) ||
    relative.split('/').some(p => !p || p === '..' || p === '.') || /^[A-Za-z]:/.test(relative)) throw new Error('Use a project-relative path without traversal.');
  let current = root;
  for (const segment of relative.split('/')) {
    current = path.join(current, segment);
    if (fs.existsSync(current) || (() => { try { fs.lstatSync(current); return true; } catch { return false; } })()) {
      if (fs.lstatSync(current).isSymbolicLink()) throw new Error('Verification paths must not contain symbolic links.');
    } else if (create) fs.mkdirSync(current);
  }
  return current;
}

function readLocal(root, relative) {
  const file = localPath(root, relative);
  if (!fs.existsSync(file)) return null;
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > 256000) throw new Error('Project metadata must be a regular file smaller than 256 KB.');
  return fs.readFileSync(file, 'utf8');
}

function validatePlan(plan, root) {
  if (!plan || Object.keys(plan).sort().join() !== 'checks,version' || plan.version !== 1 || !Array.isArray(plan.checks) || plan.checks.length > 12) throw new Error('Invalid verification plan; use version 1 and up to 12 checks.');
  const ids = new Set();
  return plan.checks.map(c => {
    if (!c || Object.keys(c).some(k => !['id', 'kind', 'command', 'args', 'cwd'].includes(k)) ||
      !/^[a-z][a-z0-9-]{0,39}$/.test(c.id) || ids.has(c.id) || !['test', 'build'].includes(c.kind) ||
      !['npm', 'node', 'flutter', 'dart', 'swift', 'xcodebuild', './gradlew'].includes(c.command) ||
      !Array.isArray(c.args) || !c.args.length || c.args.length > 30 || c.args.some(a => typeof a !== 'string' || a.length > 500 || /[\x00-\x1f]/.test(a))) throw new Error('Invalid check in verification plan.');
    ids.add(c.id);
    const cwd = c.cwd ? localPath(root, c.cwd) : root;
    if (!fs.statSync(cwd).isDirectory()) throw new Error('Check cwd must be a project directory.');
    if (c.command === './gradlew' && !readLocal(cwd, 'gradlew')) throw new Error('Gradle wrapper must be a local project file.');
    // Reject direct deployment/install operations. Project scripts themselves remain trusted local code.
    if (c.args.some(a => /^(publish|deploy|install|ci|release|archive|-exportArchive)$/.test(a))) throw new Error('Verification plans cannot request install, deployment or release operations.');
    if (c.command === 'node' && c.args.some(a => ['-e', '--eval', '-p', '--print'].includes(a))) throw new Error('Inline Node code is not supported in verification plans.');
    return { id: c.id, kind: c.kind, command: c.command, args: c.args, cwd: c.cwd || '' };
  });
}

function discover(root, planFile) {
  if (planFile) {
    const content = readLocal(root, planFile);
    if (content === null) throw new Error('Verification plan was not found.');
    return { platform: 'project plan', checks: validatePlan(JSON.parse(content), root), discovery: null };
  }
  if (readLocal(root, 'pubspec.yaml') !== null) return { platform: 'Flutter / Android target', checks: [
    { id: 'flutter-tests', kind: 'test', command: 'flutter', args: ['test', '--no-pub'], cwd: '' },
    { id: 'flutter-android-build', kind: 'build', command: 'flutter', args: ['build', 'apk', '--debug', '--no-pub'], cwd: '' }
  ], discovery: null };
  if (readLocal(root, 'gradlew') !== null) return { platform: 'Gradle / Android target', checks: [], discovery: {
    id: 'gradle-discovery', kind: 'discovery', command: './gradlew', args: ['tasks', '--all', '--console=plain', '--no-daemon'], cwd: ''
  } };
  const packageText = readLocal(root, 'package.json');
  if (packageText !== null) {
    const scripts = JSON.parse(packageText).scripts || {};
    return { platform: 'JavaScript package scripts', checks: ['test', 'build'].filter(k => typeof scripts[k] === 'string' && scripts[k].trim()).map(k => ({ id: 'npm-' + k, kind: k, command: 'npm', args: ['run', k], cwd: '' })), discovery: null };
  }
  if (readLocal(root, 'Package.swift') !== null) return { platform: 'Swift package', checks: ['test', 'build'].map(k => ({ id: 'swift-' + k, kind: k, command: 'swift', args: [k], cwd: '' })), discovery: null };
  return { platform: 'unrecognized project', checks: [], discovery: null };
}

function gradleChecks(output) {
  const tasks = output.split('\n').map(l => l.match(/^([\w:-]+)\s+-\s+/)?.[1]).filter(Boolean);
  function select(names) {
    for (const name of names) { const matches = tasks.filter(t => t === name || t.endsWith(':' + name)); if (matches.length === 1) return matches[0]; if (matches.length > 1) return null; }
    return null;
  }
  const chosen = [['test', select(['testDebugUnitTest', 'desktopTest', 'jvmTest', 'test'])], ['build', select(['assembleDebug'])]];
  return chosen.filter(([, task]) => task).map(([kind, task]) => ({ id: 'gradle-' + kind, kind, command: './gradlew', args: [task, '--console=plain', '--no-daemon'], cwd: '' }));
}

function redact(value) {
  return String(value || '').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\b(?:sk-[\w-]{8,}|gh[pousr]_[\w]{10,}|npm_[\w]{10,})\b/g, '[redacted-token]')
    .replace(/(authorization\s*[:=]\s*)[^\r\n]*/gi, '$1[redacted]')
    .replace(/((?:authorization|password|secret|api[_-]?key|access[_-]?token|refresh[_-]?token)\s*[:=]\s*)([^\s,;]+)/gi, '$1[redacted]');
}

function runCheck(check, root, runDir, timeout, runner = runBounded) {
  const cwd = check.cwd ? localPath(root, check.cwd) : root;
  const started = new Date().toISOString();
  const result = runner(check.command, check.args, { cwd, shell: false, encoding: 'utf8', timeout: timeout * 1000, killSignal: 'SIGKILL', maxBuffer: 4 * 1024 * 1024 });
  const timedOut = result.error?.code === 'ETIMEDOUT';
  const status = timedOut ? 'TIMEOUT' : result.error || result.signal || result.status !== 0 ? 'FAIL' : 'PASS';
  const output = redact((result.stdout || '') + '\n' + (result.stderr || ''));
  const log = check.id + '.log';
  fs.writeFileSync(path.join(runDir, log), output, { flag: 'wx', mode: 0o600 });
  return { id: check.id, kind: check.kind, command: check.command, args: check.args, cwd: check.cwd || '.', status,
    exitCode: Number.isInteger(result.status) ? result.status : null, signal: result.signal || null,
    reason: timedOut ? 'deadline exceeded' : result.error?.code === 'ENOENT' ? 'tool unavailable' : result.error?.code === 'ENOBUFS' ? 'output limit exceeded' : result.error ? 'runner could not complete the command' : null,
    started, finished: new Date().toISOString(), log, logSha256: crypto.createHash('sha256').update(output).digest('hex') };
}

function overall(checks) {
  if (checks.some(c => ['FAIL', 'TIMEOUT'].includes(c.status))) return 'FAIL';
  if (!checks.some(c => c.kind === 'test' || c.kind === 'build')) return 'BLOCKED';
  return 'PARTIAL'; // Device behavior is not proved by local command exits.
}

function render(report) {
  const checks = report.checks.map(c => `- ${c.status}: ${c.id} (exit ${c.exitCode === null ? 'unavailable' : c.exitCode})\n  Command: ${JSON.stringify([c.command, ...c.args])}\n  Log: ${c.log} / SHA-256 ${c.logSha256}`).join('\n');
  const actions = report.guidance.actions.map(a => `- ${JSON.stringify(a.checkId)}: ${JSON.stringify(a.action)}`).join('\n');
  return `# Verification report\n\nStatus: ${report.status}\nProject type: ${report.platform}\n\n## Executed checks\n\n${checks || 'No supported test/build checks were found.'}\n\n## Unverified\n\n${report.unverified.map(x => '- ' + x).join('\n')}\n\n## Next actions\n\nCodex guidance: ${report.guidance.status}\n${actions || 'Inspect local check logs, resolve failures, and run the device QA request.'}\n\nDevice QA request: DEVICE_QA_REQUEST.md\n\nCommand exits are execution evidence, not test coverage or release approval. Logs are local and may still contain sensitive project output; automatic redaction is incomplete.\n`;
}

function cmdVerify(args, dependencies = {}) {
  const opts = parseArgs(args);
  if (opts.help) { console.log(HELP); return; }
  if (opts.device && !opts.preview && !(dependencies.isTTY ?? (process.stdin.isTTY && process.stdout.isTTY))) throw new Error('--device requires an interactive terminal.');
  const root = fs.realpathSync(dependencies.cwd || process.cwd());
  localPath(root, opts.out); // Validate paths before reading or running project commands.
  const plan = discover(root, opts.plan);
  if (opts.preview) { console.log(JSON.stringify({ ...plan, note: 'Offline plan only. Gradle task discovery and all checks have not run.' }, null, 2)); return plan; }
  const parent = localPath(root, opts.out, true);
  const runDir = fs.mkdtempSync(path.join(parent, 'run-'));
  fs.chmodSync(runDir, 0o700);
  const checks = [];
  const execute = check => {
    if (!opts.json) console.error(`Verifying ${check.id}...`);
    const result = runCheck(check, root, runDir, opts.timeout, dependencies.runner);
    checks.push(result);
    if (!opts.json) console.error(`${result.status}: ${check.id}`);
    return result;
  };
  let selected = plan.checks;
  if (plan.discovery) {
    const result = execute(plan.discovery);
    selected = result.status === 'PASS' ? gradleChecks(fs.readFileSync(path.join(runDir, result.log), 'utf8')) : [];
  }
  for (const check of selected) execute(check);
  const unverified = ['Device UI/API behavior, screenshots, accessibility, and release readiness.'];
  for (const kind of ['test', 'build']) if (!checks.some(c => c.kind === kind)) unverified.push('No unambiguous ' + kind + ' check was discovered; provide an explicit project plan.');
  if (plan.platform.includes('Android target')) unverified.push('iOS and other targets were not checked.');
  const report = { version: 1, platform: plan.platform, status: overall(checks), checks,
    device: { status: 'UNVERIFIED', request: 'DEVICE_QA_REQUEST.md' }, unverified,
    guidance: { status: 'NOT_RUN', actions: [] }, reportDir: path.relative(root, runDir).split(path.sep).join('/') };
  const request = `# Verify this app on the selected test device\n\nUse the Mobile MCP QA guide at ${path.join(ROOT, 'skills/cross-platform/mobile-mcp-qa.md')} and workflow at ${path.join(ROOT, 'workflows/mobile-mcp-qa.md')}.\nRead ${path.join(runDir, 'result.json')} first for actual command outcomes.\nList devices, confirm the intended owned emulator/simulator, then verify the requested feature and error states. Ask for the intended flow/app id when missing. Do not operate unrelated devices or production accounts. Capture screenshots and actual tool/network evidence. Save DEVICE_QA_REPORT.md alongside this request. Distinguish PASS, FAIL and UNVERIFIED per assertion. Do not modify result.json or VERIFICATION_REPORT.md or claim that a prepared request proves device QA. Do not fix, publish, deploy, install dependencies, or submit to stores as part of this verification.\n`;
  fs.writeFileSync(path.join(runDir, 'DEVICE_QA_REQUEST.md'), request, { flag: 'wx', mode: 0o600 });
  const write = () => {
    fs.writeFileSync(path.join(runDir, 'result.json'), JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
    fs.writeFileSync(path.join(runDir, 'VERIFICATION_REPORT.md'), render(report), { mode: 0o600 });
  };
  write(); // Evidence survives a model failure or interruption.
  if (checks.length) {
    try { report.guidance = (dependencies.guidance || getGuidance)(checks, { runner: dependencies.modelRunner, env: dependencies.env }); }
    catch { report.guidance = { status: 'UNAVAILABLE', actions: [] }; }
  }
  write();
  if (opts.json) console.log(JSON.stringify(report, null, 2));
  else console.log(`Verification: ${report.status}\nReport: ${path.join(runDir, 'VERIFICATION_REPORT.md')}\nDevice QA: UNVERIFIED\nCodex guidance: ${report.guidance.status}`);
  if (opts.device) {
    const result = (dependencies.deviceRunner || spawnSync)('codex', ['--', `Read ${path.join(runDir, 'DEVICE_QA_REQUEST.md')} and perform the verification with the connected tools. Report unavailable checks honestly.`], { cwd: root, shell: false, stdio: 'inherit' });
    if (result.error || result.signal || result.status !== 0) console.error('Device QA session did not complete. Local check evidence is saved; device QA remains unverified.');
    console.log('Device session output requires review. The local runner does not certify device results.');
  }
  if (report.status === 'FAIL' || report.status === 'BLOCKED') process.exitCode = 1;
  return report;
}
module.exports = { cmdVerify, discover, validatePlan, gradleChecks, localPath, parseArgs, runCheck, overall, redact };
