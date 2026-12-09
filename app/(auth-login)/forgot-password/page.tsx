import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/password-forms";

export const metadata: Metadata = {
  title: "Forgot password — E-Mock Analysis",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
