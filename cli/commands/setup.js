'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const readline = require('node:readline/promises');
const { parseOptions } = require('../lib/options');
const { planProjectToolkit, checkDestination } = require('../lib/antigravity-install');
const { SERVICES, planConnections, applyConnections } = require('../lib/setup-connections');
const { CLIENTS, detectClients, authentication, detectProject, collectProjectReadiness } = require('../lib/setup-readiness');

const REPORT = '.mobile-ai-agents/setup.json';
const PLATFORMS = ['all', 'android', 'ios', 'flutter', 'rn', 'kmp', 'gaming', 'cross'];
const FLAGS = new Set(['_', 'client', 'platform', 'connect', 'check', 'json', 'no-interactive']);
function selection(value) {
  if (value === undefined || value === '' || (typeof value === 'string' && value.trim().toLowerCase() === 'none')) return [];
  if (typeof value !== 'string') throw new Error('--connect needs comma-separated service names or none.');
  const items = [...new Set(value.split(',').map(item => item.trim().toLowerCase()))];
  if (!items.length || items.some(item => !Object.hasOwn(SERVICES, item))) throw new Error('Choose mobile-mcp, github, jira, figma, or none for connections.');
  return items;
}
function options(args) {
  for (const argument of args) {
    if (argument.startsWith('--') && (argument.slice(2) === '_' || !FLAGS.has(argument.slice(2)))) throw new Error('Unsupported setup option. Use setup --help.');
  }
  const opts = parseOptions(args);
  for (const flag of Object.keys(opts)) if (!FLAGS.has(flag)) throw new Error(`Unsupported setup option --${flag}. Use setup --help.`);
  if (opts._.length) throw new Error('Setup accepts named options only. Use setup --help.');
  for (const key of ['check', 'json', 'no-interactive']) if (opts[key] !== undefined && opts[key] !== true) throw new Error(`--${key} does not take a value.`);
  if (opts.client !== undefined && ![...Object.keys(CLIENTS), 'auto'].includes(opts.client)) throw new Error('--client needs claude, codex, cursor, antigravity, or auto.');
  if (opts.platform !== undefined && !PLATFORMS.includes(opts.platform)) throw new Error('--platform needs android, ios, flutter, rn, kmp, gaming, cross, or all.');
  selection(opts.connect);
  return opts;
}
function previousSetup(cwd) {
  try {
    const file = checkDestination(cwd, REPORT);
    if (!fs.existsSync(file)) return null;
    if (fs.statSync(file).size > 2 * 1024 * 1024) return null;
    const report = JSON.parse(fs.readFileSync(file, 'utf8'));
    return report.owner === 'mobile-ai-agents-setup' && report.version === 1 && Object.hasOwn(CLIENTS, report.client)
      ? { client: report.client, connections: Array.isArray(report.selectedConnections) && report.selectedConnections.every(id => Object.hasOwn(SERVICES, id)) ? report.selectedConnections : [] } : null;
  } catch { return null; }
}
function entryPath(client) {
  return client === 'cursor' ? '.cursor/rules/mobile-harness.mdc' : `${client === 'claude' ? '.claude' : '.agents'}/skills/mobile-harness/SKILL.md`;
}
function nextActions(report) {
  const actions = [];
  const tool = CLIENTS[report.client];
  const detected = report.clients.find(item => item.id === report.client);
  if (!detected.detected) actions.push(`Install ${tool.label}, then open this app project in it.`);
  if (report.instructions.status !== 'installed' || report.connections.results.some(item => item.status === 'not-configured')) {
    const platform = PLATFORMS.includes(report.project.platform) ? ` --platform ${report.project.platform}` : '';
    actions.push(`Run mobile-ai-agents setup --client ${report.client}${platform}${report.selectedConnections.length ? ` --connect ${report.selectedConnections.join(',')}` : ''}.`);
  }
  if (report.authentication.status !== 'signed-in-reported') actions.push(report.authentication.action);
  for (const item of report.connections.results) {
    if (item.status === 'manual-merge-needed' || item.status === 'existing-needs-review' || item.status === 'disabled') actions.push(`${item.label}: ${item.action}`);
    else actions.push(`${item.label}: ${SERVICES[item.id].action}`);
  }
  for (const item of report.project.checks) if (item.status !== 'PASS' && item.action) actions.push(item.action);
  actions.push(`Restart/trust the project in ${tool.label}, then send: ${tool.start}`);
  actions.push('Ask the agent to identify its loaded Mobile Harness guide. Describe one feature or attach your brief, then request a scoped plan, implementation, tests, build, device evidence, and saved context.');
  return [...new Set(actions)];
}
async function runSetup(args, dependencies = {}) {
  if (args.includes('--help') || args.includes('-h')) return { help: true };
  const opts = options(args);
  const cwd = fs.realpathSync(dependencies.cwd || process.cwd());
  const input = dependencies.input || process.stdin;
  const output = dependencies.output || process.stdout;
  const interactive = !opts.json && !opts.check && !opts['no-interactive'] && (dependencies.interactive ?? (input.isTTY && output.isTTY));
  if (interactive) output.write('Checking installed coding tools...\n');
  const clients = detectClients({ ...dependencies, cwd });
  let client = opts.client !== 'auto' ? opts.client : null;
  const previous = previousSetup(cwd);
  client ||= previous?.client;
  if (!client) {
    const available = clients.filter(item => item.detected);
    if (available.length === 1) client = available[0].id;
  }
  let selected = opts.connect === undefined ? null : selection(opts.connect);
  let rl;
  const ask = dependencies.ask || (question => { rl ||= readline.createInterface({ input, output }); return rl.question(question); });
  try {
    if (!client && interactive) {
      output.write('\nChoose your coding tool:\n');
      clients.forEach((item, index) => output.write(`  ${index + 1}. ${item.label} (${item.detected ? 'detected' : 'not detected; install separately'})\n`));
      const answer = (await ask('Tool name or number: ')).trim().toLowerCase();
      client = clients[Number(answer) - 1]?.id || (Object.hasOwn(CLIENTS, answer) ? answer : null);
      if (!client) throw new Error('No coding tool selected. Retry with --client claude, codex, cursor, or antigravity.');
    }
    if (!client) return { version: 1, status: 'selection-needed', clients, instructions: { status: 'not-changed' }, nextActions: ['Choose --client claude, codex, cursor, or antigravity. No files were changed.'] };
    if (selected === null && interactive) {
      output.write('\nOptional project connections:\n  mobile-mcp — device testing\n  github — repositories/issues\n  jira — Atlassian work items\n  figma — designs\n');
      const answer = (await ask(`Comma-separated names, or Enter to keep ${previous?.connections.join(',') || 'none'}: `)).trim();
      selected = answer ? selection(answer) : previous?.connections || [];
    }
  } finally { rl?.close(); }
  selected ||= previous?.connections || [];
  const platform = opts.platform && opts.platform !== 'all' ? opts.platform : detectProject(cwd);
  const bundle = opts.platform || (platform === 'unknown' ? 'all' : platform);
  if (!dependencies.entriesForPlatform) throw new Error('Setup requires the bundled CLI registry. Run mobile-ai-agents setup.');
  const packageRoot = dependencies.packageRoot || path.resolve(__dirname, '../..');
  if (interactive) output.write('Checking local build tools and devices...\n');
  const selectedTool = clients.find(item => item.id === client);
  const report = {
    version: 1, owner: 'mobile-ai-agents-setup', packageVersion: JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')).version,
    status: opts.check ? 'checked' : 'prepared', client, clients, selectedConnections: selected,
    authentication: authentication(client, selectedTool.cli === 'available', { ...dependencies, cwd, cliStatus: selectedTool.cli }),
    instructions: { status: 'not-installed', entry: entryPath(client), projectScoped: true },
    project: collectProjectReadiness(platform, { ...dependencies, cwd }),
    verification: 'not-run', note: 'Installation, sign-in status, MCP configuration, local prerequisites, and device visibility are separate checks. No model session, app build, provider authentication, or device interaction was started.',
  };
  let writingStarted = false;
  try {
    const connections = planConnections(client, selected, { cwd });
    const entries = dependencies.entriesForPlatform(bundle);
    const plan = planProjectToolkit({ packageRoot, cwd, entries, client });
    report.instructions.status = fs.existsSync(path.join(cwd, report.instructions.entry)) ? (plan.changes ? 'update-available' : 'installed') : 'not-installed';
    report.connections = { file: connections.file, results: connections.results.map(item => ({ ...item, status: item.status === 'planned' ? (opts.check ? 'not-configured' : 'configured-unverified') : item.status })), note: connections.note, ...(connections.manualConfig ? { manualConfig: connections.manualConfig } : {}) };
    if (!opts.check) {
      report.instructions.status = 'installed';
      report.nextActions = nextActions(report);
      // Both plans are validated before any changes. The report is also installer-owned.
      const install = planProjectToolkit({ packageRoot, cwd, entries, client, extraFiles: new Map([[REPORT, `${JSON.stringify(report, null, 2)}\n`]]) });
      writingStarted = true;
      applyConnections(connections, cwd);
      install.apply();
    } else report.nextActions = nextActions(report);
  } catch (error) {
    report.status = 'blocked';
    report.instructions.status = writingStarted ? 'unverified' : 'not-changed';
    if (writingStarted && report.connections) report.connections.results = report.connections.results.map(item => ({ ...item, status: 'setup-incomplete' }));
    report.problem = /^(Preserved existing file:|Refusing symlink:|Install parent is not a directory:)/.test(error.message) ? error.message : 'Instructions or MCP configuration could not be safely updated. Existing conflicting files were preserved.';
    if (writingStarted) report.problem = 'Setup could not finish writing. Some prepared files may exist; review local setup files before retrying.';
    report.nextActions = ['Review locally edited toolkit files and the project MCP configuration. See docs/setup.md, then retry.'];
  }
  return report;
}
function printHelp(output) {
  output.write(`\nMobile AI Agents setup\n\n  npx mobile-ai-agents setup\n  npx mobile-ai-agents setup --client codex --connect mobile-mcp,figma\n  npx mobile-ai-agents setup --client antigravity --check --json\n\nOptions:\n  --client claude | codex | cursor | antigravity | auto\n  --platform android | ios | flutter | rn | kmp | gaming | cross | all\n  --connect mobile-mcp,github,jira,figma | none\n  --check            Read-only readiness check; no project files written\n  --json             Machine-readable output, without interactive prompts\n  --no-interactive   Require an explicit or unambiguous client\n\nConnections are optional and project-scoped. Sign in and verify actual access\nin your coding tool afterward. Existing app instructions are preserved.\n\n`);
}
function printReport(report, output) {
  output.write(`\nMobile AI Agents — setup ${report.status}\n`);
  if (report.client) {
    output.write(`\nTool: ${CLIENTS[report.client].label}\nInstructions: ${report.instructions.status}\n`);
    const authLabel = { 'signed-in-reported': 'CLI reports signed in; model access unverified', 'sign-in-needed': 'Sign-in needed', unverified: 'Not verified; check in your coding tool' }[report.authentication.status];
    output.write(`Sign-in: ${authLabel}\nProject: ${report.project.platform}\n`);
    const connectionLabels = { 'configured-unverified': 'Configured; authenticate and verify in your tool', 'not-configured': 'Not configured', disabled: 'Existing server is disabled', 'existing-needs-review': 'Existing custom entry preserved; review needed', 'manual-merge-needed': 'Existing settings preserved; merge needed' };
    for (const item of report.connections?.results || []) output.write(`Connection ${item.label}: ${connectionLabels[item.status] || item.status}\n`);
    for (const item of report.project.checks) output.write(`[${item.status}] ${item.summary}\n`);
  } else for (const tool of report.clients) output.write(`${tool.label}: ${tool.detected ? 'detected' : 'not detected'}\n`);
  if (report.status === 'prepared') output.write(`\nSaved checklist: ${REPORT}\n`);
  if (report.connections?.manualConfig) output.write('Existing Codex settings preserved. Ask your agent to read the saved checklist and merge its MCP snippet.\n');
  if (report.problem) output.write(`\n${report.problem}\n`);
  output.write('\nNext:\n');
  report.nextActions.forEach((action, index) => output.write(`  ${index + 1}. ${action}\n`));
  output.write('\nFinish the listed steps in your coding tool to verify model, build, and device access.\n');
}
async function cmdSetup(args, dependencies = {}) {
  const report = await runSetup(args, dependencies);
  const output = dependencies.output || process.stdout;
  if (report.help) printHelp(output);
  else {
    if (args.includes('--json')) output.write(`${JSON.stringify(report, null, 2)}\n`);
    else printReport(report, output);
    if (report.status === 'selection-needed' || report.status === 'blocked') process.exitCode = 1;
  }
  return report;
}
module.exports = { cmdSetup, runSetup, selection };
