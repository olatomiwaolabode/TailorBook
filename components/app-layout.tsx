import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth/session";
import { createReadOnlyClient } from "@/lib/supabase/server";

function metadataText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const supabase = await createReadOnlyClient();
  const { data: membership, error: membershipError } = await supabase
    .from("business_memberships")
    .select("business_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (membershipError) {
    console.error("Could not load active workspace membership", { code: membershipError.code });
    throw new Error("Your studio workspace could not be loaded.");
  }
  if (!membership?.business_id) throw new Error("Your account is not linked to an active studio workspace.");

  const [{ data: profile, error: profileError }, { data: business, error: businessError }] = await Promise.all([
    supabase.from("user_profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("businesses").select("name, onboarding_completed_at").eq("id", membership.business_id).maybeSingle(),
  ]);
  if (profileError || businessError) {
    console.error("Could not load studio profile", { code: profileError?.code ?? businessError?.code });
    throw new Error("Your studio profile could not be loaded.");
  }
  if (!business?.onboarding_completed_at) redirect("/onboarding");

  const displayName = profile?.display_name || metadataText(user.user_metadata?.display_name) || "Studio owner";
  return <AppShell userName={displayName} businessName={business.name} email={user.email ?? ""}>{children}</AppShell>;
}
