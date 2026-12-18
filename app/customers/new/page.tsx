import { AppLayout } from "@/components/app-layout";
import { UserRound } from "lucide-react";
import Link from "next/link";

export default function NewCustomerPage() {
  return (
    <AppLayout>
      <div className="page-heading">
        <div><p className="eyebrow">Customer directory</p><h1>Add customer</h1></div>
        <Link href="/customers" className="button button-secondary">Cancel</Link>
      </div>
      <div className="form-layout">
        <form className="card form-section">
          <div className="form-section-heading"><div><h2>Client details</h2><p>Start with the details you’ll use to stay in touch.</p></div><span className="badge badge-neutral">PROFILE</span></div>
          <div className="form-grid">
            <div className="field"><label htmlFor="name">Full name <span className="required-mark">*</span></label><input id="name" name="name" required autoComplete="name" placeholder="e.g. Chioma Okafor" /></div>
            <div className="field"><label htmlFor="phone">Phone number <span className="required-mark">*</span></label><input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="+234 800 000 0000" /><span className="field-hint">Include a country code for WhatsApp contact.</span></div>
            <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" placeholder="name@example.com" /></div>
            <div className="field"><label htmlFor="gender">Gender <span className="optional-mark">OPTIONAL</span></label><select id="gender" name="gender"><option value="">Select if useful</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></div>
            <div className="field"><label htmlFor="address">Address</label><textarea id="address" name="address" autoComplete="street-address" placeholder="Street address, city and state" /></div>
            <div className="field"><label htmlFor="notes">Private studio notes</label><textarea id="notes" name="notes" placeholder="Preferences, communication notes or other details" /></div>
          </div>
          <div className="form-actions"><Link href="/customers" className="button button-secondary">Cancel</Link><button type="submit" className="button button-primary">Save client</button></div>
        </form>
        <aside className="card form-aside">
          <span className="aside-icon"><UserRound size={17} /></span><h2>A thoughtful fit starts with a thoughtful record.</h2><p>Contact details and notes are only useful to your studio. Add only the personal information you need.</p><div className="aside-rule" /><span className="aside-footnote">You can add measurements and orders after creating the client.</span>
        </aside>
      </div>
    </AppLayout>
  );
}
