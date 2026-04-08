const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");
const fs = require("fs");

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

  // Block .local and .git directories to avoid watching temporary Replit files
  const defaultBlockList = config.resolver.blockList;
  config.resolver.blockList = [
    ...(Array.isArray(defaultBlockList)
      ? defaultBlockList
      : defaultBlockList
      ? [defaultBlockList]
      : []),
    /.*\/\.local\/.*/,
    /.*\/\.git\/.*/,
  ];

  // Custom resolver: when a relative node_modules path (used in web bundle URLs)
  // can't be found in the mobile project root, find and return the file from
  // the workspace root. This is needed because pnpm stores packages in the
  // workspace root's .pnpm store, but Metro's web bundle URLs are resolved
  // relative to the project root.
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    try {
      return context.resolveRequest(context, moduleName, platform);
    } catch (e) {
      const isNodeModulesPath =
        moduleName.startsWith("./node_modules/") ||
        moduleName.startsWith("node_modules/");

      if (isNodeModulesPath) {
        const normalizedName = moduleName.startsWith("./")
          ? moduleName.slice(2)
          : moduleName;
        const workspacePath = path.join(workspaceRoot, normalizedName);

        // Try with various extensions that Metro would use
        const exts = [
          "", ".web.js", ".js", ".web.ts", ".ts",
          ".web.tsx", ".tsx", ".web.jsx", ".jsx",
          ".web.json", ".json", ".web.mjs", ".mjs",
        ];
        for (const ext of exts) {
          const candidate = workspacePath + ext;
          if (fs.existsSync(candidate)) {
            return { type: "sourceFile", filePath: candidate };
          }
        }
        // Also try as a directory with index file
        for (const ext of ["/index.js", "/index.ts", "/index.tsx"]) {
          const candidate = workspacePath + ext;
          if (fs.existsSync(candidate)) {
            return { type: "sourceFile", filePath: candidate };
          }
        }
      }
      throw e;
    }
  };
} else {
  config.resolver.nodeModulesPaths = [
    path.resolve(projectRoot, "node_modules"),
  ];
}

module.exports = config;
