/**
 * Session helpers: JWT claims parsing (aal for MFA enforcement) and the
 * inactivity auto-logout configuration (Section 8A).
 */

/** Decode the payload of a JWT without verifying (claims are already signed
 * by Supabase; we only read them server-side for routing decisions). */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Authentication Assurance Level: "aal1" (password) or "aal2" (MFA). */
export function getSessionAal(accessToken: string): "aal1" | "aal2" | null {
  const payload = decodeJwtPayload(accessToken);
  const aal = payload?.aal;
  return aal === "aal1" || aal === "aal2" ? aal : null;
}

/** The signed-in user has completed an MFA challenge in this session. */
export function sessionHasMfa(accessToken: string): boolean {
  return getSessionAal(accessToken) === "aal2";
}

/** Defaults for the inactivity auto-logout (schools may override per row). */
export const DEFAULT_SESSION_TIMEOUT_MINUTES = 30;
export const SESSION_WARNING_MINUTES = 1;
