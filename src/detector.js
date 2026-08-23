const fs = require('node:fs');
const path = require('node:path');

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function hasFile(root, name) {
  return fs.existsSync(path.join(root, name));
}

function detectProject(projectRoot = process.cwd()) {
  const packageJson = readJson(path.join(projectRoot, 'package.json')) || {};
  const dependencies = { ...(packageJson.dependencies || {}), ...(packageJson.devDependencies || {}) };
  const hasExpoDependency = Boolean(dependencies.expo) || Boolean(dependencies['@expo/cli']);
  const appJson = readJson(path.join(projectRoot, 'app.json'));
  const appJsonLooksExpo = Boolean(appJson && (appJson.expo || appJson.expoProjectId));
  const isExpo = hasExpoDependency || appJsonLooksExpo;
  const hasAndroid = hasFile(projectRoot, 'android');
  const hasIos = hasFile(projectRoot, 'ios');
  const hasReactNative = Boolean(dependencies['react-native']);
  const hasExpoPlugin = hasExpoDependency;

  if (!packageJson.name && !isExpo && !hasAndroid && !hasIos) {
    return { type: 'unknown', root: projectRoot, packageJson, reason: 'No package.json or React Native/Expo project markers were found.' };
  }

  if (isExpo && hasAndroid) {
    return { type: 'expo-bare', root: projectRoot, packageJson, hasAndroid, hasIos, hasExpoPlugin };
  }

  if (isExpo) {
    return { type: 'expo-managed', root: projectRoot, packageJson, hasAndroid, hasIos, hasExpoPlugin };
  }

  if (hasReactNative || hasAndroid || hasIos) {
    return { type: 'react-native-cli', root: projectRoot, packageJson, hasAndroid, hasIos, hasExpoPlugin: false };
  }

  return { type: 'unknown', root: projectRoot, packageJson, reason: 'The project does not appear to be a React Native or Expo project.' };
}

function describeProject(project) {
  return {
    'react-native-cli': 'React Native CLI',
    'expo-managed': 'Expo Managed',
    'expo-bare': 'Expo Prebuild/Bare',
    unknown: 'Unknown project'
  }[project.type] || 'Unknown project';
}

module.exports = { detectProject, describeProject, readJson };
