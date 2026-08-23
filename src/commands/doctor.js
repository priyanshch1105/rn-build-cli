const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { commandExists, run } = require('../utils/shell');
const { detectProject, describeProject } = require('../detector');
const { findAndroidDir, gradleCommand, isWindows, pathExists } = require('../utils/platform');
const logger = require('../utils/logger');

async function versionOf(command, args = ['--version'], options = {}) {
  try {
    const result = await run(command, args, { verbose: false, ...options });
    const text = `${result.stdout}\n${result.stderr}`.trim().split('\n')[0];
    return result.code === 0 ? text : null;
  } catch {
    return null;
  }
}

function addResult(results, name, ok, detail, fix, level = ok ? 'ok' : 'warn') {
  results.push({ name, ok, detail, fix, level });
}

function findAndroidSdk() {
  const candidates = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT];
  if (isWindows()) {
    candidates.push(process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'));
  } else {
    candidates.push(path.join(os.homedir(), 'Library', 'Android', 'sdk'));
    candidates.push(path.join(os.homedir(), 'Android', 'Sdk'));
  }
  return candidates.find((candidate) => candidate && pathExists(candidate)) || null;
}

async function runDoctor() {
  logger.heading('rn-build-cli doctor');
  const results = [];
  const project = detectProject(process.cwd());
  const isKnownProject = ['react-native-cli', 'expo-managed', 'expo-bare'].includes(project.type);
  const isExpoProject = ['expo-managed', 'expo-bare'].includes(project.type);
  const needsLocalGradle = project.type === 'react-native-cli';
  const needsNativeEnvironment = project.type === 'react-native-cli' || project.type === 'expo-bare';

  const nodeVersion = await versionOf(process.execPath, ['--version']);
  addResult(results, 'Node.js', Boolean(nodeVersion), nodeVersion || 'Not available', 'Install Node.js 18 or newer from https://nodejs.org/');

  for (const manager of ['npm', 'yarn', 'pnpm']) {
    const version = await versionOf(manager);
    if (version) addResult(results, manager, true, version, '');
  }
  if (!results.some((item) => ['npm', 'yarn', 'pnpm'].includes(item.name) && item.ok)) {
    addResult(results, 'npm/yarn/pnpm', false, 'No supported package manager found', 'Install npm with Node.js, or install yarn or pnpm.');
  }

  const javaVersion = await versionOf('java', ['-version']);
  addResult(results, 'Java/JDK', Boolean(javaVersion), javaVersion || 'Not available', 'Install JDK 17 and ensure java is on PATH.', needsNativeEnvironment ? 'warn' : 'info');

  const sdk = findAndroidSdk();
  addResult(results, 'Android SDK', Boolean(sdk), sdk || 'Not found', 'Install Android Studio or the command-line SDK, then set ANDROID_HOME or ANDROID_SDK_ROOT.', needsNativeEnvironment ? 'warn' : 'info');
  const sdkEnvConfigured = Boolean(process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT);
  const sdkEnvLevel = !needsNativeEnvironment ? 'info' : (sdkEnvConfigured || sdk ? 'info' : 'warn');
  addResult(results, 'ANDROID_HOME', Boolean(process.env.ANDROID_HOME), process.env.ANDROID_HOME || (process.env.ANDROID_SDK_ROOT ? 'Not set; ANDROID_SDK_ROOT is set' : 'Not set'), process.env.ANDROID_SDK_ROOT ? 'Optional because ANDROID_SDK_ROOT is set.' : 'Set ANDROID_HOME to your Android SDK directory.', sdkEnvLevel);
  addResult(results, 'ANDROID_SDK_ROOT', Boolean(process.env.ANDROID_SDK_ROOT), process.env.ANDROID_SDK_ROOT || (process.env.ANDROID_HOME ? 'Not set; ANDROID_HOME is set' : 'Not set'), process.env.ANDROID_HOME ? 'Optional because ANDROID_HOME is set.' : 'Set ANDROID_SDK_ROOT to your Android SDK directory.', sdkEnvLevel);

  const adbVersion = await versionOf('adb', ['version']);
  addResult(results, 'ADB', Boolean(adbVersion), adbVersion || 'Not available', 'Install Android SDK Platform-Tools and add its directory to PATH.', needsNativeEnvironment ? 'warn' : 'info');

  const androidDir = findAndroidDir(process.cwd());
  const wrapper = androidDir && path.join(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  const gradleVersion = wrapper && fs.existsSync(wrapper) ? await versionOf(gradleCommand(), ['--version'], { cwd: androidDir }) : await versionOf('gradle', ['--version']);
  const gradleAvailable = Boolean(gradleVersion);
  const gradleLevel = needsLocalGradle ? 'warn' : 'info';
  addResult(results, 'Gradle', gradleAvailable, gradleVersion || (isKnownProject ? 'Gradle wrapper or global Gradle not available' : 'No native Android project in the current directory'), needsLocalGradle ? 'Restore android/gradlew from the project or install Gradle.' : 'Run doctor from a React Native CLI project root to validate local Gradle.', gradleAvailable ? 'ok' : gradleLevel);

  if (sdk) {
    const buildTools = path.join(sdk, 'build-tools');
    addResult(results, 'Android Build Tools', pathExists(buildTools) && fs.readdirSync(buildTools).length > 0, pathExists(buildTools) ? 'Installed versions detected' : 'Not found', 'Install Android SDK Build-Tools using Android Studio or sdkmanager.', needsNativeEnvironment ? 'warn' : 'info');
  } else {
    addResult(results, 'Android Build Tools', false, 'Cannot check without an Android SDK', 'Install the Android SDK and configure ANDROID_HOME or ANDROID_SDK_ROOT.', needsNativeEnvironment ? 'warn' : 'info');
  }

  const deps = { ...(project.packageJson.dependencies || {}), ...(project.packageJson.devDependencies || {}) };
  const hasRn = Boolean(deps['react-native']);
  const hasExpo = Boolean(deps.expo);
  addResult(results, 'React Native', hasRn, hasRn ? `${deps['react-native']}` : (isKnownProject ? 'Not detected' : 'No React Native project in the current directory'), 'Install react-native in this project or run doctor from its root.', hasRn ? 'ok' : (project.type === 'react-native-cli' ? 'warn' : 'info'));
  addResult(results, 'Expo', hasExpo, hasExpo ? `${deps.expo}` : (isKnownProject ? 'Not detected' : 'No Expo project in the current directory'), 'Install expo in this project if it is an Expo project.', hasExpo ? 'ok' : (isExpoProject ? 'warn' : 'info'));

  const easVersion = await versionOf('eas');
  addResult(results, 'EAS CLI', Boolean(easVersion), easVersion || 'Not installed', 'Run: npm install -g eas-cli', easVersion ? 'ok' : (isExpoProject ? 'warn' : 'info'));
  const gitVersion = await versionOf('git');
  addResult(results, 'Git', Boolean(gitVersion), gitVersion || 'Not available', 'Install Git from https://git-scm.com/');

  for (const result of results) {
    if (result.ok) logger.success(`${result.name}${result.detail ? ` — ${result.detail}` : ''}`);
    else if (result.level === 'info') logger.detail(`○ ${result.name} — ${result.detail}`);
    else {
      logger.warning(`${result.name} — ${result.detail}`);
      if (result.fix) logger.info(`→ ${result.fix}`);
    }
  }

  logger.info(`\nProject: ${describeProject(project)}`);
  const failures = results.filter((result) => !result.ok && result.level !== 'info');
  if (failures.length) throw new Error(`${failures.length} prerequisite check(s) need attention.`);
  logger.success(isKnownProject ? 'All required checks passed.' : 'General environment checks passed. Run doctor from your app project root for project-specific checks.');
  return results;
}

module.exports = { runDoctor, findAndroidSdk };
