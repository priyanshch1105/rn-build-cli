const path = require('node:path');
const fs = require('node:fs');
const { commandExists } = require('./shell');

function isWindows() {
  return process.platform === 'win32';
}

function gradleCommand() {
  return isWindows() ? 'gradlew.bat' : './gradlew';
}

function pathExists(filePath) {
  try {
    fs.accessSync(filePath);
    return true;
  } catch {
    return false;
  }
}

function findAndroidDir(projectRoot) {
  const candidate = path.join(projectRoot, 'android');
  return pathExists(candidate) ? candidate : null;
}

function pathForDisplay(filePath) {
  return path.relative(process.cwd(), filePath) || filePath;
}

async function firstAvailable(commands) {
  for (const command of commands) {
    if (await commandExists(command)) return command;
  }
  return null;
}

module.exports = { isWindows, gradleCommand, pathExists, findAndroidDir, pathForDisplay, firstAvailable };
