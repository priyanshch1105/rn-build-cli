const supportsColor = Boolean(
  process.stdout.isTTY && !process.env.NO_COLOR && (process.env.TERM || '') !== 'dumb'
);

const colors = {
  reset: '\u001b[0m',
  red: '\u001b[31m',
  yellow: '\u001b[33m',
  green: '\u001b[32m',
  cyan: '\u001b[36m',
  dim: '\u001b[2m',
  bold: '\u001b[1m'
};

function colorize(color, text) {
  return supportsColor ? `${colors[color]}${text}${colors.reset}` : text;
}

function symbol(mark) {
  return supportsColor ? mark : mark === '✓' ? '[ok]' : mark === '⚠' ? '[warn]' : '[x]';
}

function info(message) {
  process.stdout.write(`${message}\n`);
}

function success(message) {
  info(`${colorize('green', symbol('✓'))} ${message}`);
}

function warning(message) {
  info(`${colorize('yellow', symbol('⚠'))} ${message}`);
}

function error(message) {
  process.stderr.write(`${colorize('red', symbol('✗'))} ${message}\n`);
}

function detail(message) {
  info(colorize('dim', message));
}

function heading(message) {
  info(`\n${colorize('bold', message)}\n`);
}

function verbose(message, enabled) {
  if (enabled) detail(`[verbose] ${message}`);
}

module.exports = { supportsColor, colorize, info, success, warning, error, detail, heading, verbose };
