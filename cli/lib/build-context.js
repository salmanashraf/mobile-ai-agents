'use strict';
const fs = require('fs');
const path = require('path');
const CANDIDATES = ['PRD.md', 'DESIGN.md', 'TASKS.md', 'ROADMAP.md', 'MOBILE_MEMORY.md',
  'docs/PRD.md', 'docs/DESIGN.md', 'docs/DESIGN-BRIEF.md', 'docs/TASKS.md',
  'docs/ROADMAP.md', 'docs/MOBILE_MEMORY.md', 'docs/BACKLOG.md', 'docs/LOOP.md'];
const TASKS = new Set(['TASKS.md', 'MOBILE_MEMORY.md', 'docs/TASKS.md', 'docs/MOBILE_MEMORY.md', 'docs/BACKLOG.md']);

function inspectBuildContext(cwd, custom) {
  const root = fs.realpathSync(cwd);
  function localFile(name) {
    try {
      const resolved = fs.realpathSync(path.resolve(root, name));
      const relative = path.relative(root, resolved);
      if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null;
      const stat = fs.statSync(resolved);
      return stat.isFile() && stat.size > 0 ? path.relative(root, path.resolve(root, name)).split(path.sep).join('/') : null;
    } catch { return null; }
  }
  let selected = null;
  if (custom !== undefined) {
    if (typeof custom !== 'string' || !custom.trim() || /[\r\n\0]/.test(custom)) throw new Error('--context needs a file path within this project.');
    selected = localFile(custom);
    if (!selected) throw new Error('--context must identify a non-empty file within this project; missing, empty, directory, or external paths cannot be used.');
  }
  const files = [...new Set([...CANDIDATES.filter(localFile), ...(selected ? [selected] : [])])];
  return { files, selectedContext: selected, canResume: Boolean(selected || files.some(name => TASKS.has(name))),
    verification: 'not-performed', note: 'Filenames only; task completion, approvals, builds, and device results are not verified.' };
}
module.exports = { inspectBuildContext };
