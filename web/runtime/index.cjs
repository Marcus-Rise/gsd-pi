const { createRequire } = require("node:module");
const { join } = require("node:path");

function requireFromGsd(packageRoot) {
  return createRequire(join(packageRoot, "package.json"));
}

exports.loadOnboardingState = function loadOnboardingState(packageRoot) {
  return requireFromGsd(packageRoot)("./dist/resources/extensions/gsd/onboarding-state.js");
};

exports.loadGitBridge = function loadGitBridge(packageRoot) {
  return requireFromGsd(packageRoot)("./dist/resources/extensions/gsd/native-git-bridge.js");
};

exports.loadEnvApiKey = function loadEnvApiKey(packageRoot) {
  return requireFromGsd(packageRoot)("./packages/pi-ai/dist/env-api-keys.js").getEnvApiKey;
};

exports.loadNodePty = function loadNodePty(packageJsonPath) {
  return createRequire(packageJsonPath)("./lib/index.js");
};
