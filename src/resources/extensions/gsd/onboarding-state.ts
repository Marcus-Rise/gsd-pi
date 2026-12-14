// GSD — Onboarding completion record (~/.gsd/agent/onboarding.json)
//
// First-class state for the onboarding wizard so re-entry, resume, and the
// web boot probe all read the same source of truth. Replaces the implicit
// "settings.defaultProvider exists" heuristic.

import { existsSync, mkdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { logWarning } from "./workflow-logger.js"
import {
  FLOW_VERSION,
  ONBOARDING_RECORD_PATH as FILE,
  RECORD_VERSION,
  readOnboardingRecord,
  type OnboardingRecord,
} from "./onboarding-record.ts"

export { FLOW_VERSION, isOnboardingComplete, readOnboardingRecord, type OnboardingRecord } from "./onboarding-record.ts"

function atomicWrite(record: OnboardingRecord): void {
  mkdirSync(dirname(FILE), { recursive: true })
  const tmp = `${FILE}.tmp.${process.pid}.${Date.now()}`
  try {
    writeFileSync(tmp, JSON.stringify(record, null, 2), "utf-8")
    renameSync(tmp, FILE)
  } catch (err) {
    // Best-effort: drop the tmp file if the rename failed (don't leak stale tmps)
    try { if (existsSync(tmp)) unlinkSync(tmp) } catch { /* swallow secondary error */ }
    throw err
  }
}

export function writeOnboardingRecord(patch: Partial<OnboardingRecord>): OnboardingRecord {
  const current = readOnboardingRecord()
  const next: OnboardingRecord = {
    ...current,
    ...patch,
    version: RECORD_VERSION,
    // flowVersion is sticky on writes unless explicitly patched
    flowVersion: typeof patch.flowVersion === "number" ? patch.flowVersion : current.flowVersion,
  }
  try {
    atomicWrite(next)
  } catch (err) {
    // Non-fatal for the wizard, but make the failure diagnosable. The next boot
    // will re-prompt for onboarding because the record didn't persist; the
    // logWarning entry tells the user why.
    logWarning("state", `Failed to persist onboarding record: ${err instanceof Error ? err.message : String(err)}`, {
      file: FILE,
    })
  }
  return next
}

export function markStepCompleted(stepId: string): void {
  const r = readOnboardingRecord()
  if (r.completedSteps.includes(stepId)) {
    writeOnboardingRecord({ lastResumePoint: stepId })
    return
  }
  writeOnboardingRecord({
    completedSteps: [...r.completedSteps, stepId],
    skippedSteps: r.skippedSteps.filter(s => s !== stepId),
    lastResumePoint: stepId,
  })
}

export function markStepSkipped(stepId: string): void {
  const r = readOnboardingRecord()
  if (r.skippedSteps.includes(stepId) || r.completedSteps.includes(stepId)) return
  writeOnboardingRecord({
    skippedSteps: [...r.skippedSteps, stepId],
    lastResumePoint: stepId,
  })
}

export function markOnboardingComplete(completedSteps: string[]): void {
  writeOnboardingRecord({
    completedAt: new Date().toISOString(),
    flowVersion: FLOW_VERSION,
    completedSteps,
  })
}

export function resetOnboarding(): void {
  writeOnboardingRecord({
    completedAt: null,
    completedSteps: [],
    skippedSteps: [],
    lastResumePoint: null,
  })
}
