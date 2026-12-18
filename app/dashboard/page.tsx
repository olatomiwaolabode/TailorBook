import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight, CalendarDays, CircleDollarSign, Clock3, Plus,
  Ruler, Scissors, ShieldCheck, ShoppingBag, Users,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";

const overview = [
  { label: "Your clients", icon: Users, href: "/customers", detail: "Build your client book" },
  { label: "Orders in progress", icon: Scissors, href: "/orders", detail: "Keep every stitch moving" },
  { label: "Measurements", icon: Ruler, href: "/measurements", detail: "Find a perfect fit" },
  { label: "Payments received", icon: CircleDollarSign, href: "/payments", detail: "Track every naira" },
];

const shortcuts = [
  { label: "Add a client", icon: Users, href: "/customers/new" },
  { label: "Start an order", icon: ShoppingBag, href: "/orders/new" },
  { label: "Take measurements", icon: Ruler, href: "/measurements/new" },
  { label: "Record a payment", icon: CircleDollarSign, href: "/payments/new" },
];

export default function DashboardPage() {
  return (
    <AppShell>
      <section className="studio-hero" aria-labelledby="welcome-title">
        <div className="hero-copy">
          <div className="hero-kicker">A BETTER WAY TO RUN YOUR STUDIO</div>
          <h1 className="hero-title" id="welcome-title">Your craft, with more room <em>to breathe.</em></h1>
          <p className="hero-description">Your clients, fittings and creations, thoughtfully brought together in one place.</p>
          <Link href="/customers/new" className="button button-primary hero-action">Add your first client <ArrowUpRight size={15} /></Link>
        </div>
        <div className="hero-art">
          <Image src="/atelier-editorial.svg" alt="Illustration of a finely patterned emerald garment on a dress form in a tailoring studio" fill priority sizes="(max-width: 520px) 100vw, 42vw" />
        </div>
      </section>

      <div className="page-heading">
        <div><p className="eyebrow">YOUR STUDIO</p><h1>A clear view of your craft</h1></div>
        <Link href="/orders/new" className="button button-secondary"><Plus size={16} /> New order</Link>
      </div>

      <section className="stat-grid" aria-label="Studio overview">
        {overview.map(({ label, icon: Icon, href, detail }) => (
          <Link className="card stat-card overview-card" href={href} key={label}>
            <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={16} strokeWidth={1.8} /></span></div>
            <div className="stat-value stat-placeholder">—</div>
            <div className="stat-detail">{detail}</div>
          </Link>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="card panel">
          <div className="panel-header">
            <div><p className="eyebrow">BUSINESS PULSE</p><h2>Revenue over time</h2></div>
            <span className="badge badge-neutral">Payments</span>
          </div>
          <div className="empty-chart">
            <div className="empty-chart-inner">
              <div className="chart-icon"><CircleDollarSign size={22} strokeWidth={1.6} /></div>
              <p>Your revenue story will begin when you record your first payment.</p>
              <Link href="/payments/new" className="text-link">Record a payment <ArrowUpRight size={13} /></Link>
            </div>
          </div>
          <p className="data-note"><ShieldCheck size={14} /> Business figures will be calculated from your own records.</p>
        </article>
        <article className="card panel">
          <div className="panel-header"><div><p className="eyebrow">GET STARTED</p><h2>Make your next move</h2></div></div>
          <div className="quick-grid">
            {shortcuts.map(({ label, icon: Icon, href }) => (
              <Link href={href} className="quick-action" key={label}><Icon size={17} strokeWidth={1.8} /><span>{label}</span><ArrowUpRight className="quick-arrow" size={14} /></Link>
            ))}
          </div>
        </article>
      </section>

      <section className="dashboard-grid dashboard-lower">
        <article className="card panel activity-panel">
          <div className="panel-header"><div><p className="eyebrow">THE WORKROOM</p><h2>Orders in motion</h2></div><Link href="/orders" className="text-link">All orders <ArrowUpRight size={13} /></Link></div>
          <div className="compact-empty"><span className="compact-empty-icon"><Clock3 size={17} /></span><span><b>Your workroom is ready</b><small>New orders will find a home here.</small></span><Link href="/orders/new" className="button button-soft">Create order</Link></div>
        </article>
        <article className="card panel activity-panel">
          <div className="panel-header"><div><p className="eyebrow">UP NEXT</p><h2>Fittings &amp; deliveries</h2></div><CalendarDays size={17} className="muted-icon" /></div>
          <div className="compact-empty"><span className="compact-empty-icon"><CalendarDays size={17} /></span><span><b>Nothing on the calendar yet</b><small>Appointments will appear as you plan them.</small></span></div>
        </article>
      </section>
    </AppShell>
  );
}
