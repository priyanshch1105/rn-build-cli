const readline = require('node:readline');
const { cleanReactNative } = require('../builders/react-native');
const { detectAndAnnounce, verboseFrom } = require('./common');

function askConfirmation(question) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return Promise.resolve(false);
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(`${question} [y/N] `, (answer) => {
      rl.close();
      resolve(/^y(es)?$/i.test(answer.trim()));
    });
  });
}

async function runClean(options, command) {
  const project = detectAndAnnounce(process.cwd(), ['react-native-cli', 'expo-bare']);
  if (!options.yes) {
    const confirmed = await askConfirmation('Run Gradle clean? This removes generated build artifacts only.');
    if (!confirmed) throw new Error('Clean cancelled. Re-run with `--yes` in automation or confirm interactively.');
  }
  return cleanReactNative({ projectRoot: project.root, verbose: verboseFrom(command) });
}

module.exports = { runClean, askConfirmation };
