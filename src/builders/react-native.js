const fs = require('node:fs');
const path = require('node:path');
const { runChecked } = require('../utils/shell');
const { gradleCommand, findAndroidDir, pathExists, pathForDisplay } = require('../utils/platform');
const logger = require('../utils/logger');

function assertAndroidProject(projectRoot) {
  const androidDir = findAndroidDir(projectRoot);
  if (!androidDir) {
    throw new Error('No android/ directory was found. Generate the native project first or run this command from its root.');
  }
  const wrapper = path.join(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  if (!pathExists(wrapper)) {
    throw new Error(`Gradle wrapper not found at ${pathForDisplay(wrapper)}. Restore the React Native android/ project before building.`);
  }
  return androidDir;
}

function artifactCandidates(androidDir, kind, mode) {
  if (kind === 'apk') {
    return [
      path.join(androidDir, 'app', 'build', 'outputs', 'apk', mode, `app-${mode}.apk`),
      path.join(androidDir, 'app', 'build', 'outputs', 'apk', mode, `app-${mode}-unsigned.apk`)
    ];
  }
  return [
    path.join(androidDir, 'app', 'build', 'outputs', 'bundle', mode, `app-${mode}.aab`),
    path.join(androidDir, 'app', 'build', 'outputs', 'bundle', mode, `app-${mode}-unsigned.aab`)
  ];
}

function findArtifact(androidDir, kind, mode) {
  const candidates = artifactCandidates(androidDir, kind, mode);
  const direct = candidates.find(pathExists);
  if (direct) return direct;

  const base = path.join(androidDir, 'app', 'build', 'outputs', kind === 'apk' ? 'apk' : 'bundle');
  if (!pathExists(base)) return null;
  const matches = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      else if (entry.name.endsWith(`.${kind}`)) matches.push(fullPath);
    }
  }
  walk(base);
  return matches.find((item) => item.toLowerCase().includes(mode)) || matches[0] || null;
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function buildReactNative({ projectRoot, kind, mode = 'release', verbose = false }) {
  if (!['apk', 'aab'].includes(kind)) throw new Error(`Unsupported Android artifact type: ${kind}`);
  if (!['debug', 'release'].includes(mode)) throw new Error(`Unsupported build mode: ${mode}`);
  if (kind === 'aab' && mode !== 'release') {
    throw new Error('AAB builds are intended for release distribution. Use `rn-build-cli aab --release`.');
  }

  const androidDir = assertAndroidProject(projectRoot);
  const task = kind === 'apk' ? `assemble${capitalize(mode)}` : `bundle${capitalize(mode)}`;
  logger.info(`Building ${mode} ${kind.toUpperCase()}...`);
  const started = Date.now();
  await runChecked(gradleCommand(), [task, '--no-daemon'], {
    cwd: androidDir,
    verbose,
    label: `Gradle ${task}`
  });

  const artifact = findArtifact(androidDir, kind, mode);
  if (!artifact) {
    throw new Error(`Gradle completed, but no ${kind.toUpperCase()} artifact was found under android/app/build/outputs.`);
  }
  const stat = fs.statSync(artifact);
  const elapsed = ((Date.now() - started) / 1000).toFixed(0);
  const label = `${capitalize(mode)} ${kind === 'apk' ? 'APK' : 'AAB'}`;
  logger.success('Build successful');
  logger.info(`\nType: ${label}\nFile: ${pathForDisplay(artifact)}\nSize: ${formatSize(stat.size)}\nBuild time: ${elapsed}s`);
  return { artifact, kind, mode, size: stat.size, elapsedSeconds: Number(elapsed) };
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

async function cleanReactNative({ projectRoot, verbose = false }) {
  const androidDir = assertAndroidProject(projectRoot);
  logger.info('Cleaning Gradle build artifacts...');
  await runChecked(gradleCommand(), ['clean', '--no-daemon'], {
    cwd: androidDir,
    verbose,
    label: 'Gradle clean'
  });
  logger.success('Gradle clean completed. Source code, dependencies, and configuration were preserved.');
}

module.exports = { buildReactNative, cleanReactNative, findArtifact, formatSize };
