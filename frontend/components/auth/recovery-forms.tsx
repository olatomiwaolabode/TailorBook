"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  requestPasswordResetAction,
  resendVerificationAction,
  updatePasswordAction,
} from "@/app/actions/auth";
import { emptyAuthFormState } from "@/lib/auth/validation";
import { ActionMessage, FieldError, PasswordField, SubmitButton } from "./shared";

export function ResendVerificationForm() {
  const [state, formAction] = useActionState(resendVerificationAction, emptyAuthFormState);
  return (
    <form className="auth-form" action={formAction} noValidate>
      <p className="eyebrow">EMAIL VERIFICATION</p>
      <h1>Check your inbox</h1>
      <p className="auth-subtitle">Use the link in your verification email to confirm your address and continue to onboarding.</p>
      <div className="auth-fields">
        <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} /><FieldError state={state} name="email" /></div>
      </div>
      <ActionMessage state={state} />
      <SubmitButton pendingText="Sending…">Resend verification email</SubmitButton>
      <p className="auth-footer"><Link href="/login">Back to sign in</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(requestPasswordResetAction, emptyAuthFormState);
  return (
    <form className="auth-form" action={formAction} noValidate>
      <p className="eyebrow">ACCOUNT RECOVERY</p>
      <h1>Reset your password</h1>
      <p className="auth-subtitle">Enter your email and we’ll send a secure recovery link if an account matches.</p>
      <div className="auth-fields">
        <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} /><FieldError state={state} name="email" /></div>
      </div>
      <ActionMessage state={state} />
      <SubmitButton pendingText="Sending…">Send recovery link</SubmitButton>
      <p className="auth-footer"><Link href="/login">Back to sign in</Link></p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(updatePasswordAction, emptyAuthFormState);
  return (
    <form className="auth-form" action={formAction} noValidate>
      <p className="eyebrow">ACCOUNT RECOVERY</p>
      <h1>Choose a new password</h1>
      <p className="auth-subtitle">Use at least 12 characters. Reset links are single-use and expire according to your account security settings.</p>
      <div className="auth-fields">
        <PasswordField name="password" label="New password" state={state} autoComplete="new-password" />
        <PasswordField name="confirmPassword" label="Confirm new password" state={state} autoComplete="new-password" />
      </div>
      <ActionMessage state={state} />
      <SubmitButton pendingText="Updating password…">Update password</SubmitButton>
    </form>
  );
}
