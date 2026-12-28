'use strict';
// Trusted subprocess wrapper. It bounds captured output and terminates the check's
// process group on POSIX; a project can still start independently detached services.
const { spawn, spawnSync } = require('node:child_process');
function runBounded(command, args, options) {
  const r = spawnSync(process.execPath, [__filename], {
    cwd: options.cwd, shell: false, encoding: 'utf8', timeout: options.timeout + 5000,
    killSignal: 'SIGKILL', maxBuffer: 32 * 1024 * 1024,
    input: JSON.stringify({ command, args, cwd: options.cwd, timeout: options.timeout, maxBuffer: options.maxBuffer })
  });
  if (r.error || r.status !== 0) return { status: null, error: { code: r.error?.code || 'WRAPPER_FAILED' }, stdout: '', stderr: '' };
  try { return JSON.parse(r.stdout); } catch { return { status: null, error: { code: 'WRAPPER_FAILED' }, stdout: '', stderr: '' }; }
}
if (require.main === module) {
  let data = '';
  process.stdin.setEncoding('utf8'); process.stdin.on('data', chunk => { data += chunk; });
  process.stdin.on('end', () => {
    const p = JSON.parse(data);
    const child = spawn(p.command, p.args, { cwd: p.cwd, shell: false, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', bytes = 0, done = false;
    const timer = setTimeout(() => stop('ETIMEDOUT'), p.timeout);
    function finish(value) {
      if (done) return; done = true; clearTimeout(timer);
      process.stdout.write(JSON.stringify({ ...value, stdout, stderr }), () => process.exit(0));
    }
    function stop(code) {
      try {
        if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { timeout: 1500, stdio: 'ignore', shell: false });
        else process.kill(-child.pid, 'SIGKILL');
      } catch { try { child.kill('SIGKILL'); } catch {} }
      finish({ status: null, signal: 'SIGKILL', error: { code } });
    }
    function collect(key, chunk) {
      if (done) return;
      bytes += chunk.length;
      if (bytes > p.maxBuffer) { stop('ENOBUFS'); return; }
      if (key === 'stdout') stdout += chunk.toString('utf8'); else stderr += chunk.toString('utf8');
    }
    child.stdout.on('data', chunk => collect('stdout', chunk));
    child.stderr.on('data', chunk => collect('stderr', chunk));
    child.on('error', error => finish({ status: null, error: { code: error.code || 'SPAWN_FAILED' } }));
    child.on('close', (status, signal) => finish({ status, signal }));
  });
}
module.exports = { runBounded };
