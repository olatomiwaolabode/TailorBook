import "server-only";
import { createReadOnlyClient } from "@/lib/neon/client";
import { resolveWorkspace } from "@/lib/auth/workspace";
import type { CustomerActionState } from "@/lib/customers/validation";
import { requireUser } from "@/lib/auth/session";

export type CustomerActionContext = {
  supabase: Awaited<ReturnType<typeof createReadOnlyClient>>;
  businessId: string;
  userId: string;
};

export async function getCustomerActionContext(): Promise<CustomerActionContext | CustomerActionState> {
  let user;
  try {
    user = await requireUser();
  } catch {
    return { status: "error", message: "Sign in before managing customers." };
  }
  const supabase = await createReadOnlyClient();
  const workspace = await resolveWorkspace(supabase, user.id);
  if (!workspace.businessId) {
    return { status: "error", message: workspace.error ?? "Your studio workspace could not be loaded." };
  }
  return { supabase, businessId: workspace.businessId, userId: user.id };
}

export function isCustomerActionState(value: CustomerActionContext | CustomerActionState): value is CustomerActionState {
  return "status" in value;
}
