import { AppShell } from "@/components/app-shell";
import { Building2, MapPin, Ruler, Settings2 } from "lucide-react";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="page-heading"><div><p className="eyebrow">MAKE IT YOURS</p><h1>Studio settings</h1></div></div>
      <section className="settings-layout">
        <aside className="settings-nav card">
          <a className="settings-nav-item active" href="#business"><Building2 size={16} /> Business profile</a>
          <a className="settings-nav-item" href="#preferences"><Settings2 size={16} /> Preferences</a>
        </aside>
        <div className="settings-sections">
          <form className="card form-section" id="business">
            <div className="form-section-heading"><div><h2>Business profile</h2><p>The details clients see on their studio documents.</p></div><Building2 size={17} className="muted-icon" /></div>
            <div className="form-grid">
              <div className="field"><label htmlFor="business">Business name</label><input id="business" placeholder="Your studio name" /></div>
              <div className="field"><label htmlFor="owner">Owner name</label><input id="owner" placeholder="Your name" /></div>
              <div className="field"><label htmlFor="phone">Business phone</label><input id="phone" type="tel" placeholder="+234" /></div>
              <div className="field"><label htmlFor="email">Business email</label><input id="email" type="email" placeholder="studio@example.com" /></div>
            </div>
          </form>
          <form className="card form-section" id="preferences">
            <div className="form-section-heading"><div><h2>Regional preferences</h2><p>Set the defaults that feel natural to your studio.</p></div><MapPin size={17} className="muted-icon" /></div>
            <div className="form-grid">
              <div className="field"><label htmlFor="currency">Currency</label><select id="currency"><option>Nigerian Naira (₦)</option></select></div>
              <div className="field"><label htmlFor="timezone">Timezone</label><select id="timezone"><option>Africa/Lagos</option></select></div>
              <div className="field"><label htmlFor="measurement">Measurement unit</label><select id="measurement"><option>Inches</option><option>Centimetres</option></select></div>
              <div className="field"><label htmlFor="state">State</label><input id="state" placeholder="e.g. Lagos" /></div>
            </div>
            <div className="form-actions"><button type="submit" className="button button-primary">Save preferences</button></div>
          </form>
          <div className="settings-footnote"><Ruler size={15} /><span>Each measurement session can use its own unit, regardless of your default preference.</span></div>
        </div>
      </section>
    </AppShell>
  );
}
