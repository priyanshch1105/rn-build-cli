const spawn = require('cross-spawn');

function commandExists(command) {
  return new Promise((resolve) => {
    const checker = process.platform === 'win32' ? 'where' : 'which';
    const child = spawn(checker, [command], { stdio: 'ignore', windowsHide: true });
    child.on('error', () => resolve(false));
    child.on('close', (code) => resolve(code === 0));
  });
}

function run(command, args = [], options = {}) {
  const {
    cwd = process.cwd(),
    env = process.env,
    verbose = false,
    label = `${command} ${args.join(' ')}`
  } = options;

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: verbose ? 'inherit' : ['ignore', 'pipe', 'pipe'],
      shell: false,
      windowsHide: false
    });

    let stdout = '';
    let stderr = '';

    if (!verbose) {
      child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
      child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    }

    child.on('error', (error) => {
      error.command = label;
      reject(error);
    });

    child.on('close', (code, signal) => {
      resolve({ code: code ?? 1, signal, stdout, stderr });
    });
  });
}

async function runChecked(command, args = [], options = {}) {
  const result = await run(command, args, options);
  if (result.code !== 0) {
    const error = new Error(formatCommandFailure(command, args, result));
    error.exitCode = result.code;
    error.result = result;
    throw error;
  }
  return result;
}

function formatCommandFailure(command, args, result) {
  const output = [result.stderr, result.stdout].filter(Boolean).join('\n').trim();
  return `Command failed with exit code ${result.code}: ${command} ${args.join(' ')}${output ? `\n\n${output}` : ''}`;
}

module.exports = { commandExists, run, runChecked, formatCommandFailure };
