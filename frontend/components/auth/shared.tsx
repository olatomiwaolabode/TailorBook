"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff } from "lucide-react";
import type { AuthFormState } from "@/lib/auth/validation";

export function ActionMessage({
  state,
}: {
  state: { status: "idle" | "success" | "warning" | "error"; message: string };
}) {
  if (!state.message) return null;
  return <p className={`auth-message ${state.status}`} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>;
}

export function FieldError({ state, name }: { state: { fieldErrors?: Record<string, string> }; name: string }) {
  const message = state.fieldErrors?.[name];
  return message ? <span className="field-error" id={`${name}-error`}>{message}</span> : null;
}

export function PasswordField({
  name,
  label,
  state,
  autoComplete,
}: {
  name: string;
  label: string;
  state: AuthFormState;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);
  const error = Boolean(state.fieldErrors?.[name]);

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="password-input-wrap">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          aria-invalid={error}
          aria-describedby={error ? `${name}-error` : undefined}
        />
        <button type="button" className="password-visibility" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible((value) => !value)}>
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      <FieldError state={state} name={name} />
    </div>
  );
}

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  disabled = false,
}: {
  children: React.ReactNode;
  pendingText: string;
  variant?: "primary" | "secondary";
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return <button type="submit" className={`button button-${variant} auth-submit`} disabled={pending || disabled}>{pending ? pendingText : children}</button>;
}
