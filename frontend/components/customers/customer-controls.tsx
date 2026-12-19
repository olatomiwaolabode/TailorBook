"use client";

import { useActionState } from "react";
import {
  addCustomerNoteAction,
  addCustomerReminderAction,
  addCustomerStyleEntryAction,
  archiveCustomerAction,
  completeCustomerReminderAction,
  uploadCustomerAvatarAction,
} from "@/app/actions/customers";
import { SubmitButton } from "@/components/auth/shared";
import { emptyCustomerActionState } from "@/lib/customers/validation";

function Feedback({ state }: { state: { status: string; message: string } }) {
  return state.message
    ? <p className={`auth-message ${state.status}`} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>
    : null;
}

function ErrorText({ state, name }: { state: { fieldErrors?: Record<string, string> }; name: string }) {
  const message = state.fieldErrors?.[name];
  return message ? <span className="field-error" id={`${name}-error`}>{message}</span> : null;
}

export function CustomerNoteForm({ customerId }: { customerId: string }) {
  const [state, formAction] = useActionState(addCustomerNoteAction, emptyCustomerActionState);
  return (
    <form className="customer-inline-form" action={formAction} noValidate>
      <input type="hidden" name="customerId" value={customerId} />
      <div className="field"><label htmlFor="noteContent">Add a private note</label><textarea id="noteContent" name="content" maxLength={4000} placeholder="A fitting detail or preference to remember…" aria-invalid={Boolean(state.fieldErrors?.content)} aria-describedby={state.fieldErrors?.content ? "content-error" : undefined} /><ErrorText state={state} name="content" /></div>
      <Feedback state={state} />
      <SubmitButton pendingText="Saving note…">Save note</SubmitButton>
    </form>
  );
}

export function CustomerReminderForm({ customerId }: { customerId: string }) {
  const [state, formAction] = useActionState(addCustomerReminderAction, emptyCustomerActionState);
  return (
    <form className="customer-inline-form" action={formAction} noValidate>
      <input type="hidden" name="customerId" value={customerId} />
      <div className="form-grid">
        <div className="field"><label htmlFor="reminderTitle">Reminder</label><input id="reminderTitle" name="title" maxLength={120} required placeholder="e.g. Final fitting" aria-invalid={Boolean(state.fieldErrors?.title)} /><ErrorText state={state} name="title" /></div>
        <div className="field"><label htmlFor="reminderType">Type</label><select id="reminderType" name="reminderType" defaultValue="fitting"><option value="fitting">Fitting</option><option value="follow_up">Follow-up</option><option value="delivery">Delivery</option></select></div>
        <div className="field"><label htmlFor="reminderDueAt">Date and time</label><input id="reminderDueAt" name="dueAt" type="datetime-local" required aria-invalid={Boolean(state.fieldErrors?.dueAt)} aria-describedby={state.fieldErrors?.dueAt ? "dueAt-error" : undefined} /><ErrorText state={state} name="dueAt" /></div>
        <div className="field"><label htmlFor="reminderNote">Details <span className="optional-mark">OPTIONAL</span></label><input id="reminderNote" name="note" maxLength={1000} placeholder="Anything to prepare" /></div>
      </div>
      <Feedback state={state} />
      <SubmitButton pendingText="Saving reminder…">Add reminder</SubmitButton>
    </form>
  );
}

export function CustomerStyleBookForm({ customerId }: { customerId: string }) {
  const [state, formAction] = useActionState(addCustomerStyleEntryAction, emptyCustomerActionState);
  return (
    <form className="customer-inline-form" action={formAction} encType="multipart/form-data" noValidate>
      <input type="hidden" name="customerId" value={customerId} />
      <div className="form-grid">
        <div className="field"><label htmlFor="styleTitle">Preference or reference title</label><input id="styleTitle" name="title" maxLength={120} required placeholder="e.g. Wedding agbada inspiration" aria-invalid={Boolean(state.fieldErrors?.title)} /><ErrorText state={state} name="title" /></div>
        <div className="field"><label htmlFor="styleCategory">Category</label><select id="styleCategory" name="category" defaultValue="style"><option value="style">Garment style</option><option value="fabric">Fabric preference</option><option value="colour">Favourite colour</option><option value="instruction">Tailoring instruction</option><option value="reference">Design reference</option></select></div>
        <div className="field"><label htmlFor="styleDescription">Notes <span className="optional-mark">OPTIONAL</span></label><textarea id="styleDescription" name="description" maxLength={2000} placeholder="Details to keep in mind" /></div>
        <div className="field"><label htmlFor="stylePhoto">Reference photo <span className="optional-mark">OPTIONAL</span></label><input id="stylePhoto" name="photo" type="file" accept="image/jpeg,image/png,image/webp" /><span className="field-hint">Private to this studio. JPEG, PNG or WebP, up to 5 MB.</span></div>
      </div>
      <Feedback state={state} />
      <SubmitButton pendingText="Saving style…">Save to style book</SubmitButton>
    </form>
  );
}

export function CustomerAvatarForm({ customerId }: { customerId: string }) {
  const [state, formAction] = useActionState(uploadCustomerAvatarAction, emptyCustomerActionState);
  return (
    <form className="customer-avatar-form" action={formAction} encType="multipart/form-data" noValidate>
      <input type="hidden" name="customerId" value={customerId} />
      <label className="button button-secondary" htmlFor="customerPhoto">Change photo</label>
      <input className="visually-hidden" id="customerPhoto" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required />
      <SubmitButton variant="secondary" pendingText="Uploading…">Upload photo</SubmitButton>
      <Feedback state={state} />
    </form>
  );
}

export function CompleteReminderForm({ customerId, reminderId }: { customerId: string; reminderId: string }) {
  const [state, formAction] = useActionState(completeCustomerReminderAction, emptyCustomerActionState);
  return (
    <form action={formAction}>
      <input type="hidden" name="customerId" value={customerId} />
      <input type="hidden" name="reminderId" value={reminderId} />
      <SubmitButton variant="secondary" pendingText="Updating…">Mark done</SubmitButton>
      <Feedback state={state} />
    </form>
  );
}

export function ArchiveCustomerForm({ customerId, customerName }: { customerId: string; customerName: string }) {
  return (
    <form action={archiveCustomerAction} onSubmit={(event) => {
      if (!window.confirm(`Archive ${customerName}? Their orders and history will be kept, but the customer will leave the active directory.`)) {
        event.preventDefault();
      }
    }}>
      <input type="hidden" name="customerId" value={customerId} />
      <button className="button button-danger" type="submit">Archive customer</button>
    </form>
  );
}
