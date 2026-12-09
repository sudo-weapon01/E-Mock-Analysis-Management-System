import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEMO_ACCOUNTS,
  authenticateDemo,
  demoProfile,
  demoSchool,
  findDemoAccount,
  isPreviewMode,
} from "@/lib/demo/preview";

/**
 * Preview mode is a convenience that must never become a back door, so these
 * tests pin down both halves: it works as advertised in development, and it is
 * impossible in production no matter what the environment says.
 */
describe("isPreviewMode", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllEnvs();
  });

  it("is off when the flag is absent", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("EMOCK_PREVIEW_MODE", "");
    expect(isPreviewMode()).toBe(false);
  });

  it("is on when explicitly enabled in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("EMOCK_PREVIEW_MODE", "true");
    expect(isPreviewMode()).toBe(true);
  });

  it("is on in test runs when explicitly enabled", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("EMOCK_PREVIEW_MODE", "true");
    expect(isPreviewMode()).toBe(true);
  });

  it("NEVER activates in production, even with the flag set", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMOCK_PREVIEW_MODE", "true");
    expect(isPreviewMode()).toBe(false);
  });

  it("treats any value other than the exact string 'true' as off", () => {
    vi.stubEnv("NODE_ENV", "development");
    for (const value of ["1", "yes", "TRUE", "on"]) {
      vi.stubEnv("EMOCK_PREVIEW_MODE", value);
      expect(isPreviewMode(), `EMOCK_PREVIEW_MODE=${value}`).toBe(false);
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

  it("accepts a demo email with any password", () => {
    const account = DEMO_ACCOUNTS[0];
    expect(authenticateDemo(account.email, "a-totally-different-password")?.email).toBe(
      account.email,
    );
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
