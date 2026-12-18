"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  emailSchema,
  emptyAuthFormState,
  formDataToObject,
  onboardingSchema,
  registrationSchema,
  resetPasswordSchema,
  signInSchema,
  validationState,
  type AuthFormState,
} from "@/lib/auth/validation";
import { getAuthCallbackUrl } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const genericRegistrationError = "We couldn’t complete registration. Check your details or try signing in.";

function safeNextPath(value: string | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }

  const parsed = new URL(value, "https://local.invalid");
  if (parsed.origin !== "https://local.invalid" || parsed.pathname.startsWith("/auth/")) {
    return "/dashboard";
  }

  return `${parsed.pathname}${parsed.search}`;
}

async function getOwnerBusinessId(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("business_memberships")
    .select("business_id, role_id")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("Could not resolve account business membership", { code: error.code });
    return { error: "We couldn’t load your studio. Please try again.", businessId: null };
  }
  if (!data?.business_id) {
    return { error: "Your studio workspace is not available. Contact support before continuing.", businessId: null };
  }
  const { data: role, error: roleError } = await supabase
    .from("roles")
    .select("name")
    .eq("id", data.role_id)
    .eq("business_id", data.business_id)
    .maybeSingle();
  if (roleError) {
    console.error("Could not verify studio owner role", { code: roleError.code });
    return { error: "We couldn’t verify your studio permissions. Please try again.", businessId: null };
  }
  if (role?.name !== "Owner") {
    return { error: "Only the studio owner can update onboarding and business settings.", businessId: null };
  }
  return { error: null, businessId: data.business_id };
}

export async function registerAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = registrationSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);

  const { fullName, businessName, email, password, phone } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: fullName,
        business_name: businessName,
        phone: phone || null,
      },
      emailRedirectTo: getAuthCallbackUrl("/onboarding"),
    },
  });

  if (error || !data.user) {
    if (error) console.error("Supabase registration failed", { code: error.code });
    return { status: "error", message: genericRegistrationError };
  }

  if (data.session || data.user.email_confirmed_at) redirect("/onboarding");
  redirect("/verify-email?sent=1");
}

export async function loginAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user || !data.session) {
    if (error) console.error("Supabase sign-in failed", { code: error.code });
    return { status: "error", message: "We couldn’t sign you in. Check your details and email verification, then try again." };
  }

  redirect(safeNextPath(parsed.data.next));
}

export async function resendVerificationAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: getAuthCallbackUrl("/onboarding") },
  });

  if (error) {
    console.error("Supabase verification resend failed", { code: error.code });
    return { status: "error", message: "We couldn’t send a verification email right now. Please try again later." };
  }

  return {
    status: "success",
    message: "If this address has a pending registration, a verification email is on its way.",
  };
}

export async function requestPasswordResetAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: getAuthCallbackUrl("/reset-password"),
  });

  if (error) {
    console.error("Supabase password recovery request failed", { code: error.code });
    return { status: "error", message: "We couldn’t send a recovery email right now. Please try again later." };
  }

  return {
    status: "success",
    message: "If an account matches that address, you’ll receive a password reset email shortly.",
  };
}

export async function updatePasswordAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    if (userError) console.error("Password update session check failed", { code: userError.code });
    return { status: "error", message: "Your reset session is invalid or expired. Request a new reset email." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("Supabase password update failed", { code: error.code });
    return { status: "error", message: "We couldn’t update your password. Request a new reset link and try again." };
  }

  const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
  if (signOutError) {
    console.error("Session revocation after password update failed", { code: signOutError.code });
    return { status: "error", message: "Your password was changed, but other sessions could not be revoked. Please sign out of your devices." };
  }

  redirect("/login?passwordUpdated=1");
}

export async function completeOnboardingAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = onboardingSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { status: "error", message: "Your session has expired. Sign in again to continue." };
  }

  const { error: membershipError, businessId } = await getOwnerBusinessId(userData.user.id);
  if (!businessId || membershipError) {
    return { status: "error", message: membershipError ?? "Your studio workspace could not be found." };
  }

  const { error: profileError } = await supabase
    .from("user_profiles")
    .update({ display_name: parsed.data.ownerName, phone: parsed.data.phone || null })
    .eq("id", userData.user.id);
  if (profileError) {
    console.error("Onboarding profile update failed", { code: profileError.code });
    return { status: "error", message: "We couldn’t save your account details. Please try again." };
  }

  const { error } = await supabase
    .from("businesses")
    .update({
      name: parsed.data.businessName,
      owner_name: parsed.data.ownerName,
      phone: parsed.data.phone || null,
      address: parsed.data.address || null,
      state: parsed.data.state || null,
      city: parsed.data.city || null,
      category: parsed.data.category || null,
      currency: "NGN",
      measurement_unit: parsed.data.measurementUnit,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", businessId);

  if (error) {
    console.error("Business onboarding update failed", { code: error.code });
    return { status: "error", message: "We couldn’t save your studio details. Please try again." };
  }

  revalidatePath("/settings");
  redirect("/dashboard");
}

export async function updateAccountSettingsAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = onboardingSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { status: "error", message: "Your session has expired. Sign in again to continue." };
  }

  const { error: membershipError, businessId } = await getOwnerBusinessId(userData.user.id);
  if (!businessId || membershipError) {
    return { status: "error", message: membershipError ?? "Your studio workspace could not be found." };
  }

  const { error: profileError } = await supabase
    .from("user_profiles")
    .update({ display_name: parsed.data.ownerName, phone: parsed.data.phone || null })
    .eq("id", userData.user.id);
  if (profileError) {
    console.error("Account profile update failed", { code: profileError.code });
    return { status: "error", message: "We couldn’t update your account profile. Please try again." };
  }

  const { error: businessError } = await supabase
    .from("businesses")
    .update({
      name: parsed.data.businessName,
      owner_name: parsed.data.ownerName,
      phone: parsed.data.phone || null,
      address: parsed.data.address || null,
      state: parsed.data.state || null,
      city: parsed.data.city || null,
      category: parsed.data.category || null,
      currency: "NGN",
      measurement_unit: parsed.data.measurementUnit,
    })
    .eq("id", businessId);

  if (businessError) {
    console.error("Business settings update failed", { code: businessError.code });
    return { status: "error", message: "Your account profile was saved, but studio settings were not. Please retry the studio settings." };
  }

  revalidatePath("/settings");
  return { status: "success", message: "Account and studio settings saved." };
}

export async function signOutAction(
  _previousState: AuthFormState,
  _formData: FormData,
): Promise<AuthFormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (error) {
    console.error("Supabase global sign-out failed", { code: error.code });
    return { ...emptyAuthFormState, status: "error", message: "We couldn’t revoke your sessions. Please try again." };
  }
  redirect("/login");
}
