import { AppShell } from "@/components/app-shell";
import { Plus, Search, Users } from "lucide-react";
import Link from "next/link";

export default function CustomersPage() {
  return (
    <AppShell>
      <div className="page-heading">
        <div><p className="eyebrow">Customer directory</p><h1>Customers</h1></div>
        <Link href="/customers/new" className="button button-primary"><Plus size={17} /> Add customer</Link>
      </div>
      <section className="card table-card">
        <div className="table-toolbar">
          <button className="search" aria-label="Search customers"><Search size={17} /><span>Search name or phone number</span></button>
          <button className="button button-secondary">Filters</button>
        </div>
        <div className="empty-state"><Users size={30} /><h2>No customers yet</h2><p>Add your first customer to start building their order and measurement history.</p></div>
      </section>
    </AppShell>
  );
}
