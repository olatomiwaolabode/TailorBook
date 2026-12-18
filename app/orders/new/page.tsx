import { AppLayout } from "@/components/app-layout";
import Link from "next/link";
import { ChevronRight, Scissors } from "lucide-react";

export default function NewOrderPage() {
  return (
    <AppLayout>
      <div className="page-heading"><div><p className="eyebrow"><Link href="/orders" className="crumb-link">Orders</Link><ChevronRight size={12} /> NEW ORDER</p><h1>Start a new order</h1></div><span className="order-step"><Scissors size={15} /> DETAILS</span></div>
      <div className="form-layout">
        <form className="card form-section order-form">
          <div className="form-section-heading"><div><h2>Order details</h2><p>Capture the essentials. You can refine the work as it progresses.</p></div><span className="badge badge-neutral">DRAFT</span></div>
          <div className="form-grid">
            <div className="field"><label htmlFor="customer">Customer <span className="required-mark">*</span></label><select id="customer" required><option value="">Select a customer</option></select></div>
            <div className="field"><label htmlFor="garment">Garment <span className="required-mark">*</span></label><select id="garment" required><option value="">Choose a style</option><option>Agbada</option><option>Senator wear</option><option>Corporate suit</option><option>Custom design</option></select></div>
            <div className="field"><label htmlFor="quantity">Quantity</label><input id="quantity" type="number" min="1" defaultValue="1" /></div>
            <div className="field"><label htmlFor="delivery">Expected delivery</label><input id="delivery" type="date" /></div>
            <div className="field"><label htmlFor="price">Unit price (₦)</label><input id="price" inputMode="decimal" placeholder="0.00" /></div>
            <div className="field"><label htmlFor="deposit">Deposit received (₦)</label><input id="deposit" inputMode="decimal" placeholder="0.00" /></div>
            <div className="field"><label htmlFor="fabric">Fabric and materials</label><textarea id="fabric" placeholder="Describe the fabric or who is supplying it" /></div>
            <div className="field"><label htmlFor="instructions">Design notes</label><textarea id="instructions" placeholder="Style references, finishing details or special requests" /></div>
          </div>
          <div className="form-actions"><Link href="/orders" className="button button-secondary">Cancel</Link><button type="submit" className="button button-primary">Create order</button></div>
        </form>
        <aside className="card form-aside"><span className="aside-icon"><Scissors size={17} /></span><h2>Made to measure. Made to matter.</h2><p>A good order brings the garment, customer, delivery date and payment plan together in one clear record.</p><div className="aside-rule" /><span className="aside-footnote">The customer’s measurements can be linked after this order is created.</span></aside>
      </div>
    </AppLayout>
  );
}
