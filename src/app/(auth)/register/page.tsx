import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/domain/auth/AuthCard";
import { RegisterForm } from "@/components/domain/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create Account",
};

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create your TOMATO account"
      description="Sign up with email and password, then select your Client or Freelancer role during onboarding."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-tomato-ink hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
