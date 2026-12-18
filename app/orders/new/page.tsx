import { AppShell } from "@/components/app-shell";

export default function NewOrderPage() {
  return (
    <AppShell>
      <div className="page-heading"><div><p className="eyebrow">Production workflow</p><h1>Create order</h1></div></div>
      <form className="card panel">
        <div className="form-grid">
          <div className="field"><label htmlFor="customer">Customer</label><select id="customer" required><option value="">Select customer</option></select></div>
          <div className="field"><label htmlFor="garment">Garment</label><select id="garment" required><option value="">Select garment</option><option>Agbada</option><option>Senator wear</option><option>Corporate suit</option></select></div>
          <div className="field"><label htmlFor="quantity">Quantity</label><input id="quantity" type="number" min="1" defaultValue="1" /></div>
          <div className="field"><label htmlFor="delivery">Expected delivery</label><input id="delivery" type="date" /></div>
          <div className="field"><label htmlFor="price">Unit price (₦)</label><input id="price" inputMode="decimal" placeholder="0.00" /></div>
          <div className="field"><label htmlFor="deposit">Deposit (₦)</label><input id="deposit" inputMode="decimal" placeholder="0.00" /></div>
          <div className="field"><label htmlFor="fabric">Fabric description</label><textarea id="fabric" /></div>
          <div className="field"><label htmlFor="instructions">Special instructions</label><textarea id="instructions" /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22 }}><button type="submit" className="button button-primary">Create order</button></div>
      </form>
    </AppShell>
  );
}
