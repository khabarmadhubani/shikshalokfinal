const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;

const config = getDefaultConfig(projectRoot);

// In EAS Build environment, only use the project's own node_modules
// In local Replit dev, also watch the monorepo root for workspace packages
const isEASBuild = process.env.EAS_BUILD === "1";

if (!isEASBuild) {
  const workspaceRoot = path.resolve(projectRoot, "../..");
  config.watchFolders = [workspaceRoot];
  config.resolver.nodeModulesPaths = [
    path.resolve(projectRoot, "node_modules"),
    path.resolve(workspaceRoot, "node_modules"),
  ];
} else {
  config.resolver.nodeModulesPaths = [
    path.resolve(projectRoot, "node_modules"),
  ];
}

module.exports = config;
