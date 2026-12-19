"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createCustomerOrderAction } from "@/app/actions/workflows";
import { ActionMessage, FieldError, SubmitButton } from "@/components/auth/shared";
import { emptyCustomerActionState } from "@/lib/customers/validation";

type CustomerOption = { id: string; customer_number: string; full_name: string };

export function OrderForm({
  customers,
  selectedCustomerId,
}: {
  customers: CustomerOption[];
  selectedCustomerId?: string;
}) {
  const [state, action] = useActionState(createCustomerOrderAction, emptyCustomerActionState);
  const value = (name: string, fallback = "") => state.values?.[name] ?? fallback;

  return (
    <form action={action} className="card form-section order-form">
      <div className="form-section-heading">
        <div><h2>Order details</h2><p>Capture the essentials. You can refine the work as it progresses.</p></div>
        <span className="badge badge-neutral">NEW ORDER</span>
      </div>
      <ActionMessage state={state} />
      {customers.length === 0 ? (
        <div className="empty-state compact-empty-state">
          <h2>Add a customer first</h2>
          <p>Every order belongs to a customer record.</p>
          <Link href="/customers/new" className="button button-primary">Add customer</Link>
        </div>
      ) : (
        <>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="customerId">Customer <span className="required-mark">*</span></label>
              <select id="customerId" name="customerId" required defaultValue={value("customerId", selectedCustomerId)}>
                <option value="">Select a customer</option>
                {customers.map((customer) => (
                  <option value={customer.id} key={customer.id}>{customer.full_name} · {customer.customer_number}</option>
                ))}
              </select>
              <FieldError state={state} name="customerId" />
            </div>
            <div className="field">
              <label htmlFor="description">Garment or service <span className="required-mark">*</span></label>
              <input id="description" name="description" required maxLength={240} placeholder="e.g. Bespoke senator set" defaultValue={value("description")} aria-invalid={Boolean(state.fieldErrors?.description)} />
              <FieldError state={state} name="description" />
            </div>
            <div className="field">
              <label htmlFor="quantity">Quantity</label>
              <input id="quantity" name="quantity" type="number" min="1" max="1000" required defaultValue={value("quantity", "1")} aria-invalid={Boolean(state.fieldErrors?.quantity)} />
              <FieldError state={state} name="quantity" />
            </div>
            <div className="field">
              <label htmlFor="expectedDeliveryDate">Expected delivery</label>
              <input id="expectedDeliveryDate" name="expectedDeliveryDate" type="date" defaultValue={value("expectedDeliveryDate")} aria-invalid={Boolean(state.fieldErrors?.expectedDeliveryDate)} />
              <FieldError state={state} name="expectedDeliveryDate" />
            </div>
            <div className="field">
              <label htmlFor="unitPrice">Unit price (₦) <span className="required-mark">*</span></label>
              <input id="unitPrice" name="unitPrice" inputMode="decimal" required placeholder="0.00" defaultValue={value("unitPrice")} aria-invalid={Boolean(state.fieldErrors?.unitPrice)} />
              <FieldError state={state} name="unitPrice" />
            </div>
            <div className="field">
              <label htmlFor="deposit">Deposit received (₦)</label>
              <input id="deposit" name="deposit" inputMode="decimal" placeholder="0.00" defaultValue={value("deposit")} aria-invalid={Boolean(state.fieldErrors?.deposit)} />
              <FieldError state={state} name="deposit" />
            </div>
            <div className="field">
              <label htmlFor="paymentMethod">Deposit method</label>
              <select id="paymentMethod" name="paymentMethod" defaultValue={value("paymentMethod", "Bank transfer")}>
                {["Bank transfer", "Cash", "POS", "Card", "Other"].map((method) => <option key={method}>{method}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="fabricDescription">Fabric and materials</label>
              <textarea id="fabricDescription" name="fabricDescription" maxLength={1000} placeholder="Describe the fabric or who is supplying it" defaultValue={value("fabricDescription")} />
              <FieldError state={state} name="fabricDescription" />
            </div>
            <div className="field">
              <label htmlFor="specialInstructions">Design notes</label>
              <textarea id="specialInstructions" name="specialInstructions" maxLength={2000} placeholder="Style references, finishing details or special requests" defaultValue={value("specialInstructions")} />
              <FieldError state={state} name="specialInstructions" />
            </div>
          </div>
          <div className="form-actions">
            <Link href="/orders" className="button button-secondary">Cancel</Link>
            <SubmitButton pendingText="Creating order…">Create order</SubmitButton>
          </div>
        </>
      )}
    </form>
  );
}
