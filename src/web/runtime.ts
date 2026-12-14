import { createRequire } from "node:module";
import { join } from "node:path";
import type * as NodePty from "node-pty";

interface OnboardingState {
  readOnboardingRecord(): {
    completedAt: string | null;
    completedSteps: string[];
    skippedSteps: string[];
    lastResumePoint: string | null;
    flowVersion: number;
  };
  isOnboardingComplete(): boolean;
}

interface GitBridge {
  nativeDetectMainBranch(repoRoot: string): string;
  nativeGetCurrentBranch(repoRoot: string): string;
  nativeHasChanges(repoRoot: string): boolean;
  nativeHasMergeConflicts(repoRoot: string): boolean;
}

function requireFromGsd(packageRoot: string): NodeRequire {
  return createRequire(join(packageRoot, "package.json"));
}

export function loadOnboardingState(packageRoot: string): OnboardingState {
  return requireFromGsd(packageRoot)("./dist/resources/extensions/gsd/onboarding-state.js");
}

export function loadGitBridge(packageRoot: string): GitBridge {
  return requireFromGsd(packageRoot)("./dist/resources/extensions/gsd/native-git-bridge.js");
}

export function loadEnvApiKey(packageRoot: string): (provider: string) => string | undefined {
  return requireFromGsd(packageRoot)("./packages/pi-ai/dist/env-api-keys.js").getEnvApiKey;
}

export function loadNodePty(packageJsonPath: string): typeof NodePty {
  return createRequire(packageJsonPath)("./lib/index.js");
}
