/**
 * In-memory sliding-window rate limiter (Section 8A).
 *
 * Login: 5 failed attempts per 15 minutes per account+IP → lockout.
 * The public /verify page and password reset reuse the same helper.
 *
 * Note: memory is per-server-instance (fine on Vercel with regional affinity
 * for most traffic). For a stricter multi-instance guarantee, swap the store
 * for Redis/Upstash behind the same `rateLimit()` interface.
 */

interface Bucket {
  /** timestamps of recent hits (ms) */
  hits: number[];
  /** until when the key is locked (ms), 0 = not locked */
  lockedUntil: number;
}

const store = new Map<string, Bucket>();

export interface RateLimitOptions {
  /** unique key, e.g. `login:${email}:${ip}` */
  key: string;
  /** allowed hits per window */
  limit: number;
  /** window length in ms */
  windowMs: number;
  /** lockout length after exceeding the limit (ms). 0 = no lockout phase. */
  lockMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** seconds until the next hit is allowed (0 when allowed) */
  retryAfterSeconds: number;
}

function prune(bucket: Bucket, windowMs: number, now: number) {
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
}

export function rateLimit(options: RateLimitOptions): RateLimitResult {
  const { key, limit, windowMs, lockMs = 0 } = options;
  const now = Date.now();

  let bucket = store.get(key);
  if (!bucket) {
    bucket = { hits: [], lockedUntil: 0 };
    store.set(key, bucket);
  }

  if (bucket.lockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((bucket.lockedUntil - now) / 1000),
    };
  }

  prune(bucket, windowMs, now);

  if (bucket.hits.length >= limit) {
    if (lockMs > 0) bucket.lockedUntil = now + lockMs;
    const oldest = bucket.hits[0] ?? now;
    const retryAfter = lockMs > 0 ? lockMs : Math.max(windowMs - (now - oldest), 1000);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfter / 1000),
    };
  }

  bucket.hits.push(now);
  return {
    allowed: true,
    remaining: limit - bucket.hits.length,
    retryAfterSeconds: 0,
  };
}

/** Register a failed attempt (called after each rejected password). */
export function recordFailure(options: RateLimitOptions): RateLimitResult {
  return rateLimit(options);
}

/** Clear a key after a successful login. */
export function resetRateLimit(key: string): void {
  store.delete(key);
}

/** Test helper — wipes all buckets. */
export function __resetAllRateLimits(): void {
  store.clear();
}
