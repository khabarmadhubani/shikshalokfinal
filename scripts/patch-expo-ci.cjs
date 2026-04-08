#!/usr/bin/env node
/**
 * Patches @expo/cli's tryGetUserAsync to automatically proceed anonymously
 * in CI mode (CI=1) instead of throwing "Input is required" error.
 *
 * This is needed because in Replit's CI environment, Expo CLI tries to show
 * an interactive "Log in / Proceed anonymously" prompt when a device connects
 * via Expo Go, but CI mode blocks interactive prompts → HTTP 500 to device.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SEARCH = 'const value = await (0, _prompts.selectAsync)';
const INSERT = '    // In CI mode, proceed anonymously without prompting\n    if (_env.env.CI) { return null; }\n    ';

function findActionsFile() {
  try {
    const result = execSync(
      'find node_modules/.pnpm -path "*/@expo/cli/build/src/api/user/actions.js" 2>/dev/null | head -1',
      { cwd: path.resolve(__dirname, '..'), encoding: 'utf8' }
    ).trim();
    return result || null;
  } catch {
    return null;
  }
}

const actionsFile = findActionsFile();
if (!actionsFile) {
  console.log('[patch-expo-ci] @expo/cli actions.js not found, skipping patch.');
  process.exit(0);
}

const fullPath = path.resolve(__dirname, '..', actionsFile);
let content = fs.readFileSync(fullPath, 'utf8');

if (content.includes('if (_env.env.CI) { return null; }')) {
  console.log('[patch-expo-ci] Already patched, skipping.');
  process.exit(0);
}

if (!content.includes(SEARCH)) {
  console.log('[patch-expo-ci] Target line not found, patch may be outdated.');
  process.exit(0);
}

content = content.replace(SEARCH, INSERT + SEARCH);
fs.writeFileSync(fullPath, content, 'utf8');
console.log('[patch-expo-ci] Patched', actionsFile);
