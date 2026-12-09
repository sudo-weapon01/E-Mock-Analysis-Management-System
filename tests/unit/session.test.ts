import { describe, it, expect } from "vitest";
import { decodeJwtPayload, getSessionAal, sessionHasMfa } from "@/lib/security/session";
import { ordinal } from "@/lib/utils";

/** Build an unsigned JWT-shaped string with the given payload (claims are only read). */
function fakeJwt(payload: Record<string, unknown>): string {
  const b64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `eyJhbGciOiJIUzI1NiJ9.${b64}.signature`;
}

describe("JWT claim helpers", () => {
  it("decodes a payload", () => {
    expect(decodeJwtPayload(fakeJwt({ sub: "u1", aal: "aal1" }))).toEqual({
      sub: "u1",
      aal: "aal1",
    });
  });

  it("returns null for garbage", () => {
    expect(decodeJwtPayload("not-a-jwt")).toBeNull();
    expect(decodeJwtPayload("a.%%%.c")).toBeNull();
  });

  it("reads aal1 (password only)", () => {
    const token = fakeJwt({ aal: "aal1" });
    expect(getSessionAal(token)).toBe("aal1");
    expect(sessionHasMfa(token)).toBe(false);
  });

  it("reads aal2 (MFA completed)", () => {
    const token = fakeJwt({ aal: "aal2" });
    expect(getSessionAal(token)).toBe("aal2");
    expect(sessionHasMfa(token)).toBe(true);
  });

  it("returns null for unknown aal", () => {
    expect(getSessionAal(fakeJwt({ aal: "aal3" }))).toBeNull();
  });
});

describe("ordinal", () => {
  it("handles 1st/2nd/3rd", () => {
    expect(ordinal(1)).toBe("1st");
    expect(ordinal(2)).toBe("2nd");
    expect(ordinal(3)).toBe("3rd");
  });

  it("handles the 11/12/13 exceptions", () => {
    expect(ordinal(11)).toBe("11th");
    expect(ordinal(12)).toBe("12th");
    expect(ordinal(13)).toBe("13th");
    expect(ordinal(21)).toBe("21st");
    expect(ordinal(22)).toBe("22nd");
    expect(ordinal(23)).toBe("23rd");
  });

  it("handles ordinary teens and larger numbers", () => {
    expect(ordinal(4)).toBe("4th");
    expect(ordinal(42)).toBe("42nd");
    expect(ordinal(100)).toBe("100th");
    expect(ordinal(111)).toBe("111th");
  });
});
