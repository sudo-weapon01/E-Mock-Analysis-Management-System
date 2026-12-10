import type { Metadata } from "next";
import { LoginForm, type LoginNotice } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your school's E-Mock Analysis workspace.",
};

const ALLOWED_NOTICES: LoginNotice[] = [
  "password-changed",
  "password-reset",
  "signed-out",
  "unavailable",
];

/**
 * Server Component: the notice comes from `searchParams` (not useSearchParams)
 * so the form is part of the server-rendered HTML and works even before the
 * client bundle hydrates.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; email?: string }>;
}) {
  const params = await searchParams;
  const notice = ALLOWED_NOTICES.includes(params.notice as LoginNotice)
    ? (params.notice as LoginNotice)
    : null;

  // Credentials are never rendered on a public screen (see LoginForm).
  return <LoginForm notice={notice} email={params.email ?? ""} />;
}
