/** Longer than the routes' maxDuration, so a run this old has certainly died. */
const STUCK_AFTER_MS = 6 * 60_000

/** True if a "processing" certificate will never finish without a retry. */
export const isStuck = (createdAt: string) =>
  Date.now() - Date.parse(createdAt) > STUCK_AFTER_MS
