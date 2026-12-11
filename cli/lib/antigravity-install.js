'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TOOLKIT = '.mobile-ai-agents/toolkit';
const MANIFEST = '.mobile-ai-agents/antigravity-install.json';
const hash = value => crypto.createHash('sha256').update(value).digest('hex');

function checkDestination(cwd, relative) {
  const destination = path.resolve(cwd, relative);
  if (!destination.startsWith(`${cwd}${path.sep}`)) throw new Error(`Invalid install path: ${relative}`);
  // Refuse linked files and ancestors, including dangling symlinks.
  let current = destination;
  while (current !== cwd) {
    try {
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) throw new Error(`Refusing symlink: ${current}`);
      if (current !== destination && !stat.isDirectory()) throw new Error(`Install parent is not a directory: ${current}`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    current = path.dirname(current);
  }
  return destination;
}

function description(name, files, packageRoot) {
  const special = {
    'mobile-harness': 'Plan and deliver a mobile app or feature from a brief, design, website, or existing code, with review, verification, and saved context.',
    'mobile-mcp-qa': 'Verify an implemented mobile flow on a device, emulator, or simulator using Mobile MCP and report captured evidence.',
  };
  if (special[name]) return special[name];
  const content = fs.readFileSync(path.join(packageRoot, files[0]), 'utf8');
  const heading = content.match(/^#\s+(.+)$/m)?.[1] || name.replace(/-/g, ' ');
  return `Use ${heading.replace(/[*`]/g, '').slice(0, 220)} for the corresponding mobile engineering task. Read the bundled guide for inputs and outputs.`;
}

function skillEntry(name, files, packageRoot) {
  if (!/^[a-z0-9-]{1,63}$/.test(name)) throw new Error(`Invalid skill name: ${name}`);
  const references = files.map(file => `- [${file}](../../../${TOOLKIT}/${file})`).join('\n');
  const workflow = name === 'mobile-harness'
    ? `\nFor the full delivery flow, also read [Mobile Harness workflow](../../../${TOOLKIT}/workflows/mobile-harness.md).\n`
    : '';
  return `---\nname: ${name}\ndescription: ${JSON.stringify(description(name, files, packageRoot))}\n---\n\nRead the following bundled guide${files.length > 1 ? 's' : ''} when this skill applies:\n\n${references}\n${workflow}\nResolve toolkit-relative paths in those guides from \`${TOOLKIT}/\` in the app workspace. Read only the supporting resources needed for the user's task. Keep app changes in the app project.\n\nUse the project's existing platform and architecture unless the user requests a change. Inspect available tools and account access before relying on them. Configuration alone does not prove a service or device is connected. Report verification evidence and anything unverified.\n`;
}

function installAntigravity({ packageRoot, cwd, entries }) {
  cwd = fs.realpathSync(cwd);
  const files = new Map();
  function collect(relative) {
    const source = path.join(packageRoot, relative);
    const stat = fs.lstatSync(source);
    if (stat.isSymbolicLink()) throw new Error(`Unexpected packaged symlink: ${relative}`);
    if (stat.isDirectory()) {
      for (const item of fs.readdirSync(source).sort()) collect(`${relative}/${item}`);
    } else if (stat.isFile()) files.set(`${TOOLKIT}/${relative}`, fs.readFileSync(source));
  }
  for (const folder of ['agents', 'skills', 'workflows', 'docs', 'templates', 'cli', 'tools/figma-spec']) collect(folder);
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'mobile-karpathy.md', 'package.json', 'install.sh', 'README.md', 'LICENSE']) {
    if (fs.existsSync(path.join(packageRoot, file))) collect(file);
  }
  for (const [name, sources] of entries) {
    for (const source of sources) {
      if (!files.has(`${TOOLKIT}/${source}`)) throw new Error(`Missing bundled guide: ${source}`);
    }
    files.set(`.agents/skills/${name}/SKILL.md`, Buffer.from(skillEntry(name, sources, packageRoot)));
  }

  const manifestFile = checkDestination(cwd, MANIFEST);
  let previous = { version: 1, files: {} };
  if (fs.existsSync(manifestFile)) {
    previous = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    if (previous.version !== 1 || !previous.files || typeof previous.files !== 'object' || Array.isArray(previous.files)) {
      throw new Error(`Invalid ownership manifest: ${MANIFEST}`);
    }
  }
  const nextHashes = { ...previous.files };
  // Preflight the entire plan before touching any files.
  for (const [relative, content] of files) {
    const destination = checkDestination(cwd, relative);
    const expected = hash(content);
    if (fs.existsSync(destination)) {
      if (!fs.statSync(destination).isFile()) throw new Error(`Install path is not a file: ${relative}`);
      const actual = hash(fs.readFileSync(destination));
      if (actual !== expected && actual !== previous.files[relative]) {
        throw new Error(`Preserved existing file: ${relative}. Move it aside or review your changes before retrying.`);
      }
    }
    nextHashes[relative] = expected;
  }
  let changed = 0;
  for (const [relative, content] of files) {
    const destination = path.join(cwd, relative);
    if (fs.existsSync(destination) && hash(fs.readFileSync(destination)) === hash(content)) continue;
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
    changed++;
  }
  const manifest = `${JSON.stringify({ version: 1, packageVersion: JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')).version, files: nextHashes }, null, 2)}\n`;
  if (!fs.existsSync(manifestFile) || fs.readFileSync(manifestFile, 'utf8') !== manifest) fs.writeFileSync(manifestFile, manifest);
  return { skills: entries.size, changed };
}

module.exports = { installAntigravity };
