import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/domain/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/domain/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
};

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Reset your password"
      description="Enter your registered email address and we will send you a secure recovery link."
      footer={
        <Link
          href="/login"
          className="font-semibold text-tomato-ink hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
