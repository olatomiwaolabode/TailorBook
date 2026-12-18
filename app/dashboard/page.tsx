import Link from "next/link";
import {
  ArrowRight, CalendarDays, CircleDollarSign, Clock3, Plus,
  Ruler, Scissors, ShoppingBag, Users,
} from "lucide-react";
import { AppLayout } from "@/components/app-layout";

const overview = [
  { label: "Total customers", icon: Users, href: "/customers" },
  { label: "Active orders", icon: Scissors, href: "/orders" },
  { label: "Measurement profiles", icon: Ruler, href: "/measurements" },
  { label: "Payments received", icon: CircleDollarSign, href: "/payments" },
];

const shortcuts = [
  { label: "Add customer", icon: Users, href: "/customers/new" },
  { label: "Create order", icon: ShoppingBag, href: "/orders/new" },
  { label: "Take measurements", icon: Ruler, href: "/measurements/new" },
  { label: "Record payment", icon: CircleDollarSign, href: "/payments/new" },
];

export default function DashboardPage() {
  return (
    <AppLayout>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Welcome to your studio</h1>
          <p className="welcome-description">A clear view of your customers, orders and day-to-day work.</p>
        </div>
        <Link href="/orders/new" className="button button-primary"><Plus size={16} /> New order</Link>
      </div>

      <section className="stat-grid" aria-label="Studio summary">
        {overview.map(({ label, icon: Icon, href }) => (
          <Link className="card stat-card overview-card" href={href} key={label}>
            <div className="stat-top"><span>{label}</span><Icon size={18} /></div>
            <div className="stat-value stat-placeholder">—</div>
            <div className="stat-detail">No records yet</div>
          </Link>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="card panel">
          <div className="panel-header">
            <div><p className="eyebrow">FINANCES</p><h2>Revenue overview</h2></div>
            <button type="button" className="button button-secondary" disabled>This month</button>
          </div>
          <div className="empty-chart">
            <CircleDollarSign size={28} />
            <p>Revenue will appear here after you record payments.</p>
            <Link href="/payments/new" className="text-link">Record a payment <ArrowRight size={14} /></Link>
          </div>
        </article>
        <article className="card panel">
          <div className="panel-header"><div><p className="eyebrow">SHORTCUTS</p><h2>Quick actions</h2></div></div>
          <div className="quick-grid">
            {shortcuts.map(({ label, icon: Icon, href }) => (
              <Link href={href} className="quick-action" key={label}><Icon size={18} /><span>{label}</span><ArrowRight className="quick-arrow" size={14} /></Link>
            ))}
          </div>
        </article>
      </section>

      <section className="dashboard-grid dashboard-lower">
        <article className="card panel">
          <div className="panel-header"><div><p className="eyebrow">CUSTOMERS</p><h2>Recent customers</h2></div><Link href="/customers" className="text-link">View customers <ArrowRight size={14} /></Link></div>
          <div className="compact-empty"><span className="compact-empty-icon"><Users size={18} /></span><span><b>No customers yet</b><small>Your newest customer records will appear here.</small></span></div>
        </article>
        <article className="card panel">
          <div className="panel-header"><div><p className="eyebrow">RECENT WORK</p><h2>Recent orders</h2></div><Link href="/orders" className="text-link">View orders <ArrowRight size={14} /></Link></div>
          <div className="compact-empty"><span className="compact-empty-icon"><Clock3 size={18} /></span><span><b>No orders yet</b><small>Your latest orders will appear here.</small></span></div>
        </article>
        <article className="card panel">
          <div className="panel-header"><div><p className="eyebrow">SCHEDULE</p><h2>Upcoming deliveries</h2></div><CalendarDays size={18} className="muted-icon" /></div>
          <div className="compact-empty"><span className="compact-empty-icon"><CalendarDays size={18} /></span><span><b>No upcoming deliveries</b><small>Delivery dates will appear here.</small></span></div>
        </article>
      </section>
    </AppLayout>
  );
}
