"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";
import { emptyAuthFormState } from "@/lib/auth/validation";
import { ActionMessage, FieldError, PasswordField, SubmitButton } from "./shared";

export function LoginForm({ nextPath, notice }: { nextPath: string; notice?: string }) {
  const [state, formAction] = useActionState(loginAction, emptyAuthFormState);

  return (
    <form className="auth-form" action={formAction} noValidate>
      <input type="hidden" name="next" value={nextPath} />
      <p className="eyebrow">WELCOME BACK</p>
      <h1>Sign in to your studio</h1>
      <p className="auth-subtitle">Pick up where your craft left off.</p>
      {notice && <p className="auth-message success" role="status">{notice}</p>}
      <div className="auth-fields">
        <div className="field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} />
          <FieldError state={state} name="email" />
        </div>
        <PasswordField name="password" label="Password" state={state} autoComplete="current-password" />
      </div>
      <div className="auth-inline-link"><Link href="/forgot-password">Forgot password?</Link></div>
      <ActionMessage state={state} />
      <SubmitButton pendingText="Signing in…">Sign in</SubmitButton>
      <p className="auth-privacy">Your workspace is private to your business.</p>
      <p className="auth-footer">New to Aso Atelier? <Link href="/register">Create an account</Link></p>
    </form>
  );
}
