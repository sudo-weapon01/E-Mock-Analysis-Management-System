import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { rateLimit, resetRateLimit, __resetAllRateLimits } from "@/lib/security/rate-limit";

const OPTIONS = {
  key: "login:test@example.com:1.2.3.4",
  limit: 5,
  windowMs: 15 * 60 * 1000,
  lockMs: 15 * 60 * 1000,
};

describe("rateLimit (login: 5 failures / 15 min → 15 min lockout)", () => {
  beforeEach(() => {
    __resetAllRateLimits();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows the first attempts up to the limit", () => {
    for (let i = 0; i < 5; i++) {
      const result = rateLimit(OPTIONS);
      expect(result.allowed, `attempt ${i + 1}`).toBe(true);
    }
  });

  it("reports remaining attempts", () => {
    expect(rateLimit(OPTIONS).remaining).toBe(4);
    expect(rateLimit(OPTIONS).remaining).toBe(3);
  });

  it("blocks the 6th attempt and locks out for the configured period", () => {
    for (let i = 0; i < 5; i++) rateLimit(OPTIONS);
    const blocked = rateLimit(OPTIONS);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    // still locked immediately after
    expect(rateLimit(OPTIONS).allowed).toBe(false);
  });

  it("keys are independent (different email/IP do not share the budget)", () => {
    for (let i = 0; i < 5; i++) rateLimit(OPTIONS);
    expect(rateLimit(OPTIONS).allowed).toBe(false);
    expect(rateLimit({ ...OPTIONS, key: "login:other@example.com:1.2.3.4" }).allowed).toBe(true);
  });

  it("resetRateLimit clears a key after a successful login", () => {
    for (let i = 0; i < 5; i++) rateLimit(OPTIONS);
    expect(rateLimit(OPTIONS).allowed).toBe(false);
    resetRateLimit(OPTIONS.key);
    expect(rateLimit(OPTIONS).allowed).toBe(true);
  });

  it("lock expires after lockMs", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    for (let i = 0; i < 5; i++) rateLimit(OPTIONS);
    expect(rateLimit(OPTIONS).allowed).toBe(false);

    vi.setSystemTime(new Date("2026-01-01T00:16:00Z")); // 16 minutes later
    expect(rateLimit(OPTIONS).allowed).toBe(true);
  });

  it("window slides: attempts older than windowMs stop counting", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const opts = { ...OPTIONS, lockMs: 0 };
    for (let i = 0; i < 4; i++) rateLimit(opts);
    vi.setSystemTime(new Date("2026-01-01T00:16:00Z")); // > window, no lock
    expect(rateLimit(opts).allowed).toBe(true);
  });
});
