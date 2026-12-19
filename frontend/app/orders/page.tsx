import { AppLayout } from "@/components/app-layout";
import { CalendarDays, LayoutGrid, List, Plus, Scissors, Search } from "lucide-react";
import Link from "next/link";

export default function OrdersPage() {
  return (
    <AppLayout>
      <div className="page-heading">
        <div><p className="eyebrow">Production workflow</p><h1>Orders</h1></div>
        <Link href="/orders/new" className="button button-primary"><Plus size={17} /> Create order</Link>
      </div>
      <section className="card table-card">
        <div className="orders-toolbar">
          <label className="directory-search"><Search size={16} /><input type="search" placeholder="Search by customer, style or order number" aria-label="Search orders" /></label>
          <div className="directory-controls">
            <button className="button button-secondary selected-view"><List size={14} /> List</button>
            <button className="button button-secondary" aria-label="Board view"><LayoutGrid size={14} /> Board</button>
            <button className="button button-secondary" aria-label="Calendar view"><CalendarDays size={14} /> Calendar</button>
          </div>
        </div>
        <div className="orders-empty">
          <div className="empty-state"><span className="empty-state-icon"><Scissors size={21} strokeWidth={1.7} /></span><h2>Your next creation starts with an order</h2><p>Keep every garment, fitting and delivery detail together from first sketch to final handover.</p><Link href="/orders/new" className="button button-primary"><Plus size={15} /> Create an order</Link></div>
        </div>
      </section>
    </AppLayout>
  );
}
