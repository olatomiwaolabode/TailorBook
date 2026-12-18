import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  CreditCard,
  PackagePlus,
  Plus,
  Ruler,
  Scissors,
  Shirt,
  StickyNote,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AppLayout } from "@/components/app-layout";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { customerInitials, formatNairaMinor } from "@/lib/customers/format";
import { getDashboardSnapshot } from "@/lib/dashboard/data";
import { formatDashboardDate, formatDashboardTimestamp, getDashboardGreeting } from "@/lib/dashboard/format";
import {
  dashboardPeriods,
  normalizeDashboardPeriod,
  type DashboardPeriod,
  type DashboardSnapshot,
} from "@/lib/dashboard/schema";

const periodLabels: Record<DashboardPeriod, string> = {
  day: "Daily",
  week: "Weekly",
  month: "Monthly",
  year: "Yearly",
};

const quickActions = [
  { label: "Add customer", icon: Users, href: "/customers/new" },
  { label: "Create order", icon: Scissors, href: "/orders/new" },
  { label: "Record payment", icon: CreditCard, href: "/payments/new" },
  { label: "Take measurements", icon: Ruler, href: "/measurements/new" },
  { label: "View all orders", icon: Shirt, href: "/orders" },
];

const activityIcons: Record<DashboardSnapshot["recentActivity"][number]["kind"], LucideIcon> = {
  customer: Users,
  note: StickyNote,
  reminder: Bell,
  style: Shirt,
  order: Scissors,
  payment: CircleDollarSign,
  measurement: Ruler,
};

function formatCount(value: number) {
  return new Intl.NumberFormat("en-NG").format(value);
}

function StatusBadge({ status }: { status: string }) {
  const statusClass = status.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return <span className={`badge badge-neutral status-badge status-${statusClass}`}>{status}</span>;
}

function OrderRow({
  order,
  timezone,
  overdue = false,
}: {
  order: DashboardSnapshot["recentOrders"][number];
  timezone: string;
  overdue?: boolean;
}) {
  return (
    <Link href={`/customers/${order.customerId}#orders`} className={`dashboard-order-row${overdue ? " overdue" : ""}`}>
      <span className="dashboard-order-icon"><Scissors size={16} /></span>
      <span className="dashboard-order-copy">
        <b>{order.customerName} <span>· {order.number}</span></b>
        <small>{order.description} · <StatusBadge status={order.status} /></small>
      </span>
      {order.expectedDeliveryDate && (
        <span className="dashboard-order-date">
          <CalendarDays size={14} />
          {formatDashboardDate(order.expectedDeliveryDate)}
        </span>
      )}
      <ArrowRight size={15} className="dashboard-row-arrow" />
    </Link>
  );
}

