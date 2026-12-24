'use strict';

const schema = {
  type: 'object', additionalProperties: false, required: ['findings'],
  properties: { findings: { type: 'array', maxItems: 20, items: {
    type: 'object', additionalProperties: false,
    required: ['file', 'line', 'severity', 'evidence', 'problem', 'fix'],
    properties: {
      file: { type: 'string' }, line: { type: 'integer' },
      severity: { type: 'string', enum: ['CRITICAL', 'WARNING', 'INFO'] },
      evidence: { type: 'string' }, problem: { type: 'string' }, fix: { type: 'string' }
    }
  } } }
};

function addedLines(patch) {
  const lines = new Map();
  let current = null;
  for (const line of patch.split('\n')) {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) { current = Number(hunk[1]); continue; }
    if (current === null) continue;
    if (line.startsWith('+')) lines.set(current++, line.slice(1));
    else if (line.startsWith(' ')) current++;
  }
  return lines;
}

function validate(result, files) {
  if (!result || Object.keys(result).join() !== 'findings' ||
      !Array.isArray(result.findings) || result.findings.length > 20) throw new Error('Invalid findings contract');
  const evidence = new Map(files.map(f => [f.filename, addedLines(f.patch)]));
  const seen = new Set();
  for (const f of result.findings) {
    if (!f || Object.keys(f).sort().join() !== 'evidence,file,fix,line,problem,severity' ||
        !Number.isInteger(f.line) || !['CRITICAL', 'WARNING', 'INFO'].includes(f.severity) ||
        !['file', 'evidence', 'problem', 'fix'].every(k => typeof f[k] === 'string' && f[k].trim() && f[k].length <= 1800) ||
        evidence.get(f.file)?.get(f.line)?.trim() !== f.evidence.trim()) throw new Error('Invalid finding evidence');
    const key = `${f.file}:${f.line}:${f.problem}`;
    if (seen.has(key)) throw new Error('Duplicate finding');
    seen.add(key);
  }
  return result.findings;
}

// Render model and PR text as literal code, never executable markup or mentions.
function literal(text) {
  return '<code>' + String(text).replace(/[&<>`@\r\n]/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '`': '&#96;', '@': '&#64;', '\r': ' ', '\n': ' '
  })[c]) + '</code>';
}

module.exports = { schema, addedLines, validate, literal };
