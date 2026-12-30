const WINDOW = 10 * 60 * 1000
const LIMIT = 5
const MAX_KEYS = 10_000

const seen = new Map<string, { count: number; ends: number }>()

/**
 * Counts one form post for an address; false once it has had five in ten minutes.
 * Kept in memory: enough for one server, and a speed bump on a serverless host.
 */
export function allow(address: string, now = Date.now()): boolean {
  const entry = seen.get(address)
  if (entry && entry.ends > now) {
    entry.count += 1
    return entry.count <= LIMIT
  }
  if (seen.size >= MAX_KEYS) for (const [key, e] of seen) if (e.ends <= now) seen.delete(key)
  // Still full: a flood from many addresses. Start again rather than grow without end.
  if (seen.size >= MAX_KEYS) seen.clear()
  seen.set(address, { count: 1, ends: now + WINDOW })
  return true
}
