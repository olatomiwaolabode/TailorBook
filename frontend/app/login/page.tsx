import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; passwordUpdated?: string; verified?: string; authError?: string }>;
}) {
  const params = await searchParams;
  const nextPath = typeof params.next === "string" ? params.next : "/dashboard";
  const notice = params.passwordUpdated === "1"
    ? "Your password was updated. Sign in with your new password."
    : params.verified === "1"
      ? "Your email is verified. Sign in to continue."
      : params.authError === "callback"
        ? "That authentication link is invalid or has expired. Request a new email and try again."
      : undefined;

  return (
    <AuthLayout><LoginForm nextPath={nextPath} notice={notice} /></AuthLayout>
  );
}
