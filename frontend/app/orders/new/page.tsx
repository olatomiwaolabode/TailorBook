import { AppLayout } from "@/components/app-layout";
import Link from "next/link";
import { ChevronRight, Scissors } from "lucide-react";
import { OrderForm } from "@/components/orders/order-form";
import { getCurrentWorkspace } from "@/lib/auth/workspace";

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>;
}) {
  const [{ supabase, businessId }, params] = await Promise.all([getCurrentWorkspace(), searchParams]);
  const { data: customers, error } = await supabase
    .from("customer_directory")
    .select("id, customer_number, full_name")
    .eq("business_id", businessId)
    .eq("is_archived", false)
    .order("full_name");
  if (error) {
    console.error("New order customer list query failed", { code: error.code });
    throw new Error("The customer list could not be loaded.");
  }

  return (
    <AppLayout>
      <div className="page-heading"><div><p className="eyebrow"><Link href="/orders" className="crumb-link">Orders</Link><ChevronRight size={12} /> NEW ORDER</p><h1>Start a new order</h1></div><span className="order-step"><Scissors size={15} /> DETAILS</span></div>
      <div className="form-layout">
        <OrderForm customers={customers ?? []} selectedCustomerId={params.customerId} />
        <aside className="card form-aside"><span className="aside-icon"><Scissors size={17} /></span><h2>Made to measure. Made to matter.</h2><p>A good order brings the garment, customer, delivery date and payment plan together in one clear record.</p><div className="aside-rule" /><span className="aside-footnote">The customer’s measurements can be linked after this order is created.</span></aside>
      </div>
    </AppLayout>
  );
}
