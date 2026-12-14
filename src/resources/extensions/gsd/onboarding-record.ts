import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { gsdHome } from "./gsd-home.ts"

/**
 * Bump `FLOW_VERSION` whenever a new required step is added to ONBOARDING_STEPS.
 * Records with an older flowVersion are treated as "needs partial re-onboarding"
 * by isOnboardingComplete().
 */
export const FLOW_VERSION = 1

export const RECORD_VERSION = 1
// Inline agentDir computation (mirrors src/app-paths.ts) — keep this module
// rootDir-clean for the resources tsconfig; importing from src/ pulls files
// outside src/resources and breaks the build.
const AGENT_DIR =
  process.env.GSD_CODING_AGENT_DIR ||
  join(gsdHome(), "agent")
export const ONBOARDING_RECORD_PATH = join(AGENT_DIR, "onboarding.json")

export interface OnboardingRecord {
  version: number
  flowVersion: number
  completedAt: string | null
  completedSteps: string[]
  skippedSteps: string[]
  lastResumePoint: string | null
}

const DEFAULT: OnboardingRecord = {
  version: RECORD_VERSION,
  flowVersion: FLOW_VERSION,
  completedAt: null,
  completedSteps: [],
  skippedSteps: [],
  lastResumePoint: null,
}

export function readOnboardingRecord(): OnboardingRecord {
  if (!existsSync(ONBOARDING_RECORD_PATH)) return { ...DEFAULT }
  try {
    const raw = JSON.parse(readFileSync(ONBOARDING_RECORD_PATH, "utf-8")) as Partial<OnboardingRecord>
    return {
      version: typeof raw.version === "number" ? raw.version : RECORD_VERSION,
      flowVersion: typeof raw.flowVersion === "number" ? raw.flowVersion : 0,
      completedAt: typeof raw.completedAt === "string" ? raw.completedAt : null,
      completedSteps: Array.isArray(raw.completedSteps) ? raw.completedSteps.filter(s => typeof s === "string") : [],
      skippedSteps: Array.isArray(raw.skippedSteps) ? raw.skippedSteps.filter(s => typeof s === "string") : [],
      lastResumePoint: typeof raw.lastResumePoint === "string" ? raw.lastResumePoint : null,
    }
  } catch {
    // Corrupt/unreadable — fall back to defaults rather than crashing onboarding flow
    return { ...DEFAULT }
  }
}

/**
 * Onboarding is "complete" when there's a completedAt timestamp AND the
 * flowVersion matches the current FLOW_VERSION. A flowVersion bump means
 * a new required step exists and the user should re-enter to configure it.
 */
export function isOnboardingComplete(r = readOnboardingRecord()): boolean {
  return r.completedAt !== null && r.flowVersion === FLOW_VERSION
}
