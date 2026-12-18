"use client";

import { useActionState } from "react";
import { completeOnboardingAction } from "@/app/actions/auth";
import { emptyAuthFormState } from "@/lib/auth/validation";
import { ActionMessage, FieldError, SubmitButton } from "./shared";

export function OnboardingForm({
  initialValues,
}: {
  initialValues: {
    businessName: string;
    ownerName: string;
    phone: string;
  };
}) {
  const [state, formAction] = useActionState(completeOnboardingAction, emptyAuthFormState);
  return (
    <form className="auth-form onboarding-form" action={formAction} noValidate>
      <p className="eyebrow">ONE LAST STEP</p>
      <h1>Tell us about your studio</h1>
      <p className="auth-subtitle">These details help tailor the workspace to your business.</p>
      <div className="auth-fields">
        <div className="field">
          <label htmlFor="businessName">Business or studio name</label>
          <input id="businessName" name="businessName" required maxLength={120} defaultValue={initialValues.businessName} aria-invalid={Boolean(state.fieldErrors?.businessName)} aria-describedby={state.fieldErrors?.businessName ? "businessName-error" : undefined} />
          <FieldError state={state} name="businessName" />
        </div>
        <div className="field">
          <label htmlFor="ownerName">Your name</label>
          <input id="ownerName" name="ownerName" autoComplete="name" required maxLength={120} defaultValue={initialValues.ownerName} aria-invalid={Boolean(state.fieldErrors?.ownerName)} aria-describedby={state.fieldErrors?.ownerName ? "ownerName-error" : undefined} />
          <FieldError state={state} name="ownerName" />
        </div>
        <div className="field">
          <label htmlFor="phone">Business phone <span className="optional-mark">OPTIONAL</span></label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={32} placeholder="+234" defaultValue={initialValues.phone} aria-invalid={Boolean(state.fieldErrors?.phone)} aria-describedby={state.fieldErrors?.phone ? "phone-error" : undefined} />
          <FieldError state={state} name="phone" />
        </div>
        <div className="field">
          <label htmlFor="address">Studio address <span className="optional-mark">OPTIONAL</span></label>
          <input id="address" name="address" autoComplete="street-address" maxLength={240} />
        </div>
        <div className="form-grid">
          <div className="field"><label htmlFor="city">City <span className="optional-mark">OPTIONAL</span></label><input id="city" name="city" autoComplete="address-level2" maxLength={100} /></div>
          <div className="field"><label htmlFor="state">State <span className="optional-mark">OPTIONAL</span></label><input id="state" name="state" autoComplete="address-level1" maxLength={80} /></div>
        </div>
        <div className="field">
          <label htmlFor="category">What do you make? <span className="optional-mark">OPTIONAL</span></label>
          <input id="category" name="category" maxLength={100} placeholder="e.g. Bespoke clothing, alterations" />
        </div>
        <div className="field">
          <label htmlFor="measurementUnit">Default measurement unit</label>
          <select id="measurementUnit" name="measurementUnit" defaultValue="in">
            <option value="in">Inches</option>
            <option value="cm">Centimetres</option>
          </select>
        </div>
      </div>
      <ActionMessage state={state} />
      <SubmitButton pendingText="Saving studio details…">Continue to workspace</SubmitButton>
    </form>
  );
}
