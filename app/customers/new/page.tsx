import { AppShell } from "@/components/app-shell";
import Link from "next/link";

export default function NewCustomerPage() {
  return (
    <AppShell>
      <div className="page-heading">
        <div><p className="eyebrow">Customer directory</p><h1>Add customer</h1></div>
        <Link href="/customers" className="button button-secondary">Cancel</Link>
      </div>
      <form className="card panel">
        <h2>Customer information</h2>
        <div className="form-grid" style={{ marginTop: 18 }}>
          <div className="field"><label htmlFor="name">Full name</label><input id="name" name="name" required placeholder="e.g. Chioma Okafor" /></div>
          <div className="field"><label htmlFor="phone">Phone number</label><input id="phone" name="phone" required placeholder="+234 800 000 0000" /></div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" placeholder="customer@example.com" /></div>
          <div className="field"><label htmlFor="gender">Gender</label><select id="gender" name="gender"><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option></select></div>
          <div className="field"><label htmlFor="address">Address</label><textarea id="address" name="address" /></div>
          <div className="field"><label htmlFor="notes">Notes</label><textarea id="notes" name="notes" /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 22 }}>
          <button type="submit" className="button button-primary">Save customer</button>
        </div>
      </form>
    </AppShell>
  );
}
