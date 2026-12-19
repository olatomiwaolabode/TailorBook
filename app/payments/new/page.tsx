import { AppLayout } from "@/components/app-layout";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PaymentForm } from "@/components/payments/payment-form";
import { getCurrentWorkspace } from "@/lib/auth/workspace";

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>;
}) {
  const [{ supabase, businessId }, params] = await Promise.all([getCurrentWorkspace(), searchParams]);
  const { data: customers, error: customerError } = await supabase
    .from("customer_directory")
    .select("id, customer_number, full_name")
    .eq("business_id", businessId)
    .eq("is_archived", false)
    .order("full_name");
  if (customerError) {
    console.error("New payment customer list query failed", { code: customerError.code });
    throw new Error("The customer list could not be loaded.");
  }
  const customerIds = (customers ?? []).map((customer: any) => customer.id);
  const [ordersResult, businessResult] = await Promise.all([
    customerIds.length
      ? supabase.from("orders").select("id, order_number, customer_id").eq("business_id", businessId).in("customer_id", customerIds).order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    supabase.from("businesses").select("timezone").eq("id", businessId).maybeSingle(),
  ]);
  if (ordersResult.error || businessResult.error || !businessResult.data) {
    const error = ordersResult.error ?? businessResult.error;
    if (error) console.error("New payment form data query failed", { code: error.code });
    throw new Error("The payment form could not be loaded.");
  }
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: businessResult.data.timezone }).format(new Date());

  return (
    <AppLayout>
      <div className="page-heading"><div><p className="eyebrow"><Link href="/payments" className="crumb-link">Payments</Link><ChevronRight size={12} /> NEW RECORD</p><h1>Record a payment</h1></div></div>
      <PaymentForm customers={customers ?? []} orders={ordersResult.data ?? []} selectedCustomerId={params.customerId} today={today} />
    </AppLayout>
  );
}
