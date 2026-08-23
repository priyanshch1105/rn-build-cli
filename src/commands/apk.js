const { buildReactNative } = require('../builders/react-native');
const { detectAndAnnounce, resolveMode, verboseFrom } = require('./common');

async function runApk(options, command) {
  const project = detectAndAnnounce(process.cwd(), ['react-native-cli', 'expo-bare']);
  const mode = resolveMode(options, 'release');
  if (project.type === 'expo-bare') {
    throw new Error('This project includes an android/ directory and is Expo Prebuild/Bare. Use `rn-build-cli expo apk` for an EAS build, or use the native Gradle workflow intentionally.');
  }
  return buildReactNative({ projectRoot: project.root, kind: 'apk', mode, verbose: verboseFrom(command) });
}

module.exports = { runApk };
