import { AppLayout } from "@/components/app-layout";
import { MeasurementSessionForm } from "@/components/measurement-session-form";
import { getCurrentWorkspace } from "@/lib/auth/workspace";

export default async function NewMeasurementPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>;
}) {
  const [{ supabase, businessId }, params] = await Promise.all([getCurrentWorkspace(), searchParams]);
  const [customersResult, fieldsResult] = await Promise.all([
    supabase.from("customer_directory").select("id, customer_number, full_name").eq("business_id", businessId).eq("is_archived", false).order("full_name"),
    supabase.from("measurement_field_definitions").select("id, name, category, sort_order").eq("business_id", businessId).order("category").order("sort_order"),
  ]);
  if (customersResult.error || fieldsResult.error) {
    const error = customersResult.error ?? fieldsResult.error;
    console.error("Measurement form data query failed", { code: error?.code });
    throw new Error("The measurement form could not be loaded.");
  }
  return <AppLayout><MeasurementSessionForm customers={customersResult.data ?? []} fields={fieldsResult.data ?? []} selectedCustomerId={params.customerId} /></AppLayout>;
}
