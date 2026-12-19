import Image from "next/image";
import Link from "next/link";
import { AppLayout } from "@/components/app-layout";
import { getCurrentWorkspace } from "@/lib/auth/workspace";
import { customerInitials, formatCustomerDate, formatNairaMinor } from "@/lib/customers/format";
import { localMonthStartToUtc } from "@/lib/customers/time";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  CircleHelp,
  Plus,
  Search,
  SlidersHorizontal,
  Users,
} from "lucide-react";

const pageSize = 25;
const allowedFilters = ["all", "active-orders", "outstanding", "repeat", "recent"] as const;
const allowedSorts = ["activity", "name", "orders", "outstanding", "created"] as const;

type CustomerFilter = (typeof allowedFilters)[number];
type CustomerSort = (typeof allowedSorts)[number];

function getScalar(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function getCustomerFilter(value: string): CustomerFilter {
  return allowedFilters.includes(value as CustomerFilter) ? value as CustomerFilter : "all";
}

function getCustomerSort(value: string): CustomerSort {
  return allowedSorts.includes(value as CustomerSort) ? value as CustomerSort : "activity";
}

function safeSearchTerm(value: string) {
  return value.trim().replace(/[^\p{L}\p{N}\s@+._-]/gu, "").slice(0, 100);
}

function toWhatsAppUrl(phone: string | null) {
  const digits = phone?.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}

function CustomerAvatar({ name, src }: { name: string; src: string | null }) {
  return (
    <span className="customer-avatar">
      {src
        ? <Image src={src} alt="" width={40} height={40} unoptimized />
        : <span aria-hidden="true">{customerInitials(name)}</span>}
    </span>
  );
}

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; filter?: string | string[]; sort?: string | string[]; page?: string | string[] }>;
}) {
  const params = await searchParams;
  const query = safeSearchTerm(getScalar(params.q));
  const filter = getCustomerFilter(getScalar(params.filter));
  const sort = getCustomerSort(getScalar(params.sort));
  const requestedPage = Number.parseInt(getScalar(params.page), 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const { supabase, businessId } = await getCurrentWorkspace();

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("timezone")
    .eq("id", businessId)
    .maybeSingle();
  if (businessError || !business?.timezone) {
    if (businessError) console.error("Could not load customer directory timezone", { code: businessError.code });
    throw new Error("The customer directory could not load your studio settings.");
  }
  const monthStart = localMonthStartToUtc(business.timezone);

  const countQuery = () => supabase
    .from("customer_directory")
    .select("id", { count: "exact", head: true })
    .eq("business_id", businessId)
    .eq("is_archived", false);

  let directoryQuery = supabase
    .from("customer_directory")
    .select("id, customer_number, full_name, phone, email, avatar_path, created_at, order_count, active_order_count, outstanding_balance_minor, last_order_at, last_activity_at", { count: "exact" })
    .eq("business_id", businessId)
    .eq("is_archived", false);

  if (query) {
    const pattern = `%${query}%`;
    directoryQuery = directoryQuery.or(
      `full_name.ilike.${pattern},phone.ilike.${pattern},customer_number.ilike.${pattern},email.ilike.${pattern}`,
    );
  }
  if (filter === "active-orders") directoryQuery = directoryQuery.gt("active_order_count", 0);
  if (filter === "outstanding") directoryQuery = directoryQuery.gt("outstanding_balance_minor", 0);
  if (filter === "repeat") directoryQuery = directoryQuery.gte("order_count", 2);
  if (filter === "recent") directoryQuery = directoryQuery.gte("created_at", monthStart);

  const sortOptions: Record<CustomerSort, { column: string; ascending: boolean }> = {
    activity: { column: "last_activity_at", ascending: false },
    name: { column: "full_name", ascending: true },
    orders: { column: "order_count", ascending: false },
    outstanding: { column: "outstanding_balance_minor", ascending: false },
    created: { column: "created_at", ascending: false },
  };
  const selectedSort = sortOptions[sort];
  const from = (page - 1) * pageSize;
  directoryQuery = directoryQuery
    .order(selectedSort.column, { ascending: selectedSort.ascending })
    .order("id", { ascending: true })
    .range(from, from + pageSize - 1);

  const [customersTotal, newThisMonth, activeOrders, outstandingCustomers, directoryResult] = await Promise.all([
    countQuery(),
    countQuery().gte("created_at", monthStart),
    countQuery().gt("active_order_count", 0),
    countQuery().gt("outstanding_balance_minor", 0),
    directoryQuery,
  ]);
  const queryErrors = [customersTotal, newThisMonth, activeOrders, outstandingCustomers, directoryResult]
    .map((result) => result.error)
    .filter(Boolean);
  if (queryErrors.length) {
    console.error("Customer directory query failed", { code: queryErrors[0]?.code });
    throw new Error("The customer directory could not be loaded. Please try again.");
  }

  const customers = directoryResult.data ?? [];
  const pageCount = Math.max(1, Math.ceil((directoryResult.count ?? 0) / pageSize));
  const rowsWithAvatars = await Promise.all(customers.map(async (customer: any) => {
    if (!customer.avatar_path) return { ...customer, avatarUrl: null };
    const { data, error } = await supabase.storage.from("customer-assets").createSignedUrl(customer.avatar_path, 600);
    if (error) console.error("Could not create customer photo URL", { code: error.name });
    return { ...customer, avatarUrl: data?.signedUrl ?? null };
  }));
  const queryString = new URLSearchParams();
  if (query) queryString.set("q", query);
  if (filter !== "all") queryString.set("filter", filter);
  if (sort !== "activity") queryString.set("sort", sort);
  const querySuffix = queryString.toString();
  const pageHref = (nextPage: number) => `/customers?${querySuffix ? `${querySuffix}&` : ""}page=${nextPage}`;
  const isEmptyDirectory = (customersTotal.count ?? 0) === 0;
  const hasNoMatches = !isEmptyDirectory && rowsWithAvatars.length === 0;

  return (
    <AppLayout>
      <div className="page-heading customer-heading">
        <div>
          <p className="eyebrow">CUSTOMER RELATIONSHIPS</p>
          <h1>Customers</h1>
          <p className="welcome-description">Manage your customers, measurements, orders and relationships in one place.</p>
        </div>
        <div className="customer-heading-actions">
          <Link className="button button-secondary" href="/customers/import">Import CSV</Link>
          <Link className="button button-secondary" href="/customers/export" prefetch={false}>Export CSV</Link>
          <Link href="/customers/new" className="button button-primary"><Plus size={16} /> Add customer</Link>
        </div>
      </div>

      <section className="customer-stat-grid" aria-label="Customer statistics">
        <article className="card customer-stat"><div><span>Total customers</span><span className="stat-help" title="Customers currently in this studio directory." aria-label="Customers currently in this studio directory."><CircleHelp size={14} /></span></div><b>{customersTotal.count ?? 0}</b></article>
        <article className="card customer-stat"><div><span>Added this month</span><span className="stat-help" title="New customer records since the start of this month in your studio timezone." aria-label="New customer records since the start of this month in your studio timezone."><CircleHelp size={14} /></span></div><b>{newThisMonth.count ?? 0}</b></article>
        <article className="card customer-stat"><div><span>With active orders</span><span className="stat-help" title="Customers with at least one order not marked complete, delivered or cancelled." aria-label="Customers with at least one order not marked complete, delivered or cancelled."><CircleHelp size={14} /></span></div><b>{activeOrders.count ?? 0}</b></article>
        <article className="card customer-stat"><div><span>Outstanding balance</span><span className="stat-help" title="Customers whose recorded order totals exceed recorded payments." aria-label="Customers whose recorded order totals exceed recorded payments."><CircleHelp size={14} /></span></div><b>{outstandingCustomers.count ?? 0}</b></article>
      </section>

      <section className="card table-card directory-card">
        <form className="customer-toolbar" method="get">
          <label className="directory-search">
            <Search size={16} aria-hidden="true" />
            <input type="search" name="q" maxLength={100} defaultValue={query} placeholder="Search name, phone, email or customer ID" aria-label="Search customers" />
          </label>
          <div className="directory-controls">
            <SlidersHorizontal size={15} aria-hidden="true" />
            <select name="filter" defaultValue={filter} aria-label="Filter customers">
              <option value="all">All active customers</option>
              <option value="active-orders">With active orders</option>
              <option value="outstanding">Outstanding balance</option>
              <option value="repeat">Repeat customers</option>
              <option value="recent">Added this month</option>
            </select>
            <ArrowDownUp size={15} aria-hidden="true" />
            <select name="sort" defaultValue={sort} aria-label="Sort customers">
              <option value="activity">Recent activity</option>
              <option value="name">Name A–Z</option>
              <option value="orders">Most orders</option>
              <option value="outstanding">Highest balance</option>
              <option value="created">Recently added</option>
            </select>
            <button type="submit" className="button button-secondary">Apply</button>
          </div>
        </form>

        {rowsWithAvatars.length > 0 ? (
          <>
            <div className="directory-summary"><span><Users size={15} /> {directoryResult.count ?? 0} matching customers</span><span>Private to your studio</span></div>
            <div className="table-wrap customer-table-wrap">
              <table className="customer-table">
                <thead><tr><th>Customer</th><th>Phone number</th><th>Orders</th><th>Last order</th><th>Outstanding balance</th><th>Last activity</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>
                  {rowsWithAvatars.map((customer: any) => {
                    const whatsappUrl = toWhatsAppUrl(customer.phone);
                    return (
                      <tr key={customer.id}>
                        <td><Link className="customer-name-cell" href={`/customers/${customer.id}`}><CustomerAvatar name={customer.full_name} src={customer.avatarUrl} /><span><b>{customer.full_name}</b><small>{customer.customer_number}</small></span></Link></td>
                        <td>{customer.phone || "—"}</td>
                        <td><span className={customer.active_order_count ? "badge" : "badge badge-neutral"}>{customer.order_count} {customer.order_count === 1 ? "order" : "orders"}</span></td>
                        <td>{formatCustomerDate(customer.last_order_at)}</td>
                        <td className={Number(customer.outstanding_balance_minor) > 0 ? "balance-due" : "balance-clear"}>{formatNairaMinor(customer.outstanding_balance_minor)}</td>
                        <td>{formatCustomerDate(customer.last_activity_at)}</td>
                        <td className="customer-row-actions"><Link href={`/customers/${customer.id}`} className="text-link">View</Link>{whatsappUrl && <a className="text-link" href={whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="customer-mobile-list">
              {rowsWithAvatars.map((customer: any) => {
                const whatsappUrl = toWhatsAppUrl(customer.phone);
                return (
                  <article className="customer-mobile-card" key={customer.id}>
                    <Link className="customer-name-cell" href={`/customers/${customer.id}`}><CustomerAvatar name={customer.full_name} src={customer.avatarUrl} /><span><b>{customer.full_name}</b><small>{customer.customer_number}</small></span></Link>
                    <div className="customer-mobile-details"><span>{customer.phone || "No phone"}</span><span>{customer.order_count} orders · Last {formatCustomerDate(customer.last_order_at)}</span><b className={Number(customer.outstanding_balance_minor) > 0 ? "balance-due" : "balance-clear"}>{formatNairaMinor(customer.outstanding_balance_minor)} outstanding</b></div>
                    <div className="customer-mobile-actions"><Link className="button button-secondary" href={`/customers/${customer.id}`}>View profile</Link>{whatsappUrl && <a className="button button-secondary" href={whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</div>
                  </article>
                );
              })}
            </div>
            <nav className="customer-pagination" aria-label="Customer pages">
              <span>Page {page} of {pageCount}</span>
              <div>
                {page > 1 ? <Link className="button button-secondary" href={pageHref(page - 1)}><ArrowLeft size={14} /> Previous</Link> : <button className="button button-secondary" disabled><ArrowLeft size={14} /> Previous</button>}
                {page < pageCount ? <Link className="button button-secondary" href={pageHref(page + 1)}>Next <ArrowRight size={14} /></Link> : <button className="button button-secondary" disabled>Next <ArrowRight size={14} /></button>}
              </div>
            </nav>
          </>
        ) : (
          <div className="empty-state customer-empty-state">
            <span className="empty-state-icon"><Users size={21} strokeWidth={1.7} /></span>
            <h2>{isEmptyDirectory ? "Your customer book starts here." : "No customers match your search."}</h2>
            <p>{isEmptyDirectory
              ? "Add your first customer to organise their contact information, measurements, orders and fitting history."
              : "Try another name, phone number, customer ID or filter."}</p>
            {isEmptyDirectory
              ? <Link href="/customers/new" className="button button-primary"><Plus size={15} /> Add your first customer</Link>
              : <Link href="/customers" className="button button-secondary">Clear search and filters</Link>}
          </div>
        )}
      </section>
    </AppLayout>
  );
}
