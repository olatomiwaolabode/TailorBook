import { notFound } from "next/navigation";
import { AppLayout } from "@/components/app-layout";
import { CustomerForm } from "@/components/customers/customer-form";
import { getCurrentWorkspace } from "@/lib/auth/workspace";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  const { supabase, businessId } = await getCurrentWorkspace();
  const { data: customer, error } = await supabase
    .from("customer_directory")
    .select("id, full_name, phone, email, address, state, city, notes, preferred_contact_method, is_archived")
    .eq("id", customerId)
    .eq("business_id", businessId)
    .eq("is_archived", false)
    .maybeSingle();

  if (error) {
    console.error("Customer edit form query failed", { code: error.code });
    throw new Error("This customer could not be loaded for editing.");
  }
  if (!customer) notFound();

  const preferredContactMethod = ["whatsapp", "phone", "email"].includes(customer.preferred_contact_method)
    ? customer.preferred_contact_method as "whatsapp" | "phone" | "email"
    : "whatsapp";

  return (
    <AppLayout>
      <div className="page-heading"><div><p className="eyebrow">CUSTOMER PROFILE</p><h1>Edit customer</h1></div></div>
      <div className="form-layout">
        <CustomerForm
          customerId={customer.id}
          initialValues={{
            fullName: customer.full_name,
            phone: customer.phone || "",
            email: customer.email || "",
            address: customer.address || "",
            state: customer.state || "",
            city: customer.city || "",
            notes: customer.notes || "",
            preferredContactMethod,
          }}
        />
      </div>
    </AppLayout>
  );
}
