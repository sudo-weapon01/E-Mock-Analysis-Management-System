import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEMO_ACCOUNTS,
  authenticateDemo,
  demoProfile,
  demoSchool,
  findDemoAccount,
  hasDatabaseCredentials,
  isPreviewMode,
} from "@/lib/demo/preview";

/**
 * Preview mode keeps sign-in working when the database is absent or down. These
 * tests pin down both halves: it switches itself on exactly when it is needed,
 * and it can never hand out a session for an address that is not a demo one.
 */
describe("hasDatabaseCredentials", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is false when nothing is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(hasDatabaseCredentials()).toBe(false);
  });

  it("is false when only one half is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(hasDatabaseCredentials()).toBe(false);
  });

  it("is false for a URL that is not http(s)", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "not-a-url");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x".repeat(40));
    expect(hasDatabaseCredentials()).toBe(false);
  });

  it("is true for a plausible project URL and key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x".repeat(40));
    expect(hasDatabaseCredentials()).toBe(true);
  });
});

describe("isPreviewMode", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllEnvs();
  });

  it("turns itself on when no database is configured, so login works", () => {
    // The whole point: a deployment with no credentials must still sign in.
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMOCK_PREVIEW_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(isPreviewMode()).toBe(true);
  });

  it("turns itself on in a production build with no database", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMOCK_PREVIEW_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(isPreviewMode()).toBe(true);
  });

  it("turns itself off once a database is configured", () => {
    vi.stubEnv("EMOCK_PREVIEW_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x".repeat(40));
    expect(isPreviewMode()).toBe(false);
  });

  it("can be forced on even with a working database", () => {
    vi.stubEnv("EMOCK_PREVIEW_MODE", "true");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x".repeat(40));
    expect(isPreviewMode()).toBe(true);
  });

  it("can be forced off to show the setup guide instead", () => {
    vi.stubEnv("EMOCK_PREVIEW_MODE", "false");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(isPreviewMode()).toBe(false);
  });

  it("treats any value other than 'true'/'false' as automatic", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    for (const value of ["1", "yes", "TRUE", "on", ""]) {
      vi.stubEnv("EMOCK_PREVIEW_MODE", value);
      expect(isPreviewMode(), `EMOCK_PREVIEW_MODE=${value}`).toBe(true);
    }
  });
});

describe("demo accounts", () => {
  it("offers exactly three accounts on the login screen", () => {
    expect(DEMO_ACCOUNTS).toHaveLength(3);
  });

  it("covers an admin, a class teacher and a super admin", () => {
    expect(DEMO_ACCOUNTS.map((a) => a.role).sort()).toEqual([
      "ADMIN",
      "CLASS_TEACHER",
      "SUPER_ADMIN",
    ]);
  });

  it("uses unique emails and gives each one a label and description", () => {
    const emails = DEMO_ACCOUNTS.map((a) => a.email);
    expect(new Set(emails).size).toBe(emails.length);
    for (const account of DEMO_ACCOUNTS) {
      expect(account.label.length).toBeGreaterThan(0);
      expect(account.description.length).toBeGreaterThan(0);
      expect(account.password.length).toBeGreaterThan(0);
    }
  });

  it("finds accounts case-insensitively and trims whitespace", () => {
    const target = DEMO_ACCOUNTS[0].email;
    expect(findDemoAccount(target.toUpperCase())?.email).toBe(target);
    expect(findDemoAccount(`  ${target}  `)?.email).toBe(target);
  });

  it("returns null for an address that is not a demo account", () => {
    expect(findDemoAccount("someone@school.edu.gh")).toBeNull();
    expect(findDemoAccount("")).toBeNull();
  });

  it("rejects a non-demo email even in preview mode", () => {
    // The account list is the boundary: arbitrary emails must never sign in.
    expect(authenticateDemo("attacker@evil.com", "anything")).toBeNull();
  });

  it("requires a non-empty password", () => {
    expect(authenticateDemo(DEMO_ACCOUNTS[0].email, "")).toBeNull();
  });

  it("accepts the published password for each account", () => {
    for (const account of DEMO_ACCOUNTS) {
      expect(authenticateDemo(account.email, account.password)?.email, account.email).toBe(
        account.email,
      );
    }
  });

  it("REJECTS a wrong password, so the error is honest", () => {
    // Regression: the address alone used to be enough, which meant a mistyped
    // password silently signed you in — and anyone could claim Super Admin.
    for (const account of DEMO_ACCOUNTS) {
      expect(authenticateDemo(account.email, "wrong-password"), account.email).toBeNull();
    }
  });

  it("is case-sensitive about the password", () => {
    const account = DEMO_ACCOUNTS[2];
    expect(authenticateDemo(account.email, account.password.toUpperCase())).toBeNull();
    expect(authenticateDemo(account.email, account.password)?.email).toBe(account.email);
  });

  it("accepts the Super Admin credentials exactly as published", () => {
    const account = authenticateDemo("superadmin@emock.app", "SuperAdmin123!");
    expect(account?.role).toBe("SUPER_ADMIN");
    expect(account?.fullName).toBeTruthy();
  });
});

describe("synthetic school and profile", () => {
  it("gives the school a stable id used by the demo dataset", () => {
    expect(demoSchool().id).toBe("demo-school-0000-0000-000000000001");
    expect(demoSchool().name).toBe("Glory Junior High School");
  });

  it("gives every school user a profile linked to that school", () => {
    for (const account of DEMO_ACCOUNTS) {
      const profile = demoProfile(account);
      expect(profile.role).toBe(account.role);
      expect(profile.is_active).toBe(true);
      expect(profile.must_change_password).toBe(false);
      if (account.role === "SUPER_ADMIN") {
        expect(profile.school_id).toBeNull();
      } else {
        expect(profile.school_id).toBe(demoSchool().id);
      }
    }
  });

  it("gives each account a distinct profile id", () => {
    const ids = DEMO_ACCOUNTS.map((a) => demoProfile(a).id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
