import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { resolveWorkspace } from "@/lib/auth/workspace";
import type { CustomerActionState } from "@/lib/customers/validation";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";

export type CustomerActionContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  businessId: string;
  userId: string;
};

export async function getCustomerActionContext(): Promise<CustomerActionContext | CustomerActionState> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    console.error("Customer action session check failed", { code: error.code });
    return { status: "error", message: "Your session could not be verified. Please sign in again." };
  }
  if (!data.user) return { status: "error", message: "Sign in before managing customers." };

  const workspace = await resolveWorkspace(supabase, data.user.id);
  if (!workspace.businessId) {
    return { status: "error", message: workspace.error ?? "Your studio workspace could not be loaded." };
  }
  return { supabase, businessId: workspace.businessId, userId: data.user.id };
}

export function isCustomerActionState(value: CustomerActionContext | CustomerActionState): value is CustomerActionState {
  return "status" in value;
}
