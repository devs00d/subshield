const BASE = "http://internal.invalid"

/** Returns `next` only if it is a path on this site. Prevents open redirects after sign-in. */
export function safeNext(next: unknown, fallback = "/dashboard") {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback
  try {
    const url = new URL(next, BASE)
    if (url.origin !== BASE) return fallback
    const path = url.pathname + url.search
    // Normalizing can yield a protocol-relative path, e.g. "/.//evil.com".
    return path.startsWith("//") ? fallback : path
  } catch {
    return fallback
  }
}
