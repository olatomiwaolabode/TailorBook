"use client";

import { useActionState } from "react";
import { updateAccountSettingsAction } from "@/app/actions/auth";
import { emptyAuthFormState } from "@/lib/auth/validation";
import { ActionMessage, FieldError, SubmitButton } from "./shared";

export function AccountSettingsForm({
  initialValues,
  email,
}: {
  initialValues: {
    businessName: string;
    ownerName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    category: string;
    measurementUnit: "in" | "cm";
  };
  email: string;
}) {
  const [state, formAction] = useActionState(updateAccountSettingsAction, emptyAuthFormState);
  return (
    <form className="card form-section" id="business" action={formAction} noValidate>
      <div className="form-section-heading"><div><h2>Business profile</h2><p>Keep your account and studio details current.</p></div></div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="businessName">Business name</label>
          <input id="businessName" name="businessName" required maxLength={120} defaultValue={initialValues.businessName} aria-invalid={Boolean(state.fieldErrors?.businessName)} aria-describedby={state.fieldErrors?.businessName ? "businessName-error" : undefined} />
          <FieldError state={state} name="businessName" />
        </div>
        <div className="field">
          <label htmlFor="ownerName">Owner name</label>
          <input id="ownerName" name="ownerName" autoComplete="name" required maxLength={120} defaultValue={initialValues.ownerName} aria-invalid={Boolean(state.fieldErrors?.ownerName)} aria-describedby={state.fieldErrors?.ownerName ? "ownerName-error" : undefined} />
          <FieldError state={state} name="ownerName" />
        </div>
        <div className="field">
          <label htmlFor="phone">Business phone</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={32} defaultValue={initialValues.phone} aria-invalid={Boolean(state.fieldErrors?.phone)} aria-describedby={state.fieldErrors?.phone ? "phone-error" : undefined} />
          <FieldError state={state} name="phone" />
        </div>
        <div className="field"><label htmlFor="accountEmail">Account email</label><input id="accountEmail" type="email" value={email} readOnly /><span className="field-hint">Email changes are managed through Better Auth account verification.</span></div>
        <div className="field"><label htmlFor="address">Studio address</label><input id="address" name="address" autoComplete="street-address" maxLength={240} defaultValue={initialValues.address} /></div>
        <div className="field"><label htmlFor="city">City</label><input id="city" name="city" autoComplete="address-level2" maxLength={100} defaultValue={initialValues.city} /></div>
        <div className="field"><label htmlFor="state">State</label><input id="state" name="state" autoComplete="address-level1" maxLength={80} defaultValue={initialValues.state} /></div>
        <div className="field"><label htmlFor="category">Business category</label><input id="category" name="category" maxLength={100} defaultValue={initialValues.category} /></div>
        <div className="field">
          <label htmlFor="measurementUnit">Default measurement unit</label>
          <select id="measurementUnit" name="measurementUnit" defaultValue={initialValues.measurementUnit}>
            <option value="in">Inches</option>
            <option value="cm">Centimetres</option>
          </select>
        </div>
      </div>
      <ActionMessage state={state} />
      <div className="form-actions"><SubmitButton pendingText="Saving…">Save changes</SubmitButton></div>
    </form>
  );
}
