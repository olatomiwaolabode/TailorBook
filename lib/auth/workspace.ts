import type { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";
import { createReadOnlyClient } from "@/lib/supabase/server";

type WorkspaceClient = Awaited<ReturnType<typeof createClient>>;

export async function resolveWorkspace(supabase: WorkspaceClient, userId: string) {
  const { data, error } = await supabase
    .from("business_memberships")
    .select("business_id")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("Could not resolve active workspace", { code: error.code });
    return { businessId: null, error: "Your studio workspace could not be loaded." };
  }
  if (!data?.business_id) {
    return { businessId: null, error: "Your account is not linked to an active studio workspace." };
  }
  return { businessId: data.business_id, error: null };
}

export async function getCurrentWorkspace() {
  const user = await requireUser();
  const supabase = await createReadOnlyClient();
  const workspace = await resolveWorkspace(supabase, user.id);
  if (!workspace.businessId) {
    throw new Error(workspace.error ?? "Your studio workspace could not be loaded.");
  }
  return { user, supabase, businessId: workspace.businessId };
}
