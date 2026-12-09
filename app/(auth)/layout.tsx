import { AuthCenteredLayout } from "@/components/auth/auth-layouts";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthCenteredLayout>{children}</AuthCenteredLayout>;
}
