const { detectProject, describeProject } = require('../detector');
const logger = require('../utils/logger');

function detectAndAnnounce(projectRoot, expectedTypes = []) {
  logger.info('Detecting project...');
  const project = detectProject(projectRoot);
  if (project.type === 'unknown') {
    throw new Error(`${project.reason} Run the command from a React Native or Expo project root.`);
  }
  if (expectedTypes.length && !expectedTypes.includes(project.type)) {
    throw new Error(`This command does not support ${describeProject(project)} projects.`);
  }
  logger.success(`${describeProject(project)} detected`);
  return project;
}

function resolveMode(options, defaultMode = 'release') {
  if (options.debug && options.release) {
    throw new Error('Choose only one build mode: --debug or --release.');
  }
  if (options.debug) return 'debug';
  if (options.release) return 'release';
  return defaultMode;
}

function verboseFrom(command) {
  return Boolean(command.optsWithGlobals ? command.optsWithGlobals().verbose : command.opts().verbose);
}

module.exports = { detectAndAnnounce, resolveMode, verboseFrom };
