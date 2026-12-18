import { AppShell } from "@/components/app-shell";

export default function NewPaymentPage() {
  return (
    <AppShell>
      <div className="page-heading"><div><p className="eyebrow">Financial records</p><h1>Record payment</h1></div></div>
      <form className="card panel">
        <div className="form-grid">
          <div className="field"><label htmlFor="customer">Customer</label><select id="customer" required><option value="">Select customer</option></select></div>
          <div className="field"><label htmlFor="order">Order</label><select id="order"><option value="">Select order</option></select></div>
          <div className="field"><label htmlFor="amount">Amount (₦)</label><input id="amount" inputMode="decimal" required placeholder="0.00" /></div>
          <div className="field"><label htmlFor="method">Payment method</label><select id="method"><option>Bank transfer</option><option>Cash</option><option>POS</option><option>Card</option></select></div>
          <div className="field"><label htmlFor="reference">Payment reference</label><input id="reference" placeholder="Transaction or receipt reference" /></div>
          <div className="field"><label htmlFor="date">Payment date</label><input id="date" type="date" /></div>
        </div>
        <p style={{ color: "#777d76", fontSize: 12, marginTop: 16 }}>Record this payment only after it has been verified by an authorised person or trusted payment provider.</p>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}><button type="submit" className="button button-primary">Save payment</button></div>
      </form>
    </AppShell>
  );
}
