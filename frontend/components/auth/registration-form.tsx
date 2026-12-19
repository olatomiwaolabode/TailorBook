"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction } from "@/app/actions/auth";
import { emptyAuthFormState } from "@/lib/auth/validation";
import { ActionMessage, FieldError, PasswordField, SubmitButton } from "./shared";

export function RegistrationForm() {
  const [state, formAction] = useActionState(registerAction, emptyAuthFormState);

  return (
    <form className="auth-form" action={formAction} noValidate>
      <p className="eyebrow">CREATE YOUR ACCOUNT</p>
      <h1>Set up your studio</h1>
      <p className="auth-subtitle">Create a private workspace for your tailoring business.</p>
      <div className="auth-fields">
        <div className="field">
          <label htmlFor="fullName">Full name</label>
          <input id="fullName" name="fullName" autoComplete="name" required maxLength={120} aria-invalid={Boolean(state.fieldErrors?.fullName)} aria-describedby={state.fieldErrors?.fullName ? "fullName-error" : undefined} />
          <FieldError state={state} name="fullName" />
        </div>
        <div className="field">
          <label htmlFor="businessName">Business or studio name</label>
          <input id="businessName" name="businessName" autoComplete="organization" required maxLength={120} aria-invalid={Boolean(state.fieldErrors?.businessName)} aria-describedby={state.fieldErrors?.businessName ? "businessName-error" : undefined} />
          <FieldError state={state} name="businessName" />
        </div>
        <div className="field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} />
          <FieldError state={state} name="email" />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone number <span className="optional-mark">OPTIONAL</span></label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={32} placeholder="+234" aria-invalid={Boolean(state.fieldErrors?.phone)} aria-describedby={state.fieldErrors?.phone ? "phone-error" : undefined} />
          <FieldError state={state} name="phone" />
        </div>
        <PasswordField name="password" label="Password (12 characters minimum)" state={state} autoComplete="new-password" />
        <PasswordField name="confirmPassword" label="Confirm password" state={state} autoComplete="new-password" />
      </div>
      <ActionMessage state={state} />
      <SubmitButton pendingText="Creating your account…">Create account</SubmitButton>
      <p className="auth-privacy">We’ll email you a verification link before opening your workspace.</p>
      <p className="auth-footer">Already have an account? <Link href="/login">Sign in</Link></p>
    </form>
  );
}
