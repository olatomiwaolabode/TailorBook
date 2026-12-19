"use client";

import { useActionState } from "react";
import { signOutAction } from "@/app/actions/auth";
import { emptyAuthFormState } from "@/lib/auth/validation";
import { ActionMessage, SubmitButton } from "./shared";

export function SignOutForm() {
  const [state, formAction] = useActionState(signOutAction, emptyAuthFormState);
  return (
    <form action={formAction} className="sign-out-form">
      {state.message && <ActionMessage state={state} />}
      <SubmitButton variant="secondary" pendingText="Signing out…">Sign out</SubmitButton>
    </form>
  );
}
