import { redirect } from "next/navigation";
import { AuthLayout } from "@/components/auth/auth-layout";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { requireUser } from "@/lib/auth/session";
import { createReadOnlyClient } from "@/lib/supabase/server";

function metadataText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function OnboardingPage() {
  const user = await requireUser();
  const supabase = await createReadOnlyClient();
  const { data: membership, error: membershipError } = await supabase
    .from("business_memberships")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (membershipError) {
    console.error("Could not load onboarding membership", { code: membershipError.code });
    throw new Error("Your studio workspace could not be loaded.");
  }
  if (!membership?.business_id) throw new Error("Your account is not linked to an active studio workspace.");

  const [{ data: business, error: businessError }, { data: profile, error: profileError }] = await Promise.all([
    supabase.from("businesses").select("name, onboarding_completed_at, owner_name, phone").eq("id", membership.business_id).maybeSingle(),
    supabase.from("user_profiles").select("display_name, phone").eq("id", user.id).maybeSingle(),
  ]);
  if (businessError || profileError) {
    console.error("Could not load onboarding details", { code: businessError?.code ?? profileError?.code });
    throw new Error("Your studio details could not be loaded.");
  }
  if (business?.onboarding_completed_at) redirect("/dashboard");

  return (
    <AuthLayout>
      <OnboardingForm initialValues={{
        businessName: business?.name || metadataText(user.user_metadata?.business_name),
        ownerName: profile?.display_name || business?.owner_name || metadataText(user.user_metadata?.display_name),
        phone: profile?.phone || business?.phone || metadataText(user.user_metadata?.phone),
      }} />
    </AuthLayout>
  );
}
