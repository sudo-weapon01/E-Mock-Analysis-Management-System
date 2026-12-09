import { isPreviewMode } from "@/lib/demo/preview";

/**
 * Offline stand-in for the Supabase client, used only in preview mode.
 *
 * Preview mode exists so the app can be reviewed where no database is
 * reachable (no credentials, or no network, as in a sandbox). Pages still call
 * `createClient()`; this object answers those calls with empty results instead
 * of throwing "Environment not configured", and pages that need numbers
 * substitute labelled demo data themselves.
 *
 * It is deliberately inert: `insert`/`update`/`delete` never write anything.
 * Every method returns the same awaitable chain so existing code works
 * unchanged, and it can never run in production (see isPreviewMode()).
 */

interface EmptyResult {
  data: null;
  error: null;
  count: 0;
  status: 200;
  statusText: "OK";
}

const EMPTY: EmptyResult = { data: null, error: null, count: 0, status: 200, statusText: "OK" };

/** A thenable query builder whose awaitable value is an empty result. */
function query(): unknown {
  const builder: Record<string, unknown> = {};

  const methods = [
    "select",
    "insert",
    "update",
    "upsert",
    "delete",
    "eq",
    "neq",
    "gt",
    "gte",
    "lt",
    "lte",
    "like",
    "ilike",
    "is",
    "in",
    "or",
    "not",
    "filter",
    "match",
    "order",
    "limit",
    "range",
    "abortSignal",
    "contains",
    "containedBy",
    "overlaps",
    "textSearch",
  ];

  for (const method of methods) {
    builder[method] = () => builder;
  }

  // Terminal helpers — pages use these in place of destructuring the result.
  builder.maybeSingle = () => Promise.resolve(EMPTY);
  builder.single = () => Promise.resolve(EMPTY);
  builder.csv = () => Promise.resolve("");
  builder.explain = () => Promise.resolve("");

  // Awaiting the builder yields an empty result.
  builder.then = (
    onFulfilled?: (value: EmptyResult) => unknown,
    onRejected?: (reason: unknown) => unknown,
  ) => Promise.resolve(EMPTY).then(onFulfilled, onRejected);
  builder.catch = (onRejected?: (reason: unknown) => unknown) =>
    Promise.resolve(EMPTY).catch(onRejected);
  builder.finally = (onFinally?: () => void) => Promise.resolve(EMPTY).finally(onFinally);

  return builder;
}

export interface OfflineClient {
  from: (table: string) => unknown;
  rpc: (fn: string) => unknown;
  auth: Record<string, unknown>;
  storage: Record<string, unknown>;
}

export function createOfflineClient(): OfflineClient {
  if (!isPreviewMode()) {
    // Belt and braces: never hand this out outside preview mode.
    throw new Error("createOfflineClient() called outside preview mode");
  }

  const auth = {
    getUser: async () => ({ data: { user: null }, error: null }),
    getSession: async () => ({ data: { session: null }, error: null }),
    signOut: async () => ({ error: null }),
    signInWithPassword: async () => ({
      data: { user: null, session: null },
      error: { message: "No database is connected in preview mode." },
    }),
    exchangeCodeForSession: async () => ({ data: {}, error: null }),
    verifyOtp: async () => ({ data: {}, error: null }),
    resetPasswordForEmail: async () => ({ data: {}, error: null }),
    updateUser: async () => ({ data: {}, error: null }),
    resend: async () => ({ data: {}, error: null }),
    mfa: {
      listFactors: async () => ({ data: { all: [], totp: [] }, error: null }),
      challenge: async () => ({ data: {}, error: null }),
      verify: async () => ({ data: {}, error: null }),
      enroll: async () => ({ data: {}, error: null }),
      unenroll: async () => ({ data: {}, error: null }),
    },
  };

  const storage = {
    from: () => ({
      upload: async () => ({ data: null, error: { message: "No storage in preview mode." } }),
      remove: async () => ({ data: null, error: null }),
      createSignedUrl: async () => ({ data: null, error: { message: "No storage in preview mode." } }),
      getPublicUrl: () => ({ data: { publicUrl: "" } }),
      list: async () => ({ data: [], error: null }),
    }),
  };

  return {
    from: () => query(),
    rpc: () => query(),
    auth,
    storage,
  } as OfflineClient;
}
