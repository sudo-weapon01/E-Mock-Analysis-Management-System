import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { findDemoAccount, type DemoAccount } from "@/lib/demo/preview";

/**
 * Signed preview-mode session cookie.
 *
 * The payload is HMAC-SHA256 signed with a server-only secret so the browser
 * cannot forge a role. In preview mode the cookie is the *only* credential, so
 * signing it properly matters even though no real data is at risk.
 */
const COOKIE = "emock_preview";
const MAX_AGE_SECONDS = 60 * 60 * 8;

function secret(): string {
  return (
    process.env.EMOCK_PREVIEW_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    "emock-preview-dev-secret"
  );
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

interface PreviewPayload {
  email: string;
  exp: number;
}

function encode(payload: PreviewPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function decode(token: string | undefined): PreviewPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  if (!safeEqual(signature, sign(body))) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as PreviewPayload;
    if (!payload?.email || typeof payload.exp !== "number") return null;
    if (payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function setPreviewSession(email: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, encode({ email, exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearPreviewSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

/**
 * Returns the signed-in demo account, or null.
 *
 * Trust rests on the HMAC signature, not on the mode flag: a session issued
 * while the database was unavailable must keep working after it is restored,
 * and it can only ever resolve to a demo account with demo data. Whether a
 * demo session may be *issued* is what `isPreviewMode()` governs.
 */
export async function getPreviewAccount(): Promise<DemoAccount | null> {
  const store = await cookies();
  const payload = decode(store.get(COOKIE)?.value);
  if (!payload) return null;
  return findDemoAccount(payload.email);
}

/** Cheap check the middleware can use on the edge (no node:crypto there). */
export async function hasPreviewCookie(): Promise<boolean> {
  const store = await cookies();
  return Boolean(store.get(COOKIE)?.value);
}
