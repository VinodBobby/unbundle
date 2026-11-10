const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Workspace packages are TypeScript ESM and import siblings as "./file.js".
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith(".") && moduleName.endsWith(".js")) {
    try {
      return context.resolveRequest(context, moduleName.slice(0, -3), platform);
    } catch {
      // Fall through to the literal path, e.g. a real .js file.
    }
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
