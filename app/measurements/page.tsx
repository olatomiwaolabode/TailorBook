import Link from "next/link";
import { ArrowRight, Clock3, Plus, Ruler, Search } from "lucide-react";
import { AppLayout } from "@/components/app-layout";

export default function MeasurementsPage() {
  return (
    <AppLayout>
      <div className="page-heading">
        <div><p className="eyebrow">THE FITTING ROOM</p><h1>Measurements</h1></div>
        <Link href="/measurements/new" className="button button-primary"><Plus size={15} /> New session</Link>
      </div>
      <section className="card table-card">
        <div className="table-toolbar">
          <label className="directory-search"><Search size={16} /><input type="search" placeholder="Find measurements by customer" aria-label="Search measurement sessions" /></label>
          <span className="measurement-unit-note">Each session keeps its own date and unit.</span>
        </div>
        <div className="empty-state"><span className="empty-state-icon"><Ruler size={21} strokeWidth={1.7} /></span><h2>Every great fit begins with a record</h2><p>Keep a dated measurement session for each customer and garment. Previous sessions remain available as you create new ones.</p><Link href="/measurements/new" className="button button-primary"><Plus size={15} /> Take measurements</Link></div>
      </section>
      <section className="measurement-history-note">
        <span className="compact-empty-icon"><Clock3 size={17} /></span>
        <span><b>Measurements are personal and time-specific.</b><small>New sessions should add to a client’s history—not replace earlier measurements.</small></span>
        <ArrowRight size={15} />
      </section>
    </AppLayout>
  );
}
