import { redirect } from "next/navigation";
import { createReadOnlyClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createReadOnlyClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    console.error("Server-side session verification failed", { code: error.code });
    throw new Error("Authentication is temporarily unavailable. Please try again.");
  }
  if (!data.user) redirect("/login");
  if (!data.user.email_confirmed_at) redirect("/verify-email");

  return data.user;
}
