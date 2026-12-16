'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { probeTimedOut } = require('./probe-result');
const { checkBuildReadiness } = require('../commands/build-readiness');
const { collectAndroidDoctor } = require('../commands/doctor');

const CLIENTS = {
  claude: { label: 'Claude Code', command: 'claude', login: 'claude auth login', auth: ['auth', 'status', '--json'], start: '/mobile-harness' },
  codex: { label: 'Codex', command: 'codex', login: 'codex login', auth: ['login', 'status'], start: 'Use Mobile Harness for this project.' },
  cursor: { label: 'Cursor', command: 'cursor', login: 'Open Cursor and sign in to your account.', apps: ['Cursor.app'], start: 'Use Mobile Harness for this project. Read the mobile-harness project rule.' },
  antigravity: { label: 'Google Antigravity', command: 'agy', login: 'agy login', guiLogin: 'Open Antigravity and sign in to your Google account.', auth: ['login', '--status'], apps: ['Antigravity.app', 'Antigravity App.app', 'Antigravity IDE.app'], start: '/mobile-harness' },
};
function probe(command, args, options = {}) {
  try {
    return (options.spawnSync || spawnSync)(command, args, {
      cwd: options.cwd, env: options.env || process.env, shell: false, encoding: 'utf8',
      timeout: 5000, maxBuffer: 65536, stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch { return { status: null, error: true }; }
}
function available(result) { return !result.error && !result.signal && result.status === 0; }
function detectClients(options = {}) {
  const home = options.homedir || os.homedir();
  return Object.entries(CLIENTS).map(([id, info]) => {
    const report = checkBuildReadiness(id, options);
    const env = options.env || process.env;
    const extensions = (options.hostPlatform || process.platform) === 'win32' ? (env.PATHEXT || '.EXE;.CMD;.BAT').split(';') : [''];
    const located = String(env.PATH || '').split(path.delimiter).filter(Boolean).some(dir => extensions.some(ext => {
      try { return fs.statSync(path.join(dir, info.command + ext.toLowerCase())).isFile(); } catch { return false; }
    }));
    const app = (info.apps || []).some(name => (options.appRoots || ['/Applications', path.join(home, 'Applications')]).some(dir => fs.existsSync(path.join(dir, name))));
    return { id, label: info.label, cli: report.cli.status === 'available' ? 'available' : located ? 'unverified' : 'unavailable', detected: report.cli.status === 'available' || located || app,
      appDetected: app, authentication: 'not-checked' };
  });
}
function authentication(client, cliAvailable, options = {}) {
  const info = CLIENTS[client];
  const retry = `Rerun mobile-ai-agents setup --client ${client} --check before changing sign-in settings.`;
  if (!cliAvailable || !info.auth) return { status: 'unverified', action: options.cliStatus === 'unverified' ? `CLI availability is unverified. ${retry}` : info.guiLogin || info.login };
  const result = probe(info.command, info.auth, options);
  if (probeTimedOut(result) || result.signal) return { status: 'unverified', reason: probeTimedOut(result) ? 'timeout' : 'interrupted', action: `Sign-in check did not finish. ${retry}` };
  let status = 'unverified';
  if (!result.error && !result.signal) {
    if (client === 'claude') {
      try {
        const value = JSON.parse(result.stdout);
        if (typeof value.loggedIn === 'boolean') status = value.loggedIn ? 'signed-in-reported' : 'sign-in-needed';
      } catch { /* Unsupported/older clients remain unverified; never print raw auth output. */ }
    } else if (result.status === 0) status = 'signed-in-reported';
    else if (client === 'antigravity' && result.status === 1) status = 'sign-in-needed';
    else if (client === 'codex' && /not logged in|not signed in/i.test(`${result.stdout || ''}\n${result.stderr || ''}`)) status = 'sign-in-needed';
  }
  return { status, action: status === 'signed-in-reported' ? 'The CLI reports sign-in. Model access and project permissions still need a real session.' : info.login };
}
function detectProject(cwd) {
  const exists = name => fs.existsSync(path.join(cwd, name));
  if (exists('pubspec.yaml')) return 'flutter';
  if (exists('package.json')) {
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
      if (pkg.dependencies?.['react-native'] || pkg.devDependencies?.['react-native'] || pkg.dependencies?.expo) return 'rn';
    } catch { /* The project is unknown, not automatically React Native. */ }
  }
  for (const file of ['build.gradle.kts', 'build.gradle', 'app/build.gradle.kts', 'gradle/libs.versions.toml']) {
    try {
      const full = path.join(cwd, file);
      if (fs.statSync(full).size < 262144 && /kotlin[.(\s"']+(?:multiplatform)|kotlin\.multiplatform|org\.jetbrains\.kotlin\.multiplatform/.test(fs.readFileSync(full, 'utf8'))) return 'kmp';
    } catch { /* Not a readable build file. */ }
  }
  if (exists('build.gradle') || exists('build.gradle.kts') || exists('android') || exists('AndroidManifest.xml')) return 'android';
  if (fs.readdirSync(cwd).some(name => /\.xc(?:odeproj|workspace)$/.test(name))) return 'ios';
  return 'unknown';
}
function collectProjectReadiness(platform, options = {}) {
  const cwd = options.cwd || process.cwd();
  const env = options.env || process.env;
  const host = options.hostPlatform || process.platform;
  const checks = [];
  const addProbe = (id, command, args, summary, action) => {
    const result = probe(command, args, options);
    checks.push(probeTimedOut(result)
      ? { id, status: 'WARN', reason: 'timeout', summary: `${id} check timed out; availability is unverified.`, action: 'Rerun setup --check when the machine is responsive before changing the tool installation.' }
      : { id, status: available(result) ? 'PASS' : 'WARN', summary: available(result) ? summary : `${summary} was not confirmed.`, action: available(result) ? 'Version/availability only; project compatibility and builds remain unverified.' : action });
    return result;
  };
  if (['android', 'kmp'].includes(platform)) {
    const javaName = host === 'win32' ? 'java.exe' : 'java';
    const java = env.JAVA_HOME && fs.existsSync(path.join(env.JAVA_HOME, 'bin', javaName)) ? path.join(env.JAVA_HOME, 'bin', javaName) : 'java';
    addProbe('java', java, ['-version'], 'Java is available', 'Install the JDK required by this project and set JAVA_HOME.');
    checks.push({ id: 'gradle-wrapper', status: ['gradlew', 'gradlew.bat'].some(file => fs.existsSync(path.join(cwd, file))) ? 'PASS' : 'WARN', summary: 'Gradle wrapper presence', action: 'Use the project build instructions. Setup does not execute the wrapper or validate its Gradle/JDK compatibility.' });
  }
  if (platform === 'flutter') addProbe('flutter', 'flutter', ['--version'], 'Flutter CLI is available', 'Install Flutter and follow the project Flutter doctor instructions.');
  if (platform === 'rn') {
    addProbe('node', process.execPath, ['--version'], 'Node.js is available', 'Install the Node.js version required by this project.');
    checks.push({ id: 'node-dependencies', status: fs.existsSync(path.join(cwd, 'node_modules')) ? 'PASS' : 'WARN', summary: 'Project dependency directory presence', action: 'Follow the project lockfile/package-manager instructions. Setup does not install dependencies or verify their contents.' });
  }
  const android = ['android', 'kmp'].includes(platform) || (['flutter', 'rn'].includes(platform) && fs.existsSync(path.join(cwd, 'android')));
  if (android) {
    const runner = (command, args) => {
      const r = probe(command, args, options);
      return { status: r.status, stdout: r.stdout || '', stderr: '', timedOut: probeTimedOut(r), error: r.error ? 'Command unavailable or timed out.' : '' };
    };
    try {
      const doctor = collectAndroidDoctor({ cwd, env, homedir: options.homedir, hostPlatform: host, runner });
      checks.push(...doctor.checks.filter(item => ['android-sdk', 'adb', 'android-devices', 'android-emulator'].includes(item.id))
        .map(({ id, status, summary, action, reason }) => ({ id, status, summary, ...(action ? { action } : {}), ...(reason ? { reason } : {}) })));
    } catch {
      checks.push({ id: 'android', status: 'WARN', summary: 'Android checks could not finish.', action: 'Run mobile-ai-agents doctor --platform android and review the local configuration.' });
    }
  }
  const ios = platform === 'ios' || platform === 'kmp' || (['flutter', 'rn'].includes(platform) && fs.existsSync(path.join(cwd, 'ios')));
  if (ios) {
    if (host !== 'darwin') checks.push({ id: 'xcode', status: 'WARN', summary: 'iOS build checks require a Mac.', action: 'Verify the iOS target on a Mac with Xcode.' });
    else {
      addProbe('xcode', 'xcodebuild', ['-version'], 'Xcode is available', 'Install/open Xcode and complete its first-launch setup.');
      const devices = probe('xcrun', ['simctl', 'list', 'devices', 'booted', '--json'], options);
      let booted = 0;
      try { const data = JSON.parse(devices.stdout); booted = Object.values(data.devices || {}).flat().filter(d => d.state === 'Booted' && d.isAvailable !== false).length; } catch { /* Not verified. */ }
      checks.push(probeTimedOut(devices)
        ? { id: 'ios-simulators', status: 'WARN', reason: 'timeout', summary: 'iOS simulator check timed out; device visibility is unverified.', action: 'Rerun setup --check before starting or replacing simulators; the previous listing did not finish.' }
        : { id: 'ios-simulators', status: available(devices) && booted ? 'PASS' : 'WARN', summary: available(devices) && booted ? `${booted} booted iOS simulator(s) reported.` : 'No booted iOS simulator was confirmed.', action: 'Select/start the intended simulator, then verify it with your connected device tools. Physical iPhones are not checked here.' });
    }
  }
  if (['unknown', 'cross', 'gaming'].includes(platform)) checks.push({ id: 'project', status: 'WARN', summary: 'Platform build checks are not available for this project selection.', action: 'Open your app folder or pass --platform android, ios, flutter, rn, or kmp. Follow project-specific build instructions for gaming.' });
  return { platform, checks, build: 'not-run', mobileMcpAccess: 'unverified', note: 'Local prerequisites and device visibility only. No app build, model request, device interaction, or connected-service access test was performed.' };
}
module.exports = { CLIENTS, detectClients, authentication, detectProject, collectProjectReadiness };
