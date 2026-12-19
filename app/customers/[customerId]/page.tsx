import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Ruler,
  Scissors,
  Shirt,
  UserRound,
  Users,
} from "lucide-react";
import { AppLayout } from "@/components/app-layout";
import {
  ArchiveCustomerForm,
  CompleteReminderForm,
  CustomerAvatarForm,
  CustomerNoteForm,
  CustomerReminderForm,
  CustomerStyleBookForm,
} from "@/components/customers/customer-controls";
import { getCurrentWorkspace } from "@/lib/auth/workspace";
import { customerInitials, formatCustomerDate, formatNairaMinor } from "@/lib/customers/format";

type ActivityItem = {
  id: string;
  title: string;
  detail?: string;
  at: string;
  kind: "customer" | "order" | "payment" | "measurement" | "fitting" | "note" | "style" | "reminder";
};

function isFinalOrderStatus(status: string) {
  return ["completed", "delivered", "cancelled", "canceled"].includes(status.toLowerCase());
}

function getOrderTotalMinor(order: {
  total_minor: number | string;
  additional_charges_minor: number | string;
  discount_minor: number | string;
}) {
  const total = BigInt(order.total_minor) + BigInt(order.additional_charges_minor) - BigInt(order.discount_minor);
  return total > BigInt(0) ? total : BigInt(0);
}