function StatCard({
  label,
  detail,
  value,
  icon: Icon,
  href,
  tone,
}: {
  label: string;
  detail: string;
  value: string;
  icon: LucideIcon;
  href: string;
  tone?: "warning" | "success";
}) {
  return (
    <Link href={href} className={`card dashboard-stat${tone ? ` ${tone}` : ""}`}>
      <span className="dashboard-stat-top"><span>{label}</span><Icon size={18} /></span>
      <b className="dashboard-stat-value">{value}</b>
      <small>{detail}</small>
    </Link>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string | string[] }>;
}) {
  const params = await searchParams;
  const period = normalizeDashboardPeriod(params.period);
  const snapshot = await getDashboardSnapshot(period);
  const firstName = snapshot.userName.trim().split(/\s+/)[0] || "there";
  const greeting = getDashboardGreeting(snapshot.timezone);
  const currentDate = formatDashboardDate(snapshot.today);
  const metrics = snapshot.metrics;
  const completedHref = `/orders?status=Completed`;

  const stats = [
    { label: "Customers", value: formatCount(metrics.customerCount), detail: "Active studio customers", icon: Users, href: "/customers" },
    { label: "Active orders", value: formatCount(metrics.activeOrderCount), detail: "Not completed or cancelled", icon: Scissors, href: "/orders" },
    { label: "Completed orders", value: formatCount(metrics.completedOrderCount), detail: "Completed or delivered", icon: CheckCircle2, href: completedHref, tone: "success" as const },
    { label: "Order value", value: formatNairaMinor(metrics.orderValueMinor), detail: "Net value after discounts", icon: Shirt, href: "/orders" },
    { label: "Revenue collected", value: formatNairaMinor(metrics.revenueMinor), detail: "Recorded payments received", icon: CircleDollarSign, href: "/payments" },
    { label: "Outstanding balance", value: formatNairaMinor(metrics.outstandingMinor), detail: "Unpaid customer balances", icon: CreditCard, href: "/customers?filter=outstanding", tone: "warning" as const },
    { label: "Overdue orders", value: formatCount(metrics.overdueOrderCount), detail: metrics.overdueOrderCount ? "Past delivery date · needs attention" : "No overdue orders", icon: Clock3, href: "/orders", tone: metrics.overdueOrderCount ? "warning" as const : undefined },
  ];

  return (
    <AppLayout>
      <section className="dashboard-welcome">
        <div>
          <p className="eyebrow">STUDIO OVERVIEW · {snapshot.businessName}</p>
          <h1>{greeting}, {firstName}</h1>
          <p className="welcome-description">{currentDate} <span aria-hidden="true">·</span> Here’s what’s happening in your studio.</p>
        </div>
        <Link href="/orders/new" className="button button-primary"><Plus size={16} /> New order</Link>
      </section>

      <section className="dashboard-kpi-grid" aria-label="Business performance">
        {stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </section>

      <section className="dashboard-grid dashboard-primary-grid">
        <article className="card panel dashboard-revenue-panel">
          <div className="panel-header">
            <div><p className="eyebrow">PAYMENT COLLECTIONS</p><h2>Revenue over time</h2></div>
            <Link href="/payments" className="text-link">Payment ledger <ArrowRight size={14} /></Link>
          </div>
          <nav className="dashboard-periods" aria-label="Revenue chart time scale">
            {dashboardPeriods.map((option) => (
              <Link
                key={option}
                href={`/dashboard?period=${option}`}
                className={`dashboard-period${period === option ? " active" : ""}`}
                aria-current={period === option ? "page" : undefined}
              >
                {periodLabels[option]}
              </Link>
            ))}
          </nav>
          <RevenueChart period={period} timezone={snapshot.timezone} points={snapshot.revenue} />
        </article>

        <article className="card panel dashboard-quick-panel">
          <div className="panel-header"><div><p className="eyebrow">SHORTCUTS</p><h2>Quick actions</h2></div><PackagePlus size={18} className="muted-icon" /></div>
          <div className="dashboard-quick-list">
            {quickActions.map(({ label, icon: Icon, href }) => (
              <Link href={href} className="dashboard-quick-action" key={label}>
                <span><Icon size={17} /></span><b>{label}</b><ArrowRight size={14} className="dashboard-row-arrow" />
              </Link>
            ))}
          </div>
        </article>
      </section>

      <section className="dashboard-grid dashboard-work-grid">
        <article className="card panel">
          <div className="panel-header">
            <div><p className="eyebrow">PRODUCTION</p><h2>Orders by status</h2></div>
            <Link href="/orders" className="text-link">View orders <ArrowRight size={14} /></Link>
          </div>
          {snapshot.ordersByStatus.length ? (
            <ul className="dashboard-status-list">
              {snapshot.ordersByStatus.map((row) => (
                <li key={row.status}><StatusBadge status={row.status} /><span>{formatCount(row.count)}</span></li>
              ))}
            </ul>
          ) : (
            <div className="dashboard-empty-inline"><Scissors size={18} /><span>No orders have been created yet.</span></div>
          )}
        </article>

        <article className="card panel">
          <div className="panel-header">
            <div><p className="eyebrow">ACTIVITY</p><h2>Recent activity</h2></div>
            <Clock3 size={18} className="muted-icon" />
          </div>
          {snapshot.recentActivity.length ? (
            <ul className="dashboard-activity-list">
              {snapshot.recentActivity.map((activity) => {
                const Icon = activityIcons[activity.kind];
                const detail = [
                  activity.customerName,
                  activity.orderNumber,
                  activity.detail,
                  activity.amountMinor ? formatNairaMinor(activity.amountMinor) : null,
                ].filter(Boolean).join(" · ");
                return (
                  <li key={activity.id}>
                    <span className={`dashboard-activity-icon ${activity.kind}`}><Icon size={15} /></span>
                    <span className="dashboard-activity-copy">
                      <b>{activity.title}</b>
                      {detail && <small>{detail}</small>}
                      <time dateTime={activity.occurredAt}>{formatDashboardTimestamp(activity.occurredAt, snapshot.timezone)}</time>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="dashboard-empty-inline"><Clock3 size={18} /><span>Customer and order activity will appear here as your studio works.</span></div>
          )}
        </article>
      </section>

      <section className="dashboard-grid dashboard-lower">
        <article className="card panel">
          <div className="panel-header">
            <div><p className="eyebrow">SCHEDULE</p><h2>Upcoming deliveries</h2></div>
            <Link href="/orders" className="text-link">View orders <ArrowRight size={14} /></Link>
          </div>
          {snapshot.upcomingDeliveries.length ? (
            <div className="dashboard-order-list">
              {snapshot.upcomingDeliveries.map((order) => <OrderRow key={order.id} order={order} timezone={snapshot.timezone} />)}
            </div>
          ) : (
            <div className="dashboard-empty-inline"><CalendarDays size={18} /><span>No active orders are due in the next 30 days.</span></div>
          )}
        </article>

        <article className="card panel">
          <div className="panel-header">
            <div><p className="eyebrow">NEEDS ATTENTION</p><h2>Overdue orders</h2></div>
            <span className={`badge ${metrics.overdueOrderCount ? "dashboard-overdue-badge" : "badge-neutral"}`}>{formatCount(metrics.overdueOrderCount)}</span>
          </div>
          {snapshot.overdueOrders.length ? (
            <div className="dashboard-order-list">
              {snapshot.overdueOrders.map((order) => <OrderRow key={order.id} order={order} timezone={snapshot.timezone} overdue />)}
            </div>
          ) : (
            <div className="dashboard-empty-inline"><CheckCircle2 size={18} /><span>No overdue orders. Delivery dates are on track.</span></div>
          )}
        </article>
      </section>

      <section className="dashboard-grid dashboard-lower">
        <article className="card panel">
          <div className="panel-header"><div><p className="eyebrow">CUSTOMERS</p><h2>Recent customers</h2></div><Link href="/customers" className="text-link">View customers <ArrowRight size={14} /></Link></div>
          {snapshot.recentCustomers.length ? (
            <ul className="dashboard-customer-list">
              {snapshot.recentCustomers.map((customer) => (
                <li key={customer.id}>
                  <span className="dashboard-customer-avatar">{customerInitials(customer.name)}</span>
                  <Link href={`/customers/${customer.id}`}><b>{customer.name}</b><small>{customer.number}</small></Link>
                  <time dateTime={customer.createdAt}>{formatDashboardTimestamp(customer.createdAt, snapshot.timezone)}</time>
                </li>
              ))}
            </ul>
          ) : (
            <div className="dashboard-empty-inline"><Users size={18} /><span>No customers yet.</span><Link href="/customers/new" className="text-link">Add customer <ArrowRight size={14} /></Link></div>
          )}
        </article>

        <article className="card panel">
          <div className="panel-header"><div><p className="eyebrow">RECENT WORK</p><h2>Recent orders</h2></div><Link href="/orders" className="text-link">View orders <ArrowRight size={14} /></Link></div>
          {snapshot.recentOrders.length ? (
            <div className="dashboard-order-list">
              {snapshot.recentOrders.map((order) => <OrderRow key={order.id} order={order} timezone={snapshot.timezone} />)}
            </div>
          ) : (
            <div className="dashboard-empty-inline"><Scissors size={18} /><span>Your new orders will appear here.</span><Link href="/orders/new" className="text-link">Create order <ArrowRight size={14} /></Link></div>
          )}
        </article>
      </section>
    </AppLayout>
  );
}
