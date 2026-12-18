import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentWorkspace } from "@/lib/auth/workspace";

function metadataText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, supabase, businessId } = await getCurrentWorkspace();

  const [{ data: profile, error: profileError }, { data: business, error: businessError }] = await Promise.all([
    supabase.from("user_profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("businesses").select("name, onboarding_completed_at").eq("id", businessId).maybeSingle(),
  ]);
  if (profileError || businessError) {
    console.error("Could not load studio profile", { code: profileError?.code ?? businessError?.code });
    throw new Error("Your studio profile could not be loaded.");
  }
  if (!business?.onboarding_completed_at) redirect("/onboarding");

  const displayName = profile?.display_name || metadataText(user.user_metadata?.display_name) || "Studio owner";
  return <AppShell userName={displayName} businessName={business.name}>{children}</AppShell>;
}
