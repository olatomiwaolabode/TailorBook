import Link from "next/link";
import { redirect } from "next/navigation";
import { AppLayout } from "@/components/app-layout";
import { AccountSettingsForm } from "@/components/auth/account-settings-form";
import { Building2, KeyRound, LockKeyhole } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { createReadOnlyClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const user = await requireUser();
  const supabase = await createReadOnlyClient();
  const { data: membership, error: membershipError } = await supabase
    .from("business_memberships")
    .select("business_id, role_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (membershipError) {
    console.error("Could not load settings membership", { code: membershipError.code });
    throw new Error("Your studio workspace could not be loaded.");
  }
  if (!membership?.business_id) throw new Error("Your account is not linked to an active studio workspace.");

  const [{ data: business, error: businessError }, { data: profile, error: profileError }, { data: role, error: roleError }] = await Promise.all([
    supabase.from("businesses").select("name, owner_name, phone, address, city, state, category, measurement_unit").eq("id", membership.business_id).maybeSingle(),
    supabase.from("user_profiles").select("display_name, phone").eq("id", user.id).maybeSingle(),
    supabase.from("roles").select("name").eq("id", membership.role_id).eq("business_id", membership.business_id).maybeSingle(),
  ]);
  if (businessError || profileError || roleError) {
    console.error("Could not load settings profile", { code: businessError?.code ?? profileError?.code ?? roleError?.code });
    throw new Error("Your studio settings could not be loaded.");
  }
  if (!business) redirect("/onboarding");

  const measurementUnit = business.measurement_unit === "cm" ? "cm" : "in";
  const isOwner = role?.name === "Owner";

  return (
    <AppLayout>
      <div className="page-heading"><div><p className="eyebrow">MAKE IT YOURS</p><h1>Studio settings</h1></div></div>
      <section className="settings-layout">
        <aside className="settings-nav card" aria-label="Settings sections">
          <a className="settings-nav-item active" href="#business"><Building2 size={16} /> Business profile</a>
          <a className="settings-nav-item" href="#security"><LockKeyhole size={16} /> Account security</a>
        </aside>
        <div className="settings-sections">
          {isOwner ? (
            <AccountSettingsForm
              email={user.email ?? ""}
              initialValues={{
                businessName: business.name,
                ownerName: profile?.display_name || business.owner_name,
                phone: profile?.phone || business.phone || "",
                address: business.address || "",
                city: business.city || "",
                state: business.state || "",
                category: business.category || "",
                measurementUnit,
              }}
            />
          ) : (
            <section className="card form-section" id="business">
              <div className="form-section-heading"><div><h2>Business profile</h2><p>Only the studio owner can change workspace settings.</p></div></div>
              <dl className="settings-details">
                <div><dt>Business</dt><dd>{business.name}</dd></div>
                <div><dt>Owner</dt><dd>{business.owner_name}</dd></div>
                <div><dt>Contact</dt><dd>{business.phone || "Not provided"}</dd></div>
                <div><dt>Location</dt><dd>{[business.city, business.state].filter(Boolean).join(", ") || "Not provided"}</dd></div>
                <div><dt>Measurement unit</dt><dd>{measurementUnit === "cm" ? "Centimetres" : "Inches"}</dd></div>
              </dl>
            </section>
          )}
          <section className="card form-section" id="security">
            <div className="form-section-heading"><div><h2>Account security</h2><p>Manage your sign-in credentials and active session.</p></div><LockKeyhole size={17} className="muted-icon" /></div>
            <div className="security-row">
              <span className="security-icon"><KeyRound size={17} /></span>
              <span><b>Password</b><small>Recovery link sent to your verified account email.</small></span>
              <Link className="button button-secondary" href="/forgot-password">Reset password</Link>
            </div>
          </section>
          <p className="settings-footnote">Account deletion and data-retention controls are not enabled until workspace ownership and retention rules are defined.</p>
        </div>
      </section>
    </AppLayout>
  );
}
