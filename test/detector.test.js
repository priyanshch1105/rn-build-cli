const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { detectProject } = require('../src/detector');
const { chooseEasProfile, defaultEasConfig } = require('../src/config');
const { formatSize } = require('../src/builders/react-native');

function tempProject(packageJson, extraFiles = []) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-build-cli-'));
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(packageJson));
  for (const file of extraFiles) {
    const full = path.join(root, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, '');
  }
  return root;
}

test('detects a React Native CLI project', () => {
  const root = tempProject({ dependencies: { 'react-native': '0.76.0' } }, ['android/build.gradle']);
  assert.equal(detectProject(root).type, 'react-native-cli');
});

test('does not misclassify a React Native CLI app with generic app.json', () => {
  const root = tempProject({ dependencies: { 'react-native': '0.82.1' } }, ['app.json', 'android/build.gradle']);
  fs.writeFileSync(path.join(root, 'app.json'), JSON.stringify({ name: 'todoapp', displayName: 'Todo App' }));
  assert.equal(detectProject(root).type, 'react-native-cli');
});

test('detects an Expo managed project', () => {
  const root = tempProject({ dependencies: { expo: '~52.0.0' } }, ['app.json']);
  assert.equal(detectProject(root).type, 'expo-managed');
});

test('detects an Expo prebuild or bare project', () => {
  const root = tempProject({ dependencies: { expo: '~52.0.0' } }, ['android/build.gradle']);
  assert.equal(detectProject(root).type, 'expo-bare');
});

test('chooses preview for APK and production by default for AAB-compatible config', () => {
  const config = defaultEasConfig();
  assert.equal(chooseEasProfile(config, undefined), 'production');
  assert.equal(Object.keys(config.build).includes('preview'), true);
});

test('formats build artifact sizes', () => {
  assert.equal(formatSize(24.8 * 1024 * 1024), '24.8 MB');
  assert.equal(formatSize(2048), '2.0 KB');
});
