import { describe, it, expect } from "vitest";
import { checkPassword, passwordStrength, PASSWORD_RULES } from "@/lib/security/password";

describe("checkPassword", () => {
  it("accepts a strong password", () => {
    const result = checkPassword("Accra2026!");
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("rejects short passwords", () => {
    const result = checkPassword("Ab1");
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("at least 8");
  });

  it("rejects passwords without a number", () => {
    const result = checkPassword("abcdefghij");
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("number");
  });

  it("rejects passwords without a letter", () => {
    const result = checkPassword("12345678");
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("letter");
  });

  it("blocks common passwords even when they meet length rules", () => {
    for (const common of ["password123", "qwerty123", "welcome123", "test1234"]) {
      const result = checkPassword(common);
      expect(result.valid, common).toBe(false);
      expect(result.errors.join(" "), common).toContain("common");
    }
  });

  it("rejects repeated characters", () => {
    const result = checkPassword("aaaaaaaa");
    expect(result.valid).toBe(false);
  });

  it("is case-insensitive for the common list", () => {
    const result = checkPassword("PASSWORD123");
    expect(result.valid).toBe(false);
  });
});

describe("passwordStrength", () => {
  it("scores 0 for empty", () => {
    expect(passwordStrength("")).toBe(0);
  });

  it("scores 0 for common passwords", () => {
    expect(passwordStrength("password")).toBe(0);
    expect(passwordStrength("letmein1")).toBe(0);
  });

  it("increases with length, character classes and symbols", () => {
    expect(passwordStrength("sky9blue7x")).toBeGreaterThanOrEqual(2);
    expect(passwordStrength("Abcdef123456")).toBeGreaterThanOrEqual(3);
    expect(passwordStrength("Abcdef123456!")).toBe(4);
  });

  it("never exceeds 4", () => {
    expect(passwordStrength("Aa1!" + "x".repeat(50))).toBe(4);
  });
});

describe("PASSWORD_RULES", () => {
  it("exposes 4 UI rules that all pass for a strong password", () => {
    expect(PASSWORD_RULES).toHaveLength(4);
    for (const rule of PASSWORD_RULES) {
      expect(rule.test("Accra2026!"), rule.label).toBe(true);
    }
  });
});
