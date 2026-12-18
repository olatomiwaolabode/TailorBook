import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { ResendVerificationForm } from "@/components/auth/recovery-forms";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  const { sent } = await searchParams;
  return (
    <AuthLayout>
      <div>
        {sent === "1" && <p className="auth-message success" role="status">Your account is registered. Check your email for a verification link.</p>}
        <ResendVerificationForm />
        <p className="auth-footer">Already verified? <Link href="/login">Sign in</Link></p>
      </div>
    </AuthLayout>
  );
}
