"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createCustomerAction, updateCustomerAction } from "@/app/actions/customers";
import { emptyCustomerActionState } from "@/lib/customers/validation";
import { FieldError, SubmitButton } from "@/components/auth/shared";

type CustomerValues = {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  state: string;
  city: string;
  notes: string;
  preferredContactMethod: "whatsapp" | "phone" | "email";
};

const blankCustomer: CustomerValues = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  state: "",
  city: "",
  notes: "",
  preferredContactMethod: "whatsapp",
};

export function CustomerForm({
  customerId,
  initialValues = blankCustomer,
}: {
  customerId?: string;
  initialValues?: CustomerValues;
}) {
  const action = customerId ? updateCustomerAction : createCustomerAction;
  const [state, formAction] = useActionState(action, emptyCustomerActionState);
  const [values, setValues] = useState<CustomerValues>(initialValues);
  const duplicateKeysUnchanged = values.phone === state.values?.phone && values.email === state.values?.email;
  const hasDuplicates = state.status === "warning" && duplicateKeysUnchanged;
  const updateValue = (name: keyof CustomerValues, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
  };

  return (
    <form className="card form-section customer-form" action={formAction} noValidate>
      {customerId && <input type="hidden" name="customerId" value={customerId} />}
      {hasDuplicates && <input type="hidden" name="confirmDuplicates" value="yes" />}
      <div className="form-section-heading">
        <div><h2>{customerId ? "Customer details" : "Contact details"}</h2><p>Name and phone are required. The rest can be added when useful.</p></div>
        <span className="badge badge-neutral">PROFILE</span>
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="fullName">Full name <span className="required-mark">*</span></label>
          <input id="fullName" name="fullName" autoComplete="name" required maxLength={120} value={values.fullName} onChange={(event) => updateValue("fullName", event.target.value)} aria-invalid={Boolean(state.fieldErrors?.fullName)} aria-describedby={state.fieldErrors?.fullName ? "fullName-error" : undefined} />
          <FieldError state={state} name="fullName" />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone number <span className="required-mark">*</span></label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" required maxLength={40} placeholder="+234 803 000 0000 or 0803 000 0000" value={values.phone} onChange={(event) => updateValue("phone", event.target.value)} aria-invalid={Boolean(state.fieldErrors?.phone)} aria-describedby={state.fieldErrors?.phone ? "phone-error" : undefined} />
          <span className="field-hint">Nigerian local numbers are saved in +234 format. For other countries, include the country code.</span>
          <FieldError state={state} name="phone" />
        </div>
        <div className="field">
          <label htmlFor="email">Email address <span className="optional-mark">OPTIONAL</span></label>
          <input id="email" name="email" type="email" autoComplete="email" maxLength={254} value={values.email} onChange={(event) => updateValue("email", event.target.value)} aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} />
          <FieldError state={state} name="email" />
        </div>
        <div className="field">
          <label htmlFor="preferredContactMethod">Preferred contact</label>
          <select id="preferredContactMethod" name="preferredContactMethod" value={values.preferredContactMethod} onChange={(event) => {
            const value = event.target.value;
            if (value === "whatsapp" || value === "phone" || value === "email") updateValue("preferredContactMethod", value);
          }}>
            <option value="whatsapp">WhatsApp</option>
            <option value="phone">Phone call</option>
            <option value="email">Email</option>
          </select>
          <FieldError state={state} name="preferredContactMethod" />
        </div>
        <div className="field">
          <label htmlFor="address">Address <span className="optional-mark">OPTIONAL</span></label>
          <textarea id="address" name="address" autoComplete="street-address" maxLength={240} value={values.address} onChange={(event) => updateValue("address", event.target.value)} aria-invalid={Boolean(state.fieldErrors?.address)} />
          <FieldError state={state} name="address" />
        </div>
        <div className="field">
          <label htmlFor="notes">Studio notes <span className="optional-mark">OPTIONAL</span></label>
          <textarea id="notes" name="notes" maxLength={4000} placeholder="Preferences, fitting instructions or details to remember" value={values.notes} onChange={(event) => updateValue("notes", event.target.value)} aria-invalid={Boolean(state.fieldErrors?.notes)} />
          <FieldError state={state} name="notes" />
        </div>
        <div className="field">
          <label htmlFor="city">City <span className="optional-mark">OPTIONAL</span></label>
          <input id="city" name="city" autoComplete="address-level2" maxLength={100} value={values.city} onChange={(event) => updateValue("city", event.target.value)} />
          <FieldError state={state} name="city" />
        </div>
        <div className="field">
          <label htmlFor="state">State <span className="optional-mark">OPTIONAL</span></label>
          <input id="state" name="state" autoComplete="address-level1" maxLength={80} value={values.state} onChange={(event) => updateValue("state", event.target.value)} />
          <FieldError state={state} name="state" />
        </div>
      </div>
      {state.message && <p className={`auth-message ${state.status}`} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>}
      {state.status === "warning" && state.duplicateMatches && (
        <div className="duplicate-warning">
          <b>Possible matches</b>
          <ul>{state.duplicateMatches.map((customer) => <li key={customer.id}><Link href={`/customers/${customer.id}`}>{customer.fullName}</Link> · {customer.customerNumber}</li>)}</ul>
          <p>Saving anyway will keep both records. Confirm only if these are different people.</p>
        </div>
      )}
      <div className="form-actions">
        <Link href={customerId ? `/customers/${customerId}` : "/customers"} className="button button-secondary">Cancel</Link>
        <SubmitButton pendingText={customerId ? "Saving changes…" : "Adding customer…"}>
          {hasDuplicates ? "Add anyway" : customerId ? "Save changes" : "Add customer"}
        </SubmitButton>
      </div>
    </form>
  );
}
