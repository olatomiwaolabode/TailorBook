"use client";

import { useState } from "react";
import { useActionState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { createPaymentAction } from "@/app/actions/workflows";
import { ActionMessage, FieldError, SubmitButton } from "@/components/auth/shared";
import { emptyCustomerActionState } from "@/lib/customers/validation";

type CustomerOption = { id: string; customer_number: string; full_name: string };
type OrderOption = { id: string; order_number: string; customer_id: string };

export function PaymentForm({
  customers,
  orders,
  selectedCustomerId,
  today,
}: {
  customers: CustomerOption[];
  orders: OrderOption[];
  selectedCustomerId?: string;
  today: string;
}) {
  const [state, action] = useActionState(createPaymentAction, emptyCustomerActionState);
  const [customerId, setCustomerId] = useState(state.values?.customerId ?? selectedCustomerId ?? "");
  const [orderId, setOrderId] = useState(state.values?.orderId ?? "");
  const customerOrders = orders.filter((order) => order.customer_id === customerId);
  const value = (name: string, fallback = "") => state.values?.[name] ?? fallback;

  return (
    <form action={action} className="card form-section payment-form">
      <div className="form-section-heading"><div><h2>Payment details</h2><p>Keep a clear, accurate record of money received.</p></div><span className="badge badge-neutral">VERIFIED FUNDS ONLY</span></div>
      <ActionMessage state={state} />
      {customers.length === 0 ? (
        <div className="empty-state compact-empty-state"><h2>Add a customer first</h2><p>Payments are attached to a customer record.</p><Link href="/customers/new" className="button button-primary">Add customer</Link></div>
      ) : (
        <>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="customerId">Customer <span className="required-mark">*</span></label>
              <select id="customerId" name="customerId" required value={customerId} onChange={(event) => { setCustomerId(event.target.value); setOrderId(""); }}>
                <option value="">Select a customer</option>
                {customers.map((customer) => <option value={customer.id} key={customer.id}>{customer.full_name} · {customer.customer_number}</option>)}
              </select>
              <FieldError state={state} name="customerId" />
            </div>
            <div className="field">
              <label htmlFor="orderId">Related order</label>
              <select id="orderId" name="orderId" value={orderId} onChange={(event) => setOrderId(event.target.value)}>
                <option value="">No order selected</option>
                {customerOrders.map((order) => <option value={order.id} key={order.id}>{order.order_number}</option>)}
              </select>
              <FieldError state={state} name="orderId" />
            </div>
            <div className="field">
              <label htmlFor="amount">Amount received (₦) <span className="required-mark">*</span></label>
              <input id="amount" name="amount" inputMode="decimal" required placeholder="0.00" defaultValue={value("amount")} aria-invalid={Boolean(state.fieldErrors?.amount)} />
              <FieldError state={state} name="amount" />
            </div>
            <div className="field">
              <label htmlFor="method">Payment method</label>
              <select id="method" name="method" defaultValue={value("method", "Bank transfer")}>
                {["Bank transfer", "Cash", "POS", "Card", "Other"].map((method) => <option key={method}>{method}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="reference">Transfer or receipt reference</label>
              <input id="reference" name="reference" maxLength={120} placeholder="Optional transaction reference" defaultValue={value("reference")} />
              <FieldError state={state} name="reference" />
            </div>
            <div className="field">
              <label htmlFor="paidAt">Date received</label>
              <input id="paidAt" name="paidAt" type="date" defaultValue={value("paidAt", today)} aria-invalid={Boolean(state.fieldErrors?.paidAt)} />
              <FieldError state={state} name="paidAt" />
            </div>
          </div>
          <div className="payment-disclaimer"><ShieldCheck size={16} /><p>Only record funds you have verified. This entry is a studio record and does not verify a bank transfer.</p></div>
          <div className="form-actions"><Link href="/payments" className="button button-secondary">Cancel</Link><SubmitButton pendingText="Saving payment…">Save payment record</SubmitButton></div>
        </>
      )}
    </form>
  );
}
