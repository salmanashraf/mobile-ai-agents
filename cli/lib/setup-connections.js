'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { resolveClientConfig, SERVER_COMMAND, SERVER_ARGS } = require('../commands/mcp');
const { checkDestination, hash } = require('./antigravity-install');

const SERVICES = {
  'mobile-mcp': { label: 'Mobile MCP', command: SERVER_COMMAND, args: SERVER_ARGS, docs: 'https://github.com/mobile-next/mobile-mcp', action: 'Restart your coding tool, approve the server, and ask it to list devices.' },
  github: { label: 'GitHub', url: 'https://api.githubcopilot.com/mcp/', docs: 'https://github.com/github/github-mcp-server#remote-github-mcp-server', action: 'Authenticate in your coding tool. GitHub OAuth support varies by client; follow the provider guide if it requires a token.' },
  jira: { label: 'Jira / Atlassian', url: 'https://mcp.atlassian.com/v2/mcp', docs: 'https://support.atlassian.com/atlassian-ai-gateway/docs/get-started-with-the-atlassian-remote-mcp-server/', action: 'Authenticate in your coding tool and select the intended Atlassian site.' },
  figma: { label: 'Figma', url: 'https://mcp.figma.com/mcp', docs: 'https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/', action: 'Authenticate in your coding tool, then request a read-only check of your design file. Client support and account access remain unverified.' },
};
const STATE = '.mobile-ai-agents/setup-connections.json';
function readObject(file) {
  try {
    if (fs.statSync(file).size > 2 * 1024 * 1024) throw new Error();
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error();
    return value;
  } catch { throw new Error('MCP configuration or setup metadata is not a valid JSON object. Review the existing file; its contents were not changed.'); }
}
function definition(client, service) {
  if (service.command) return { command: service.command, args: service.args };
  return client === 'claude' ? { type: 'http', url: service.url }
    : client === 'antigravity' ? { serverUrl: service.url } : { url: service.url };
}
function toml(services) {
  return services.map(id => {
    const service = SERVICES[id];
    return [`[mcp_servers.${id}]`, ...(service.command
      ? [`command = ${JSON.stringify(service.command)}`, `args = ${JSON.stringify(service.args)}`]
      : [`url = ${JSON.stringify(service.url)}`])].join('\n');
  }).join('\n\n') + '\n';
}

// Plan before any instruction/configuration writes. No authentication or server requests run here.
function planConnections(client, selected, { cwd }) {
  cwd = fs.realpathSync(cwd);
  const relative = client === 'codex' ? '.codex/config.toml' : path.relative(cwd, resolveClientConfig(client, { cwd }));
  const requested = [...new Set(selected)];
  if (requested.some(id => !Object.hasOwn(SERVICES, id))) throw new Error('Unknown connection selection.');
  const writes = [];
  const queue = item => writes.push({ ...item, expected: fs.existsSync(item.file) ? hash(fs.readFileSync(item.file)) : null });
  let results = requested.map(id => ({ id, label: SERVICES[id].label, status: 'not-configured', action: SERVICES[id].action, docs: SERVICES[id].docs }));
  if (!requested.length) return { file: relative, results, writes, note: 'No services selected. Accounts and device access were not checked.' };
  const file = checkDestination(cwd, relative);
  const exists = fs.existsSync(file);
  if (exists && !fs.statSync(file).isFile()) throw new Error('MCP configuration path is not a file.');

  if (client === 'codex') {
    const stateFile = checkDestination(cwd, STATE);
    let state = null;
    if (fs.existsSync(stateFile)) {
      state = readObject(stateFile);
      if (state.version !== 1 || state.owner !== 'mobile-ai-agents-setup' || !Array.isArray(state.services) || state.services.some(id => !Object.hasOwn(SERVICES, id))) throw new Error('Invalid setup connection ownership metadata.');
    }
    const current = exists ? fs.readFileSync(file, 'utf8') : '';
    if (exists && current.trim() && (!state || state.configHash !== hash(current))) {
      return { file: relative, results: results.map(item => ({ ...item, status: 'manual-merge-needed', action: 'Existing Codex project configuration preserved. Ask your coding tool to merge the supplied MCP snippet, then authenticate.' })), writes,
        manualConfig: toml(requested), note: 'Existing or edited TOML is preserved byte-for-byte. Setup does not parse or replace user-owned Codex settings.' };
    }
    const combined = [...new Set([...(state?.services || []), ...requested])].sort();
    const content = toml(combined);
    if (content !== current) queue({ file, content });
    const metadata = `${JSON.stringify({ version: 1, owner: 'mobile-ai-agents-setup', services: combined, configHash: hash(content) }, null, 2)}\n`;
    if (!fs.existsSync(stateFile) || fs.readFileSync(stateFile, 'utf8') !== metadata) queue({ file: stateFile, content: metadata });
    results = results.map(item => ({ ...item, status: exists && state?.services.includes(item.id) ? 'configured-unverified' : 'planned' }));
  } else {
    const config = exists ? readObject(file) : {};
    if (config.mcpServers !== undefined && (!config.mcpServers || Array.isArray(config.mcpServers) || typeof config.mcpServers !== 'object')) throw new Error('MCP server definitions must be an object. Existing configuration preserved.');
    const servers = { ...(config.mcpServers || {}) };
    results = results.map(item => {
      const service = SERVICES[item.id];
      const current = servers[item.id];
      if (current !== undefined) {
        const matches = current && typeof current === 'object' && (service.command
          ? current.command === service.command && JSON.stringify(current.args) === JSON.stringify(service.args)
          : (current.url || current.serverUrl) === service.url);
        return { ...item, status: current?.disabled === true || current?.enabled === false ? 'disabled' : matches ? 'configured-unverified' : 'existing-needs-review',
          ...((current?.disabled === true || current?.enabled === false) ? { action: 'This existing server is disabled. Review and enable it in your coding tool when needed.' } : matches ? {} : { action: 'Existing server entry preserved. Review it in your coding tool; setup does not replace custom server definitions.' }) };
      }
      servers[item.id] = definition(client, service);
      return { ...item, status: 'planned' };
    });
    const content = `${JSON.stringify({ ...config, mcpServers: servers }, null, 2)}\n`;
    // Avoid reformatting files when all requested entries already exist.
    if (requested.some(id => config.mcpServers?.[id] === undefined)) queue({ file, content });
  }
  return { file: relative, results, writes, note: 'Project configuration only. Restart/trust the project in your coding tool; authenticate and verify actual tool access separately.' };
}

function applyConnections(plan, cwd) {
  // Recheck symlinks before writing. Plans only contain paths within the app project.
  for (const item of plan.writes) {
    checkDestination(fs.realpathSync(cwd), path.relative(fs.realpathSync(cwd), item.file));
    const current = fs.existsSync(item.file) ? hash(fs.readFileSync(item.file)) : null;
    if (current !== item.expected) throw new Error('MCP configuration changed during setup. Review it and retry.');
  }
  for (const { file, content } of plan.writes) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temporary = `${file}.${randomUUID()}.tmp`;
    let fd = fs.openSync(temporary, 'wx', fs.existsSync(file) ? fs.statSync(file).mode & 0o777 : 0o600);
    try {
      fs.writeFileSync(fd, content);
      fs.closeSync(fd); fd = null;
      fs.renameSync(temporary, file);
    } finally {
      if (fd !== null) fs.closeSync(fd);
      if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
  }
}
module.exports = { SERVICES, planConnections, applyConnections };
