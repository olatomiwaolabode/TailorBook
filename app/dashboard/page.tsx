import { AppShell } from "@/components/app-shell";
import { Activity, CircleDollarSign, PackageCheck, Plus, ReceiptText, Ruler, ShoppingBag, UserPlus, Users } from "lucide-react";
import Link from "next/link";

const stats = [
  { label: "Customers", value: "0", detail: "No customers yet", icon: Users },
  { label: "Active orders", value: "0", detail: "Nothing in production", icon: ShoppingBag },
  { label: "Outstanding", value: "₦0", detail: "No confirmed balances", icon: CircleDollarSign },
  { label: "This month", value: "₦0", detail: "Revenue recorded", icon: Activity },
];

export default function DashboardPage() {
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Monday, 21 December 2026</p>
          <h1>Good morning, Adeola</h1>
        </div>
        <Link href="/customers/new" className="button button-primary"><Plus size={17} /> Add customer</Link>
      </div>
      <section className="stat-grid" aria-label="Business summary">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article className="card stat-card" key={stat.label}>
              <div className="stat-top"><span>{stat.label}</span><span className="stat-icon"><Icon size={17} /></span></div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-detail">{stat.detail}</div>
            </article>
          );
        })}
      </section>
      <section className="dashboard-grid">
        <article className="card panel">
          <div className="panel-header">
            <div><p className="eyebrow">Last 30 days</p><h2>Revenue overview</h2></div>
            <button className="button button-secondary">This month</button>
          </div>
          <div className="empty-chart">
            <div><Activity size={28} /><p>Revenue will appear when payments are recorded.</p></div>
          </div>
        </article>
        <article className="card panel">
          <div className="panel-header"><h2>Quick actions</h2></div>
          <div className="quick-grid">
            <Link href="/customers/new" className="quick-action"><UserPlus size={18} />Add customer</Link>
            <Link href="/orders/new" className="quick-action"><ShoppingBag size={18} />Create order</Link>
            <Link href="/measurements/new" className="quick-action"><Ruler size={18} />Measurements</Link>
            <Link href="/payments/new" className="quick-action"><ReceiptText size={18} />Record payment</Link>
          </div>
        </article>
      </section>
    </AppShell>
  );
}
