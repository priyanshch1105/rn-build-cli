const { commandExists, runChecked } = require('../utils/shell');
const { loadEasConfig, chooseEasProfile, writeDefaultEasConfig } = require('../config');
const logger = require('../utils/logger');

async function easInvocation() {
  if (await commandExists('eas')) return { command: 'eas', prefix: [] };
  return { command: process.platform === 'win32' ? 'npx.cmd' : 'npx', prefix: ['--yes', 'eas-cli@latest'] };
}

function ensureEasConfig(projectRoot, createEasConfig) {
  const eas = loadEasConfig(projectRoot);
  if (eas.exists) return eas;
  if (createEasConfig) {
    const created = writeDefaultEasConfig(projectRoot);
    logger.success(`Created ${created.filePath}`);
    return loadEasConfig(projectRoot);
  }
  throw new Error(
    'No eas.json was found. Re-run with `--create-eas-config` to generate a sensible default, then review it before building.'
  );
}

async function buildExpo({ projectRoot, kind, profile, createEasConfig = false, verbose = false }) {
  if (!['apk', 'aab'].includes(kind)) throw new Error(`Unsupported Expo artifact type: ${kind}`);
  const eas = ensureEasConfig(projectRoot, createEasConfig);
  const config = eas.config || {};
  const profiles = config.build ? Object.keys(config.build) : [];
  const preferred = profile || (kind === 'apk' && profiles.includes('preview') ? 'preview' : chooseEasProfile(config));
  if (profiles.length && !profiles.includes(preferred)) {
    throw new Error(`EAS profile "${preferred}" was not found. Available profiles: ${profiles.join(', ')}.`);
  }

  logger.info(`Using EAS ${preferred} profile for ${kind.toUpperCase()} build.`);
  logger.info('Expo builds require an Expo account, EAS CLI, EAS project configuration, and Android credentials when EAS requests them.');
  const invocation = await easInvocation();
  const args = [...invocation.prefix, 'build', '--platform', 'android', '--profile', preferred, '--non-interactive'];
  if (verbose) logger.detail(`Running: ${invocation.command} ${args.join(' ')}`);

  try {
    await runChecked(invocation.command, args, { cwd: projectRoot, verbose, label: 'EAS Android build' });
  } catch (error) {
    error.message += '\n\nEAS commonly requires `eas login`, an initialized EAS project, and valid Android credentials. Run without `--non-interactive` in your project if an interactive setup step is needed.';
    throw error;
  }
  logger.success(`EAS ${kind.toUpperCase()} build submitted successfully.`);
  logger.info('EAS will print the artifact URL and build status above.');
}

module.exports = { buildExpo, ensureEasConfig, easInvocation };
