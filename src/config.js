const fs = require('node:fs');
const path = require('node:path');
const { readJson } = require('./detector');

function loadEasConfig(projectRoot) {
  const filePath = path.join(projectRoot, 'eas.json');
  return { filePath, exists: fs.existsSync(filePath), config: readJson(filePath) };
}

function chooseEasProfile(config, requestedProfile) {
  if (requestedProfile) return requestedProfile;
  const profiles = config && config.build ? Object.keys(config.build) : [];
  if (profiles.includes('production')) return 'production';
  if (profiles.includes('preview')) return 'preview';
  if (profiles.includes('development')) return 'development';
  return 'production';
}

function defaultEasConfig() {
  return {
    cli: { version: '>= 10.0.0' },
    build: {
      development: { developmentClient: true, distribution: 'internal' },
      preview: { distribution: 'internal' },
      production: {}
    }
  };
}

function writeDefaultEasConfig(projectRoot) {
  const filePath = path.join(projectRoot, 'eas.json');
  if (fs.existsSync(filePath)) return { filePath, created: false };
  fs.writeFileSync(filePath, `${JSON.stringify(defaultEasConfig(), null, 2)}\n`, 'utf8');
  return { filePath, created: true };
}

function packageManager(projectRoot) {
  if (fs.existsSync(path.join(projectRoot, 'pnpm-lock.yaml'))) return 'pnpm';
  if (fs.existsSync(path.join(projectRoot, 'yarn.lock'))) return 'yarn';
  if (fs.existsSync(path.join(projectRoot, 'package-lock.json'))) return 'npm';
  return 'npm';
}

function packageRunner(manager) {
  return manager === 'yarn' ? 'yarn' : manager === 'pnpm' ? 'pnpm' : 'npx';
}

module.exports = { loadEasConfig, chooseEasProfile, defaultEasConfig, writeDefaultEasConfig, packageManager, packageRunner };
