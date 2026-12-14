export function loadOnboardingState(packageRoot: string): {
  readOnboardingRecord(): {
    completedAt: string | null;
    completedSteps: string[];
    skippedSteps: string[];
    lastResumePoint: string | null;
    flowVersion: number;
  };
  isOnboardingComplete(): boolean;
};

export function loadGitBridge(packageRoot: string): {
  nativeDetectMainBranch(repoRoot: string): string;
  nativeGetCurrentBranch(repoRoot: string): string;
  nativeHasChanges(repoRoot: string): boolean;
  nativeHasMergeConflicts(repoRoot: string): boolean;
};

export function loadEnvApiKey(packageRoot: string): (provider: string) => string | undefined;

export function loadNodePty(packageJsonPath: string): typeof import("node-pty");
