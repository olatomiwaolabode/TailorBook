import { AppLayout } from "@/components/app-layout";
import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";

export default function NewPaymentPage() {
  return (
    <AppLayout>
      <div className="page-heading"><div><p className="eyebrow"><Link href="/payments" className="crumb-link">Payments</Link><ChevronRight size={12} /> NEW RECORD</p><h1>Record a payment</h1></div></div>
      <form className="card form-section payment-form">
        <div className="form-section-heading"><div><h2>Payment details</h2><p>Keep a clear, accurate record of money received.</p></div><ShieldCheck size={18} className="muted-icon" /></div>
        <div className="form-grid">
          <div className="field"><label htmlFor="customer">Customer <span className="required-mark">*</span></label><select id="customer" required><option value="">Select a customer</option></select></div>
          <div className="field"><label htmlFor="order">Related order</label><select id="order"><option value="">Select an order</option></select></div>
          <div className="field"><label htmlFor="amount">Amount received (₦) <span className="required-mark">*</span></label><input id="amount" inputMode="decimal" required placeholder="0.00" /></div>
          <div className="field"><label htmlFor="method">Payment method</label><select id="method"><option>Bank transfer</option><option>Cash</option><option>POS</option><option>Card</option><option>Other</option></select></div>
          <div className="field"><label htmlFor="reference">Transfer or receipt reference</label><input id="reference" placeholder="Optional transaction reference" /></div>
          <div className="field"><label htmlFor="date">Date received</label><input id="date" type="date" /></div>
        </div>
        <div className="payment-disclaimer"><ShieldCheck size={16} /><p>Only record funds you have verified. This entry is a studio record and does not verify a bank transfer.</p></div>
        <div className="form-actions"><Link href="/payments" className="button button-secondary">Cancel</Link><button type="submit" className="button button-primary">Save payment record</button></div>
      </form>
    </AppLayout>
  );
}
