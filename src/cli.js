const { Command } = require('commander');
const { runApk } = require('./commands/apk');
const { runAab } = require('./commands/aab');
const { runExpo } = require('./commands/expo');
const { runClean } = require('./commands/clean');
const { runDoctor } = require('./commands/doctor');
const logger = require('./utils/logger');

function createProgram() {
  const program = new Command();
  program
    .name('rn-build-cli')
    .description('Build React Native and Expo Android artifacts without memorizing Gradle or EAS commands.')
    .version('1.0.0')
    .option('-v, --verbose', 'show detailed command output')
    .addHelpText('after', `\nExamples:\n  $ rn-build-cli apk --release\n  $ rn-build-cli aab --release\n  $ rn-build-cli expo apk\n  $ rn-build-cli doctor\n  $ rn-build-cli clean\n`);

  program
    .command('apk')
    .description('Build an Android APK for a React Native CLI project')
    .option('--debug', 'build a debug APK')
    .option('--release', 'build a release APK (default)')
    .action(runApk);

  program
    .command('aab')
    .description('Build a release Android App Bundle for a React Native CLI project')
    .option('--release', 'build a release AAB (default)')
    .option('--debug', 'reject debug AAB builds explicitly')
    .action(runAab);

  program
    .command('expo')
    .description('Build an Expo Android artifact using EAS')
    .argument('<artifact>', 'artifact type: apk or aab')
    .option('-p, --profile <name>', 'EAS build profile to use')
    .option('--create-eas-config', 'create a default eas.json when it is missing')
    .action(async (artifact, options, command) => {
      if (!['apk', 'aab'].includes(artifact)) {
        throw new Error(`Unknown Expo artifact "${artifact}". Choose apk or aab.`);
      }
      return runExpo(artifact, options, command);
    });

  program
    .command('doctor')
    .description('check the local React Native, Android, and Expo build environment')
    .action(runDoctor);

  program
    .command('clean')
    .description('safely run Gradle clean on a native Android project')
    .option('-y, --yes', 'skip the confirmation prompt')
    .action(runClean);

  return program;
}

async function main(argv = process.argv) {
  const program = createProgram();
  try {
    await program.parseAsync(argv);
  } catch (error) {
    logger.error(error.message || String(error));
    process.exitCode = Number.isInteger(error.exitCode) ? error.exitCode : 1;
  }
}

module.exports = { createProgram, main };
