const { buildExpo } = require('../builders/expo');
const { detectAndAnnounce, verboseFrom } = require('./common');

async function runExpo(kind, options, command) {
  const project = detectAndAnnounce(process.cwd(), ['expo-managed', 'expo-bare']);
  return buildExpo({
    projectRoot: project.root,
    kind,
    profile: options.profile,
    createEasConfig: Boolean(options.createEasConfig),
    verbose: verboseFrom(command)
  });
}

module.exports = { runExpo };
