"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ChevronRight, Ruler } from "lucide-react";
import { createMeasurementSessionAction } from "@/app/actions/workflows";
import { ActionMessage, FieldError, SubmitButton } from "@/components/auth/shared";
import { emptyCustomerActionState } from "@/lib/customers/validation";

type CustomerOption = { id: string; customer_number: string; full_name: string };
type MeasurementField = { id: string; name: string; category: string; sort_order: number };

export function MeasurementSessionForm({
  customers,
  fields,
  selectedCustomerId,
}: {
  customers: CustomerOption[];
  fields: MeasurementField[];
  selectedCustomerId?: string;
}) {
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const [state, action] = useActionState(createMeasurementSessionAction, emptyCustomerActionState);
  const value = (name: string, fallback = "") => state.values?.[name] ?? fallback;
  const groups = new Map<string, MeasurementField[]>();
  for (const field of fields) {
    const group = groups.get(field.category) ?? [];
    group.push(field);
    groups.set(field.category, group);
  }
  const groupEntries = [...groups.entries()];

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow"><Link href="/measurements" className="crumb-link">Measurements</Link><ChevronRight size={12} /> NEW SESSION</p><h1>Take measurements</h1></div>
        <div className="field unit-field"><label htmlFor="unit">Measurement unit</label><select id="unit" value={unit} onChange={(event) => setUnit(event.target.value === "cm" ? "cm" : "in")}><option value="in">Inches (in)</option><option value="cm">Centimetres (cm)</option></select></div>
      </div>
      <form action={action} className="measurement-form">
        <input type="hidden" name="unit" value={unit} />
        <ActionMessage state={state} />
        <section className="card form-section">
          <div className="form-section-heading"><div><h2>Session details</h2><p>Choose who you’re measuring and what you’re making.</p></div><span className="badge badge-neutral">NEW SESSION</span></div>
          {customers.length === 0 ? (
            <div className="empty-state compact-empty-state"><h2>Add a customer first</h2><p>Measurement profiles are saved with a customer record.</p><Link href="/customers/new" className="button button-primary">Add customer</Link></div>
          ) : (
            <div className="form-grid">
              <div className="field"><label htmlFor="customerId">Customer <span className="required-mark">*</span></label><select id="customerId" name="customerId" required defaultValue={value("customerId", selectedCustomerId)}><option value="">Select a customer</option>{customers.map((customer) => <option value={customer.id} key={customer.id}>{customer.full_name} · {customer.customer_number}</option>)}</select><FieldError state={state} name="customerId" /></div>
              <div className="field"><label htmlFor="garmentType">Garment type</label><input id="garmentType" name="garmentType" maxLength={120} placeholder="e.g. Agbada" defaultValue={value("garmentType")} /><FieldError state={state} name="garmentType" /></div>
              <div className="field"><label htmlFor="name">Profile name <span className="required-mark">*</span></label><input id="name" name="name" required maxLength={120} placeholder="e.g. Agbada — July fitting" defaultValue={value("name")} /><FieldError state={state} name="name" /></div>
            </div>
          )}
        </section>
        {groupEntries.map(([group, measurementFields], groupIndex) => (
          <section className="card form-section measurement-group" key={group}>
            <div className="form-section-heading"><div className="measurement-group-title"><span className="group-index">{String(groupIndex + 1).padStart(2, "0")}</span><div><h2>{group}</h2><p>Leave any measurement you don’t need blank.</p></div></div><Ruler size={17} className="muted-icon" /></div>
            <div className="form-grid measurement-fields">
              {measurementFields.map((field) => {
                const id = `measurement_${field.id}`;
                return <div className="field measurement-field" key={field.id}><label htmlFor={id}>{field.name}</label><div className="measurement-input"><input id={id} name={id} inputMode="decimal" min="0" max="99999999.99" step="0.01" placeholder="—" defaultValue={value(id)} aria-invalid={Boolean(state.fieldErrors?.[id])} /><span>{unit}</span></div><FieldError state={state} name={id} /></div>;
              })}
            </div>
          </section>
        ))}
        <section className="card form-section">
          <div className="form-grid">
            <div className="field"><label htmlFor="notes">Notes for this session</label><textarea id="notes" name="notes" maxLength={2000} placeholder="Fit preference, posture notes, or details to remember next time" defaultValue={value("notes")} /><FieldError state={state} name="notes" /></div>
            <div className="field"><label htmlFor="measurements-help">About this profile</label><p className="field-hint" id="measurements-help">Each saved profile keeps its own date, garment type, unit and measurements, so previous fittings remain available in the customer record.</p></div>
          </div>
        </section>
        <div className="form-actions"><Link href="/measurements" className="button button-secondary">Cancel</Link><SubmitButton pendingText="Saving measurements…">Save measurement session</SubmitButton></div>
      </form>
    </>
  );
}
