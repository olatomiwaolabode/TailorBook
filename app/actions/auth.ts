"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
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
import { safeNextPath } from "@/lib/auth/redirects";
import { auth } from "@/lib/auth/server";
import { createClient } from "@/lib/neon/client";
import { requireUser } from "@/lib/auth/session";

async function getOwnerBusinessId(userId: string) {
  const db = createClient();
  const membership = await db.from("business_memberships").select("business_id, role_id").eq("user_id", userId).eq("is_active", true).maybeSingle();
  if (membership.error) return { error: "We couldn’t load your studio. Please try again.", businessId: null };
  if (!membership.data?.business_id) return { error: "Your studio workspace is not available.", businessId: null };
  const role = await db.from("roles").select("name").eq("id", membership.data.role_id).eq("business_id", membership.data.business_id).maybeSingle();
  if (role.error) return { error: "We couldn’t verify your studio permissions.", businessId: null };
  if (role.data?.name !== "Owner") return { error: "Only the studio owner can update onboarding and business settings.", businessId: null };
  return { error: null, businessId: membership.data.business_id };
}

export async function registerAction(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = registrationSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);
  let redirectPath = "/verify-email?sent=1";
  try {
    const result = await auth.api.signUpEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
        name: parsed.data.fullName,
        callbackURL: "/onboarding",
      },
      headers: await headers(),
    });
    const userId = result.user?.id;
    if (!userId) return { status: "error", message: "We couldn’t complete registration. Check your details or try signing in." };

    const db = createClient();
    const profile = await db.from("user_profiles").insert({
      id: userId,
      display_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
    });
    if (profile.error) {
      console.error("Registration profile creation failed", { code: profile.error.code });
      return { status: "error", message: "Your account was created, but its profile could not be set up. Please contact support." };
    }
    const business = await db.from("businesses").insert({
      name: parsed.data.businessName,
      owner_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      email: parsed.data.email,
    }).single();
    if (business.error || !business.data) {
      console.error("Registration workspace creation failed", { code: business.error?.code ?? "missing_business" });
      return { status: "error", message: "Your account was created, but the studio workspace could not be provisioned. Please contact support." };
    }
    const role = await db.from("roles").insert({
      business_id: business.data.id,
      name: "Owner",
      permissions: { owner: true },
    }).single();
    if (role.error || !role.data) {
      console.error("Registration owner role creation failed", { code: role.error?.code ?? "missing_role" });
      return { status: "error", message: "Your account was created, but studio permissions could not be set up. Please contact support." };
    }
    const membership = await db.from("business_memberships").insert({
      business_id: business.data.id,
      user_id: userId,
      role_id: role.data.id,
      is_active: true,
    });
    if (membership.error) {
      console.error("Registration membership creation failed", { code: membership.error.code });
      return { status: "error", message: "Your account was created, but the studio membership could not be set up. Please contact support." };
    }

    if (result.user.emailVerified) redirectPath = "/onboarding";
  } catch (error) {
    console.error("Better Auth registration failed", { error });
    return { status: "error", message: "We couldn’t complete registration. Check your details or try signing in." };
  }
  redirect(redirectPath);
}

export async function loginAction(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);
  try {
    await auth.api.signInEmail({
      body: { email: parsed.data.email, password: parsed.data.password },
      headers: await headers(),
    });
  } catch (error) {
    console.error("Better Auth sign-in failed", { error });
    return { status: "error", message: "We couldn’t sign you in. Check your details and email verification, then try again." };
  }
  redirect(safeNextPath(parsed.data.next));
}

export async function resendVerificationAction(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);
  try {
    await auth.api.sendVerificationEmail({
      body: { email: parsed.data.email, callbackURL: "/onboarding" },
      headers: await headers(),
    });
  } catch (error) {
    console.error("Verification resend failed", { error });
  }
  return { status: "success", message: "If an account matches this address, a verification email is on its way." };
}

export async function requestPasswordResetAction(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);
  await auth.api.requestPasswordReset({
    body: { email: parsed.data.email, redirectTo: "/reset-password" },
    headers: await headers(),
  }).catch((error) => console.error("Password reset request failed", { error }));
  return { status: "success", message: "If an account matches that address, you’ll receive a password reset email shortly." };
}

export async function updatePasswordAction(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);
  try {
    await requireUser();
    await auth.api.changePassword({
      body: { newPassword: parsed.data.password, currentPassword: "", revokeOtherSessions: true },
      headers: await headers(),
    });
  } catch (error) {
    console.error("Password update failed", { error });
    return { status: "error", message: "Your reset session is invalid or expired. Request a new reset link." };
  }
  redirect("/login?passwordUpdated=1");
}

export async function completeOnboardingAction(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = onboardingSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);
  const user = await requireUser();
  const membership = await getOwnerBusinessId(user.id);
  if (!membership.businessId) return { status: "error", message: membership.error ?? "Your studio workspace could not be found." };
  const db = createClient();
  const profile = await db.from("user_profiles").update({ display_name: parsed.data.ownerName, phone: parsed.data.phone || null }).eq("id", user.id);
  if (profile.error) return { status: "error", message: "We couldn’t save your account details. Please try again." };
  const business = await db.from("businesses").update({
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
  }).eq("id", membership.businessId);
  if (business.error) return { status: "error", message: "We couldn’t save your studio details. Please try again." };
  revalidatePath("/settings");
  redirect("/dashboard");
}

export async function updateAccountSettingsAction(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = onboardingSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationState(parsed.error);
  const user = await requireUser();
  const membership = await getOwnerBusinessId(user.id);
  if (!membership.businessId) return { status: "error", message: membership.error ?? "Your studio workspace could not be found." };
  const db = createClient();
  await db.from("user_profiles").update({ display_name: parsed.data.ownerName, phone: parsed.data.phone || null }).eq("id", user.id);
  const business = await db.from("businesses").update({
    name: parsed.data.businessName,
    owner_name: parsed.data.ownerName,
    phone: parsed.data.phone || null,
    address: parsed.data.address || null,
    state: parsed.data.state || null,
    city: parsed.data.city || null,
    category: parsed.data.category || null,
    measurement_unit: parsed.data.measurementUnit,
  }).eq("id", membership.businessId);
  if (business.error) return { status: "error", message: "Your account profile was saved, but studio settings were not." };
  revalidatePath("/settings");
  return { status: "success", message: "Account and studio settings saved." };
}

export async function signOutAction(_previousState: AuthFormState, _formData: FormData): Promise<AuthFormState> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
