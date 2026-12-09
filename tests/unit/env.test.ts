import { afterEach, describe, expect, it, vi } from "vitest";
import { getEnvErrors, requirePublicEnv } from "@/lib/env";

/**
 * Regression: NEXT_PUBLIC_APP_URL was a *required* variable, and any validation
 * error made the Supabase client fall back to an inert stub. A deployment with
 * correct Supabase keys but no APP_URL could therefore never sign anyone in —
 * every attempt was reported as a wrong password. Only the two Supabase values
 * may gate the database.
 */
describe("getEnvErrors", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const valid = () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x".repeat(40));
  };

  it("reports nothing when no database is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(getEnvErrors()).toEqual([]);
  });

  it("reports nothing when the database is configured but APP_URL is missing", () => {
    valid();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(getEnvErrors()).toEqual([]);
  });

  it("reports nothing when the service role key is missing", () => {
    valid();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(getEnvErrors()).toEqual([]);
  });

  it("treats a malformed database URL as 'no database', not as a blocker", () => {
    // Unusable credentials mean demo mode takes over, so there is nothing to
    // report — and sign-in still works.
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "not-a-url");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x".repeat(40));
    expect(getEnvErrors()).toEqual([]);
  });

  it("treats half a configuration as 'no database'", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(getEnvErrors()).toEqual([]);
  });
});

describe("requirePublicEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("succeeds without APP_URL, so the database client is used", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x".repeat(40));
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(() => requirePublicEnv()).not.toThrow();
  });

  it("throws when the database cannot be reached at all", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(() => requirePublicEnv()).toThrow();
  });
});
