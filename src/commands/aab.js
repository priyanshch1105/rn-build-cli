const { buildReactNative } = require('../builders/react-native');
const { detectAndAnnounce, resolveMode, verboseFrom } = require('./common');

async function runAab(options, command) {
  const project = detectAndAnnounce(process.cwd(), ['react-native-cli']);
  const mode = resolveMode(options, 'release');
  if (mode !== 'release') {
    throw new Error('AAB builds are release-only. Use `rn-build-cli aab --release`.');
  }
  return buildReactNative({ projectRoot: project.root, kind: 'aab', mode, verbose: verboseFrom(command) });
}

module.exports = { runAab };
