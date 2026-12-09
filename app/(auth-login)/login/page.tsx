import type { Metadata } from "next";
import { LoginForm, type LoginNotice } from "@/components/auth/login-form";
import { DEMO_ACCOUNTS, isPreviewMode } from "@/lib/demo/preview";

export const metadata: Metadata = {
  title: "Sign in — E-Mock Analysis",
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

  // The demo accounts are always offered, because sign-in must never be a dead
  // end — whether the database is missing, unreachable, or simply has not been
  // seeded with these users yet. They are clearly labelled as demo data.
  const demoAccounts = DEMO_ACCOUNTS.map(({ email: demoEmail, password, label, description }) => ({
    email: demoEmail,
    password,
    label,
    description,
  }));

  return (
    <LoginForm
      notice={notice}
      email={params.email ?? ""}
      demoAccounts={demoAccounts}
      demoMode={isPreviewMode()}
    />
  );
}