function statusClass(status: string) {
  return status.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function amountValue(value: number | string | bigint) {
  return formatNairaMinor(value.toString());
}

export default async function CustomerProfilePage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  const { supabase, businessId } = await getCurrentWorkspace();
  const { data: customer, error: customerError } = await supabase
    .from("customer_directory")
    .select("*")
    .eq("id", customerId)
    .eq("business_id", businessId)
    .eq("is_archived", false)
    .maybeSingle();

  if (customerError) {
    console.error("Customer profile query failed", { code: customerError.code });
    throw new Error("This customer profile could not be loaded.");
  }
  if (!customer) notFound();

  const [
    profilesResult,
    ordersResult,
    paymentsResult,
    notesResult,
    fittingsResult,
    remindersResult,
    stylesResult,
    activitiesResult,
  ] = await Promise.all([
    supabase.from("measurement_profiles").select("id, name, garment_type, unit, notes, taken_at, created_at").eq("business_id", businessId).eq("customer_id", customerId).order("taken_at", { ascending: false }).limit(20),
    supabase.from("orders").select("id, order_number, status, order_date, expected_delivery_date, total_minor, discount_minor, additional_charges_minor, fabric_description, created_at, updated_at").eq("business_id", businessId).eq("customer_id", customerId).order("created_at", { ascending: false }).limit(50),
    supabase.from("payments").select("id, order_id, amount_minor, method, reference, status, paid_at, created_at").eq("business_id", businessId).eq("customer_id", customerId).order("paid_at", { ascending: false }).limit(50),
    supabase.from("customer_notes").select("id, content, created_by, created_at").eq("business_id", businessId).eq("customer_id", customerId).order("created_at", { ascending: false }).limit(50),
    supabase.from("fitting_appointments").select("id, order_id, scheduled_at, fitting_type, status, notes").eq("business_id", businessId).eq("customer_id", customerId).order("scheduled_at", { ascending: false }).limit(30),
    supabase.from("customer_reminders").select("id, reminder_type, title, note, due_at, completed_at, created_at").eq("business_id", businessId).eq("customer_id", customerId).order("due_at", { ascending: true }).limit(30),
    supabase.from("customer_style_entries").select("id, category, title, description, image_path, created_at").eq("business_id", businessId).eq("customer_id", customerId).order("created_at", { ascending: false }).limit(30),
    supabase.from("activity_logs").select("id, action, created_at").eq("business_id", businessId).eq("entity_type", "customer").eq("entity_id", customerId).order("created_at", { ascending: false }).limit(50),
  ]);
  const firstQueryError = [
    profilesResult.error,
    ordersResult.error,
    paymentsResult.error,
    notesResult.error,
    fittingsResult.error,
    remindersResult.error,
    stylesResult.error,
    activitiesResult.error,
  ].find(Boolean);
  if (firstQueryError) {
    console.error("Customer history query failed", { code: firstQueryError.code });
    throw new Error("Customer history could not be loaded.");
  }

  const profiles = profilesResult.data ?? [];
  const orders = ordersResult.data ?? [];
  const payments = paymentsResult.data ?? [];
  const notes = notesResult.data ?? [];
  const fittings = fittingsResult.data ?? [];
  const reminders = remindersResult.data ?? [];
  const styles = stylesResult.data ?? [];
  const orderIds = orders.map((order: any) => order.id);
  const profileIds = profiles.map((profile: any) => profile.id);

  const [statusHistoryResult, orderItemsResult, measurementValuesResult] = await Promise.all([
    orderIds.length
      ? supabase.from("order_status_history").select("id, order_id, status, note, created_at").eq("business_id", businessId).in("order_id", orderIds).order("created_at", { ascending: false }).limit(100)
      : Promise.resolve({ data: [], error: null }),
    orderIds.length
      ? supabase.from("order_items").select("id, order_id, garment_id, description, quantity, unit_price_minor").eq("business_id", businessId).in("order_id", orderIds).limit(200)
      : Promise.resolve({ data: [], error: null }),
    profileIds.length
      ? supabase.from("measurement_values").select("id, profile_id, field_id, value, unit").eq("business_id", businessId).in("profile_id", profileIds).limit(500)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const secondQueryError = [statusHistoryResult.error, orderItemsResult.error, measurementValuesResult.error].find(Boolean);
  if (secondQueryError) {
    console.error("Customer detail history query failed", { code: secondQueryError.code });
    throw new Error("The customer’s measurements or order details could not be loaded.");
  }

  const orderItems = orderItemsResult.data ?? [];
  const measurementValues = measurementValuesResult.data ?? [];
  const garmentIds = [...new Set(orderItems.map((item: any) => item.garment_id).filter(Boolean))];
  const fieldIds = [...new Set(measurementValues.map((measurement: any) => measurement.field_id))];
  const [garmentsResult, fieldsResult] = await Promise.all([
    garmentIds.length
      ? supabase.from("garments").select("id, name").eq("business_id", businessId).in("id", garmentIds)
      : Promise.resolve({ data: [], error: null }),
    fieldIds.length
      ? supabase.from("measurement_field_definitions").select("id, name, category, sort_order").eq("business_id", businessId).in("id", fieldIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const thirdQueryError = garmentsResult.error ?? fieldsResult.error;
  if (thirdQueryError) {
    console.error("Customer garment or measurement labels query failed", { code: thirdQueryError.code });
    throw new Error("Customer history labels could not be loaded.");
  }

  const garmentNames = new Map((garmentsResult.data ?? []).map((garment: any) => [garment.id, garment.name]));
  const measurementFields = new Map<string, any>((fieldsResult.data ?? []).map((field: any) => [field.id, field]));
  const valuesByProfile = new Map<string, typeof measurementValues>();
  for (const measurement of measurementValues as any[]) {
    const records = valuesByProfile.get(measurement.profile_id) ?? [];
    records.push(measurement);
    valuesByProfile.set(measurement.profile_id, records);
  }
  const orderNames = new Map(orders.map((order: any) => [order.id, order.order_number]));
  const signedAvatar = customer.avatar_path
    ? await supabase.storage.from("customer-assets").createSignedUrl(customer.avatar_path, 600)
    : null;
  if (signedAvatar?.error) console.error("Customer avatar URL could not be signed", { code: signedAvatar.error.name });
  const styleWithUrls = await Promise.all(styles.map(async (style: any) => {
    if (!style.image_path) return { ...style, imageUrl: null };
    const { data, error } = await supabase.storage.from("customer-assets").createSignedUrl(style.image_path, 600);
    if (error) console.error("Style reference URL could not be signed", { code: error.name });
    return { ...style, imageUrl: data?.signedUrl ?? null };
  }));

  const activities: ActivityItem[] = [
    { id: "customer-created", title: "Customer added", at: customer.created_at, kind: "customer" as const },
    ...(activitiesResult.data ?? [])
      .filter((activity: any) => activity.action !== "created")
      .map((activity: any) => ({
        id: `customer-activity-${activity.id}`,
        title: activity.action === "updated" ? "Customer details updated" : "Customer activity",
        at: activity.created_at,
        kind: "customer" as const,
      })),
    ...orders.map((order: any) => ({
      id: `order-${order.id}`,
      title: `Order ${order.order_number} created`,
      detail: order.status,
      at: order.created_at,
      kind: "order" as const,
    })),
    ...(statusHistoryResult.data ?? []).map((entry: any) => ({
      id: `order-status-${entry.id}`,
      title: `Order ${orderNames.get(entry.order_id) ?? "status"} · ${entry.status}`,
      detail: entry.note || undefined,
      at: entry.created_at,
      kind: "order" as const,
    })),
    ...payments.map((payment: any) => ({
      id: `payment-${payment.id}`,
      title: "Payment recorded",
      detail: `${formatNairaMinor(payment.amount_minor)} · ${payment.method} · ${payment.status}`,
      at: payment.paid_at,
      kind: "payment" as const,
    })),
    ...profiles.map((profile: any) => ({
      id: `measurement-${profile.id}`,
      title: "Measurements recorded",
      detail: [profile.name, profile.garment_type].filter(Boolean).join(" · "),
      at: profile.taken_at,
      kind: "measurement" as const,
    })),
    ...fittings.map((fitting: any) => ({
      id: `fitting-${fitting.id}`,
      title: `Fitting ${fitting.status.toLowerCase()}`,
      detail: `${fitting.fitting_type}${fitting.order_id ? ` · Order ${orderNames.get(fitting.order_id) ?? ""}` : ""}`,
      at: fitting.scheduled_at,
      kind: "fitting" as const,
    })),
    ...notes.map((note: any) => ({
      id: `note-${note.id}`,
      title: "Customer note added",
      detail: note.content,
      at: note.created_at,
      kind: "note" as const,
    })),
    ...styleWithUrls.map((style: any) => ({
      id: `style-${style.id}`,
      title: "Style-book entry saved",
      detail: style.title,
      at: style.created_at,
      kind: "style" as const,
    })),
    ...reminders.map((reminder: any) => ({
      id: `reminder-${reminder.id}`,
      title: "Customer reminder created",
      detail: reminder.title,
      at: reminder.created_at,
      kind: "reminder" as const,
    })),
  ].sort((a, b) => new Date(b.at).valueOf() - new Date(a.at).valueOf()).slice(0, 40);

  const whatsappUrl = customer.phone ? `https://wa.me/${customer.phone.replace(/\D/g, "")}` : null;
  const completedOrders = orders.filter((order: any) => ["completed", "delivered"].includes(order.status.toLowerCase())).length;

  return (
    <AppLayout>
      <div className="page-heading customer-profile-breadcrumb">
        <div><p className="eyebrow"><Link className="crumb-link" href="/customers">Customers</Link> / PROFILE</p><h1>Customer profile</h1></div>
        <ArchiveCustomerForm customerId={customer.id} customerName={customer.full_name} />
      </div>

      <section className="card customer-profile-header">
        <div className="customer-profile-identity">
          <div className="customer-profile-avatar">
            {signedAvatar?.data?.signedUrl
              ? <Image src={signedAvatar.data.signedUrl} alt={`Photo of ${customer.full_name}`} width={80} height={80} unoptimized />
              : <span aria-hidden="true">{customerInitials(customer.full_name)}</span>}
          </div>
          <div className="customer-profile-title">
            <p className="eyebrow">CUSTOMER · {customer.customer_number}</p>
            <h1>{customer.full_name}</h1>
            <p>{customer.phone || "No phone number"}{customer.city || customer.state ? ` · ${[customer.city, customer.state].filter(Boolean).join(", ")}` : ""}</p>
            <small>Added {formatCustomerDate(customer.created_at)}</small>
          </div>
        </div>
        <div className="customer-profile-actions">
          {whatsappUrl && <a className="button button-secondary" href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /> WhatsApp</a>}
          {customer.email && <a className="button button-secondary" href={`mailto:${customer.email}`}><Mail size={15} /> Email</a>}
          <Link className="button button-primary" href={`/customers/${customer.id}/edit`}><Pencil size={15} /> Edit customer</Link>
        </div>
        <CustomerAvatarForm customerId={customer.id} />
      </section>

      <section className="customer-profile-stats" aria-label="Customer overview">
        <article className="card customer-profile-stat"><span><Scissors size={15} /> Total orders</span><b>{customer.order_count}</b></article>
        <article className="card customer-profile-stat"><span><CheckCircle2 size={15} /> Completed</span><b>{completedOrders}</b></article>
        <article className="card customer-profile-stat"><span><CircleDollarSign size={15} /> Total paid</span><b>{formatNairaMinor(customer.total_spent_minor)}</b></article>
        <article className="card customer-profile-stat"><span><ArrowDownLeft size={15} /> Outstanding</span><b className={Number(customer.outstanding_balance_minor) > 0 ? "balance-due" : "balance-clear"}>{formatNairaMinor(customer.outstanding_balance_minor)}</b></article>
      </section>

      <nav className="customer-profile-nav" aria-label="Customer profile sections">
        <a href="#measurements"><Ruler size={15} /> Measurements</a>
        <a href="#orders"><Scissors size={15} /> Orders</a>
        <a href="#payments"><CircleDollarSign size={15} /> Payments</a>
        <a href="#notes"><Pencil size={15} /> Notes</a>
        <a href="#style-book"><Shirt size={15} /> Style book</a>
        <a href="#reminders"><CalendarClock size={15} /> Reminders</a>
      </nav>

      <div className="customer-profile-grid">
        <div className="customer-profile-main">
          <section className="card customer-section" id="measurements">
            <div className="customer-section-heading"><div><p className="eyebrow">FIT HISTORY</p><h2>Measurements</h2></div><Link href={`/measurements/new?customerId=${customer.id}`} className="button button-secondary"><Plus size={14} /> Add measurements</Link></div>
            {profiles.length ? (
              <div className="measurement-profile-list">
                {profiles.map((profile: any, index: number) => {
                  const measurements = valuesByProfile.get(profile.id) ?? [];
                  return (
                    <details className="measurement-profile-entry" key={profile.id} open={index === 0}>
                      <summary><span><b>{profile.name}</b><small>{profile.garment_type || "General profile"} · {formatCustomerDate(profile.taken_at)}</small></span><span className="badge badge-neutral">{profile.unit}</span></summary>
                      {measurements.length ? (
                        <div className="measurement-value-grid">
                          {measurements.map((measurement: any) => {
                            const field = measurementFields.get(measurement.field_id);
                            return <div key={measurement.id}><span>{field?.name || "Measurement"}</span><b>{measurement.value} {measurement.unit}</b></div>;
                          })}
                        </div>
                      ) : <p className="section-empty-copy">This profile has no saved measurement values.</p>}
                      {profile.notes && <p className="measurement-profile-note">{profile.notes}</p>}
                    </details>
                  );
                })}
              </div>
            ) : <div className="section-empty"><Ruler size={18} /><p>No measurement history yet.</p><span>Record a session when you’re ready to measure this customer.</span></div>}
          </section>

          <section className="card customer-section" id="orders">
            <div className="customer-section-heading"><div><p className="eyebrow">WORK IN PROGRESS & HISTORY</p><h2>Orders</h2></div><Link href={`/orders/new?customerId=${customer.id}`} className="button button-secondary"><Plus size={14} /> Create order</Link></div>
            {orders.length ? (
              <div className="customer-history-list">
                {orders.map((order: any) => {
                  const items = orderItems.filter((item: any) => item.order_id === order.id);
                  const garmentNamesForOrder = items.map((item: any) => item.garment_id ? garmentNames.get(item.garment_id) : null).filter(Boolean);
                  const description = [...garmentNamesForOrder, ...items.map((item: any) => item.description).filter(Boolean)].join(", ");
                  return (
                    <article className="customer-history-row" key={order.id}>
                      <span className="history-icon order"><Scissors size={16} /></span>
                      <span className="customer-history-copy"><b>{order.order_number} · {description || order.fabric_description || "Custom garment"}</b><small>{formatCustomerDate(order.order_date)}{order.expected_delivery_date ? ` · Due ${formatCustomerDate(order.expected_delivery_date)}` : ""}</small></span>
                      <span className={`badge status-badge status-${statusClass(order.status)}`}>{order.status}</span>
                      <b className="customer-history-amount">{amountValue(getOrderTotalMinor(order))}</b>
                    </article>
                  );
                })}
              </div>
            ) : <div className="section-empty"><Scissors size={18} /><p>No previous orders.</p><span>New orders will appear here as work is booked.</span></div>}
          </section>

          <section className="card customer-section" id="payments">
            <div className="customer-section-heading"><div><p className="eyebrow">PAYMENT RECORDS</p><h2>Payments</h2></div><Link href={`/payments/new?customerId=${customer.id}`} className="button button-secondary"><Plus size={14} /> Record payment</Link></div>
            {payments.length ? (
              <div className="customer-history-list">
                {payments.map((payment: any) => (
                  <article className="customer-history-row" key={payment.id}>
                    <span className="history-icon payment"><CircleDollarSign size={16} /></span>
                    <span className="customer-history-copy"><b>{payment.reference || `Payment ${payment.id.slice(0, 8)}`}</b><small>{formatCustomerDate(payment.paid_at)} · {payment.method}</small></span>
                    <span className={`badge status-badge status-${statusClass(payment.status)}`}>{payment.status}</span>
                    <b className="customer-history-amount">{formatNairaMinor(payment.amount_minor)}</b>
                  </article>
                ))}
              </div>
            ) : <div className="section-empty"><CircleDollarSign size={18} /><p>No payment history.</p><span>Recorded customer payments will appear here.</span></div>}
          </section>

          <section className="card customer-section" id="notes">
            <div className="customer-section-heading"><div><p className="eyebrow">PRIVATE TO YOUR STUDIO</p><h2>Customer notes</h2></div><UserRound size={17} className="muted-icon" /></div>
            {customer.notes && <div className="legacy-customer-note"><b>Profile note</b><p>{customer.notes}</p></div>}
            {notes.length ? <div className="customer-notes-list">{notes.map((note: any) => <article key={note.id}><p>{note.content}</p><small>{formatCustomerDate(note.created_at)}</small></article>)}</div> : !customer.notes && <div className="section-empty"><Pencil size={18} /><p>No customer notes yet.</p><span>Save preferences, fitting instructions or special requests.</span></div>}
            <CustomerNoteForm customerId={customer.id} />
          </section>

          <section className="card customer-section" id="style-book">
            <div className="customer-section-heading"><div><p className="eyebrow">TAILORBOOK STYLE BOOK</p><h2>Style preferences</h2></div><Shirt size={17} className="muted-icon" /></div>
            {styleWithUrls.length ? (
              <div className="style-book-grid">
                {styleWithUrls.map((style: any) => (
                  <article className="style-book-entry" key={style.id}>
                    {style.imageUrl ? <Image src={style.imageUrl} alt={style.title} width={480} height={320} unoptimized /> : <span className="style-book-icon"><Shirt size={22} /></span>}
                    <div><span className="badge badge-neutral">{style.category}</span><h3>{style.title}</h3>{style.description && <p>{style.description}</p>}<small>{formatCustomerDate(style.created_at)}</small></div>
                  </article>
                ))}
              </div>
            ) : <div className="section-empty"><Shirt size={18} /><p>No saved styles yet.</p><span>Add garment, fabric, colour or design-reference preferences.</span></div>}
            <CustomerStyleBookForm customerId={customer.id} />
          </section>
        </div>

        <aside className="customer-profile-aside">
          <section className="card customer-section" id="reminders">
            <div className="customer-section-heading"><div><p className="eyebrow">FOLLOW THROUGH</p><h2>Reminders</h2></div><CalendarClock size={17} className="muted-icon" /></div>
            {reminders.length ? (
              <div className="customer-reminder-list">
                {reminders.map((reminder: any) => (
                  <article className={`customer-reminder ${reminder.completed_at ? "completed" : ""}`} key={reminder.id}>
                    <span className="reminder-dot" />
                    <span><b>{reminder.title}</b><small>{formatCustomerDate(reminder.due_at, { hour: "numeric", minute: "2-digit" })} · {reminder.reminder_type.replace("_", " ")}</small>{reminder.note && <small>{reminder.note}</small>}</span>
                    {!reminder.completed_at && <CompleteReminderForm customerId={customer.id} reminderId={reminder.id} />}
                  </article>
                ))}
              </div>
            ) : <div className="section-empty"><Clock3 size={18} /><p>No reminders scheduled.</p><span>Plan a fitting, follow-up or delivery reminder.</span></div>}
            <CustomerReminderForm customerId={customer.id} />
          </section>

          <section className="card customer-section">
            <div className="customer-section-heading"><div><p className="eyebrow">RECENT EVENTS</p><h2>Activity</h2></div><Clock3 size={17} className="muted-icon" /></div>
            {activities.length ? (
              <ol className="customer-timeline">
                {activities.map((activity: any) => (
                  <li className="timeline-item" key={activity.id}>
                    <span className={`timeline-marker ${activity.kind}`} />
                    <div><b>{activity.title}</b>{activity.detail && <p>{activity.detail}</p>}<small>{formatCustomerDate(activity.at, { hour: "numeric", minute: "2-digit" })}</small></div>
                  </li>
                ))}
              </ol>
            ) : <div className="section-empty"><Clock3 size={18} /><p>No activity recorded.</p><span>Customer events will appear here as they happen.</span></div>}
          </section>

          <section className="card customer-section customer-contact-card">
            <div className="customer-section-heading"><div><p className="eyebrow">CUSTOMER DETAILS</p><h2>Contact</h2></div><MapPin size={17} className="muted-icon" /></div>
            {customer.phone && <p><MessageCircle size={15} /> <a href={whatsappUrl ?? `tel:${customer.phone}`}>{customer.phone}</a></p>}
            {customer.email && <p><Mail size={15} /> <a href={`mailto:${customer.email}`}>{customer.email}</a></p>}
            {(customer.address || customer.city || customer.state) && <p><MapPin size={15} /> <span>{[customer.address, customer.city, customer.state].filter(Boolean).join(", ")}</span></p>}
            {!customer.phone && !customer.email && !customer.address && !customer.city && !customer.state && <p className="section-empty-copy">No contact details have been added.</p>}
            <small>Preferred contact: {customer.preferred_contact_method}</small>
            <small>Updated {formatCustomerDate(customer.updated_at)}</small>
          </section>
        </aside>
      </div>
    </AppLayout>
  );
}
