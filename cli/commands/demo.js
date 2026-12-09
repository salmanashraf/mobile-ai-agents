'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { parseOptions } = require('../lib/options');

function createAndroidDemo({ cwd = process.cwd(), output = 'mobile-ai-demo' } = {}) {
  if (typeof output !== 'string' || !output.trim()) throw new Error('--output requires a directory.');
  const destination = path.resolve(cwd, output);
  const source = path.join(__dirname, '../fixtures/android-device-loop');
  // mkdir without recursive refuses existing files, directories and symlinks.
  fs.mkdirSync(destination);
  try {
    // npm excludes .gitignore files from tarballs; generate it in the new copy.
    fs.writeFileSync(path.join(destination, '.gitignore'), 'build/\n.mobile-ai-agents/\n', { flag: 'wx' });
    for (const file of ['AndroidManifest.xml', 'MainActivity.java', 'README.md', 'build.sh', 'fix.patch']) {
      fs.copyFileSync(path.join(source, file), path.join(destination, file), fs.constants.COPYFILE_EXCL);
    }
  } catch (error) {
    // Keep partial output inspectable; never delete user paths on failure.
    throw new Error('Demo copy failed; inspect ' + destination + ': ' + error.message);
  }
  return destination;
}

async function cmdDemo(args) {
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: mobile-ai-agents demo android [--output NEW_DIRECTORY]\nCopies an intentionally buggy, offline Android fixture. Does not build, install, or test it.');
    return;
  }
  const opts = parseOptions(args);
  if (opts._.length !== 1 || opts._[0] !== 'android' || Object.keys(opts).some(key => !['_', 'output'].includes(key))) {
    throw new Error('Use demo android [--output NEW_DIRECTORY].');
  }
  const destination = createAndroidDemo({ output: opts.output });
  console.log('Created Android demo: ' + path.relative(process.cwd(), destination));
  console.log('Next: open its README.md, build the fixture, and ask /mobile-harness to reproduce and fix the blank-name bug.');
  console.log('No app was built, installed, or tested by this command.');
  return destination;
}
module.exports = { cmdDemo, createAndroidDemo };
