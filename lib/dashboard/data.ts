import "server-only";
import { getCurrentWorkspace } from "@/lib/auth/workspace";
import { dashboardSnapshotSchema, type DashboardPeriod } from "@/lib/dashboard/schema";

export async function getDashboardSnapshot(period: DashboardPeriod) {
  const { supabase } = await getCurrentWorkspace();
  const { data, error } = await supabase.rpc("get_dashboard_snapshot", { p_period: period });

  if (error || !data) {
    console.error("Dashboard data query failed", { code: error?.code });
    throw new Error("The studio dashboard could not be loaded.");
  }

  const result = dashboardSnapshotSchema.safeParse(data);
  if (!result.success) {
    console.error("Dashboard response did not match its contract", {
      issues: result.error.issues.map(({ code, path }) => ({ code, path })),
    });
    throw new Error("The studio dashboard returned incomplete data.");
  }
  return result.data;
}
