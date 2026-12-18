import { AppLayout } from "@/components/app-layout";
import { ArrowDownUp, Plus, Search, SlidersHorizontal, UserRound, Users } from "lucide-react";
import Link from "next/link";

export default function CustomersPage() {
  return (
    <AppLayout>
      <div className="page-heading">
        <div><p className="eyebrow">Customer directory</p><h1>Customers</h1></div>
        <Link href="/customers/new" className="button button-primary"><Plus size={17} /> Add customer</Link>
      </div>
      <section className="card table-card directory-card">
        <div className="table-toolbar">
          <label className="directory-search"><Search size={16} /><input type="search" placeholder="Search by name, phone or client ID" aria-label="Search clients" /></label>
          <div className="directory-controls">
            <button className="button button-secondary"><SlidersHorizontal size={14} /> Filters</button>
            <button className="button button-secondary directory-sort"><ArrowDownUp size={14} /> Sort</button>
          </div>
        </div>
        <div className="directory-summary"><span><UserRound size={14} /> Your client book</span><span>Clients are private to your studio</span></div>
        <div className="empty-state"><span className="empty-state-icon"><Users size={21} strokeWidth={1.7} /></span><h2>A good relationship starts here</h2><p>Your client book is ready. Add a client to keep their contact details, fitting notes and order history close at hand.</p><Link href="/customers/new" className="button button-primary"><Plus size={15} /> Add your first client</Link></div>
      </section>
    </AppLayout>
  );
}
