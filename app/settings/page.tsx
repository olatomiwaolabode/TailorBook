import { AppShell } from "@/components/app-shell";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="page-heading"><div><p className="eyebrow">Business administration</p><h1>Settings</h1></div></div>
      <form className="card panel">
        <h2>Business preferences</h2>
        <div className="form-grid" style={{ marginTop: 18 }}>
          <div className="field"><label htmlFor="business">Business name</label><input id="business" placeholder="Your tailoring business" /></div>
          <div className="field"><label htmlFor="currency">Currency</label><select id="currency"><option>Nigerian Naira (₦)</option></select></div>
          <div className="field"><label htmlFor="timezone">Timezone</label><select id="timezone"><option>Africa/Lagos</option></select></div>
          <div className="field"><label htmlFor="measurement">Measurement unit</label><select id="measurement"><option>Inches</option><option>Centimetres</option></select></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22 }}><button type="submit" className="button button-primary">Save preferences</button></div>
      </form>
    </AppShell>
  );
}
