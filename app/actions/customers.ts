"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { resolveWorkspace } from "@/lib/auth/workspace";
import {
  customerNoteSchema,
  customerSchema,
  customerValidationState,
  reminderSchema,
  styleEntrySchema,
  type CustomerActionState,
} from "@/lib/customers/validation";
import { formDataToObject } from "@/lib/auth/validation";
import { z } from "zod";
import { customerRowsFingerprint } from "@/lib/customers/csv";
import { localDateTimeToUtc } from "@/lib/customers/time";
import { inspectCustomerImage } from "@/lib/customers/images";
import { createClient } from "@/lib/supabase/server";

type CustomerActionContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  businessId: string;
  userId: string;
};

async function getActionContext(): Promise<CustomerActionContext | CustomerActionState> {
  const supabase = await createClient();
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

export async function uploadCustomerAvatarAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const customerId = formData.get("customerId");
  const photo = formData.get("photo");
  if (typeof customerId !== "string" || !zUuid(customerId) || !(photo instanceof File)) {
    return { status: "error", message: "Choose a customer and image before uploading." };
  }
  const inspected = await inspectCustomerImage(photo);
  if (inspected.error || !inspected.image) {
    return { status: "error", message: inspected.error ?? "This image could not be uploaded." };
  }

  const context = await getActionContext();
  if (isActionState(context)) return context;

  const { data: customer, error: customerError } = await context.supabase
    .from("customers")
    .select("avatar_path")
    .eq("id", customerId)
    .eq("business_id", context.businessId)
    .eq("is_archived", false)
    .maybeSingle();
  if (customerError || !customer) {
    if (customerError) console.error("Customer photo target lookup failed", { code: customerError.code });
    return { status: "error", message: "This customer record is not available." };
  }

  const imagePath = `${context.businessId}/${customerId}/avatars/${crypto.randomUUID()}.${inspected.image.extension}`;
  const { error: uploadError } = await context.supabase.storage
    .from("customer-assets")
    .upload(imagePath, inspected.image.bytes, { contentType: inspected.image.contentType, upsert: false });
  if (uploadError) {
    console.error("Customer photo upload failed", { code: uploadError.name });
    return { status: "error", message: "We couldn’t upload this photo. Please try again." };
  }

  const { error: updateError } = await context.supabase
    .from("customers")
    .update({ avatar_path: imagePath, updated_at: new Date().toISOString() })
    .eq("id", customerId)
    .eq("business_id", context.businessId);
  if (updateError) {
    console.error("Customer photo record update failed", { code: updateError.code });
    const { error: cleanupError } = await context.supabase.storage.from("customer-assets").remove([imagePath]);
    if (cleanupError) console.error("Unattached customer photo cleanup failed", { code: cleanupError.name });
    return { status: "error", message: "The photo uploaded but could not be attached to the customer record." };
  }

  if (customer.avatar_path) {
    const { error: removeError } = await context.supabase.storage.from("customer-assets").remove([customer.avatar_path]);
    if (removeError) console.error("Previous customer photo cleanup failed", { code: removeError.name });
  }
  revalidatePath(`/customers/${customerId}`);
  return { status: "success", message: "Customer photo updated." };
}

function isActionState(value: CustomerActionContext | CustomerActionState): value is CustomerActionState {
  return "status" in value;
}

function keepFormValues(formData: FormData) {
  return Object.fromEntries(
    Array.from(formData.entries(), ([key, value]) => [key, typeof value === "string" ? value : ""]),
  );
}

async function findPotentialDuplicates(
  supabase: CustomerActionContext["supabase"],
  businessId: string,
  phone: string,
  email: string,
  exceptId?: string,
) {
  let phoneQuery = supabase
    .from("customers")
    .select("id, customer_number, full_name")
    .eq("business_id", businessId)
    .eq("phone", phone)
    .eq("is_archived", false);
  if (exceptId) phoneQuery = phoneQuery.neq("id", exceptId);

  const phonePromise = phoneQuery.limit(5);
  const emailPromise = email
    ? (() => {
        let query = supabase
          .from("customers")
          .select("id, customer_number, full_name")
          .eq("business_id", businessId)
          .ilike("email", email)
          .eq("is_archived", false);
        if (exceptId) query = query.neq("id", exceptId);
        return query.limit(5);
      })()
    : Promise.resolve({ data: [], error: null });

  const [phoneResult, emailResult] = await Promise.all([phonePromise, emailPromise]);
  const error = phoneResult.error ?? emailResult.error;
  if (error) {
    console.error("Customer duplicate check failed", { code: error.code });
    return { matches: null, error: "We couldn’t check for duplicate customers. Please try again." };
  }

  const matches = new Map<string, { id: string; customerNumber: string; fullName: string }>();
  for (const customer of [...(phoneResult.data ?? []), ...(emailResult.data ?? [])]) {
    matches.set(customer.id, {
      id: customer.id,
      customerNumber: customer.customer_number,
      fullName: customer.full_name,
    });
  }
  return { matches: [...matches.values()], error: null };
}

export async function createCustomerAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const parsed = customerSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ...customerValidationState(parsed.error), values: keepFormValues(formData) };

  const context = await getActionContext();
  if (isActionState(context)) return context;

  const duplicates = await findPotentialDuplicates(
    context.supabase,
    context.businessId,
    parsed.data.phone,
    parsed.data.email || "",
  );
  if (duplicates.error) return { status: "error", message: duplicates.error, values: keepFormValues(formData) };
  if (duplicates.matches?.length && formData.get("confirmDuplicates") !== "yes") {
    return {
      status: "warning",
      message: "A customer with a matching phone number or email already exists. Review the matches before continuing.",
      duplicateMatches: duplicates.matches,
      values: keepFormValues(formData),
    };
  }

  export async function importCustomersAction(
    _previousState: CustomerActionState,
    formData: FormData,
  ): Promise<CustomerActionState> {
    const rawRows = formData.get("rows");
    if (typeof rawRows !== "string" || rawRows.length < 2 || rawRows.length > 2_000_000) {
      return { status: "error", message: "Choose a CSV with up to 500 customer records." };
    }

    let candidateRows: unknown;
    try {
      candidateRows = JSON.parse(rawRows);
    } catch {
      return { status: "error", message: "The import preview is invalid. Select the CSV file again." };
    }

    const parsedRows = z.array(customerSchema).min(1).max(500).safeParse(candidateRows);
    if (!parsedRows.success) {
      const firstIssue = parsedRows.error.issues[0];
      const rowNumber = typeof firstIssue?.path[0] === "number" ? firstIssue.path[0] + 1 : 1;
      return { status: "error", message: `Check CSV row ${rowNumber}: ${firstIssue?.message ?? "invalid customer data"}.` };
    }

    const context = await getActionContext();
    if (isActionState(context)) return context;

    const phones = [...new Set(parsedRows.data.map((row) => row.phone))];
    const emails = [...new Set(parsedRows.data.map((row) => row.email).filter((email): email is string => Boolean(email)))];
    const fingerprint = customerRowsFingerprint(parsedRows.data);
    const [phoneResult, emailResult] = await Promise.all([
      context.supabase.from("customers").select("phone").eq("business_id", context.businessId).in("phone", phones),
      emails.length
        ? context.supabase.from("customers").select("email").eq("business_id", context.businessId).in("email", emails)
        : Promise.resolve({ data: [], error: null }),
    ]);
    const duplicateQueryError = phoneResult.error ?? emailResult.error;
    if (duplicateQueryError) {
      console.error("Customer import duplicate check failed", { code: duplicateQueryError.code });
      return { status: "error", message: "We couldn’t check imported records for duplicates." };
    }

    const existingPhones = new Set((phoneResult.data ?? []).map((customer) => customer.phone));
    const existingEmails = new Set((emailResult.data ?? []).map((customer) => customer.email?.toLowerCase()));
    const seenPhones = new Set<string>();
    const seenEmails = new Set<string>();
    const duplicateRows: number[] = [];
    parsedRows.data.forEach((row, index) => {
      const email = row.email?.toLowerCase() || "";
      if (
        existingPhones.has(row.phone)
        || (email && existingEmails.has(email))
        || seenPhones.has(row.phone)
        || (email && seenEmails.has(email))
      ) duplicateRows.push(index + 2);
      seenPhones.add(row.phone);
      if (email) seenEmails.add(email);
    });
    if (duplicateRows.length && formData.get("duplicateFingerprint") !== fingerprint) {
      return {
        status: "warning",
        message: "Some rows match existing customers or repeat within this file. Confirm to import those rows as separate customer records.",
        duplicateRows,
        values: { fingerprint },
      };
    }

    const { error } = await context.supabase.from("customers").insert(parsedRows.data.map((row) => ({
      business_id: context.businessId,
      full_name: row.fullName,
      phone: row.phone,
      email: row.email || null,
      address: row.address || null,
      state: row.state || null,
      city: row.city || null,
      notes: row.notes || null,
      preferred_contact_method: row.preferredContactMethod,
    })));
    if (error) {
      console.error("Customer CSV import failed", { code: error.code });
      return { status: "error", message: "We couldn’t import these customers. No records were added." };
    }

    revalidatePath("/customers");
    return { status: "success", message: `${parsedRows.data.length} customers imported.` };
  }

  const { data, error } = await context.supabase
    .from("customers")
    .insert({
      business_id: context.businessId,
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      address: parsed.data.address || null,
      state: parsed.data.state || null,
      city: parsed.data.city || null,
      notes: parsed.data.notes || null,
      preferred_contact_method: parsed.data.preferredContactMethod,
    })
    .select("id")
    .single();

  if (error || !data) {
    if (error) console.error("Customer creation failed", { code: error.code });
    return { status: "error", message: "We couldn’t save this customer. Please review the details and try again." };
  }

  revalidatePath("/customers");
  redirect(`/customers/${data.id}`);
}

export async function updateCustomerAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const customerId = formData.get("customerId");
  if (typeof customerId !== "string" || !zUuid(customerId)) {
    return { status: "error", message: "This customer record is invalid. Return to the directory and try again." };
  }

  const parsed = customerSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ...customerValidationState(parsed.error), values: keepFormValues(formData) };

  const context = await getActionContext();
  if (isActionState(context)) return context;

  const duplicates = await findPotentialDuplicates(
    context.supabase,
    context.businessId,
    parsed.data.phone,
    parsed.data.email || "",
    customerId,
  );
  if (duplicates.error) return { status: "error", message: duplicates.error, values: keepFormValues(formData) };
  if (duplicates.matches?.length && formData.get("confirmDuplicates") !== "yes") {
    return {
      status: "warning",
      message: "Another customer has a matching phone number or email. Save these details anyway?",
      duplicateMatches: duplicates.matches,
      values: keepFormValues(formData),
    };
  }

  const { data, error } = await context.supabase
    .from("customers")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      address: parsed.data.address || null,
      state: parsed.data.state || null,
      city: parsed.data.city || null,
      notes: parsed.data.notes || null,
      preferred_contact_method: parsed.data.preferredContactMethod,
      updated_at: new Date().toISOString(),
    })
    .eq("id", customerId)
    .eq("business_id", context.businessId)
    .eq("is_archived", false)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    if (error) console.error("Customer update failed", { code: error.code });
    return { status: "error", message: "We couldn’t update this customer. The record may no longer be available." };
  }

  revalidatePath("/customers");
  revalidatePath(`/customers/${customerId}`);
  redirect(`/customers/${customerId}`);
}

export async function addCustomerNoteAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const parsed = customerNoteSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return customerValidationState(parsed.error);

  const context = await getActionContext();
  if (isActionState(context)) return context;

  const { error } = await context.supabase.from("customer_notes").insert({
    business_id: context.businessId,
    customer_id: parsed.data.customerId,
    created_by: context.userId,
    content: parsed.data.content,
  });
  if (error) {
    console.error("Customer note creation failed", { code: error.code });
    return { status: "error", message: "We couldn’t save the note. Please try again." };
  }

  revalidatePath(`/customers/${parsed.data.customerId}`);
  return { status: "success", message: "Note saved to the customer record." };
}

export async function addCustomerReminderAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const parsed = reminderSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return customerValidationState(parsed.error);

  const context = await getActionContext();
  if (isActionState(context)) return context;

  const { data: business, error: businessError } = await context.supabase
    .from("businesses")
    .select("timezone")
    .eq("id", context.businessId)
    .maybeSingle();
  if (businessError || !business?.timezone) {
    if (businessError) console.error("Could not load studio timezone for reminder", { code: businessError.code });
    return { status: "error", message: "We couldn’t load your studio timezone. Please try again." };
  }
  const dueAt = localDateTimeToUtc(parsed.data.dueAt, business.timezone);
  if (!dueAt) {
    return { status: "error", message: "Choose a valid local date and time for this reminder.", fieldErrors: { dueAt: "Choose a valid date and time." } };
  }

  const { error } = await context.supabase.from("customer_reminders").insert({
    business_id: context.businessId,
    customer_id: parsed.data.customerId,
    created_by: context.userId,
    reminder_type: parsed.data.reminderType,
    title: parsed.data.title,
    note: parsed.data.note || null,
    due_at: dueAt,
  });
  if (error) {
    console.error("Customer reminder creation failed", { code: error.code });
    return { status: "error", message: "We couldn’t save the reminder. Please try again." };
  }

  revalidatePath(`/customers/${parsed.data.customerId}`);
  return { status: "success", message: "Reminder added." };
}

export async function completeCustomerReminderAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const reminderId = formData.get("reminderId");
  const customerId = formData.get("customerId");
  if (typeof reminderId !== "string" || !zUuid(reminderId) || typeof customerId !== "string" || !zUuid(customerId)) {
    return { status: "error", message: "This reminder is invalid. Refresh the customer record and try again." };
  }

  const context = await getActionContext();
  if (isActionState(context)) return context;

  const { error } = await context.supabase
    .from("customer_reminders")
    .update({ completed_at: new Date().toISOString() })
    .eq("id", reminderId)
    .eq("customer_id", customerId)
    .eq("business_id", context.businessId)
    .is("completed_at", null);
  if (error) {
    console.error("Customer reminder completion failed", { code: error.code });
    return { status: "error", message: "The reminder could not be completed." };
  }
  revalidatePath(`/customers/${customerId}`);
  return { status: "success", message: "Reminder completed." };
}

export async function addCustomerStyleEntryAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const parsed = styleEntrySchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return customerValidationState(parsed.error);

  const context = await getActionContext();
  if (isActionState(context)) return context;

  const photo = formData.get("photo");
  let imagePath: string | null = null;
  if (photo instanceof File && photo.size > 0) {
    const inspected = await inspectCustomerImage(photo);
    if (inspected.error || !inspected.image) {
      return { status: "error", message: inspected.error ?? "This image could not be uploaded." };
    }
    imagePath = `${context.businessId}/${parsed.data.customerId}/styles/${crypto.randomUUID()}.${inspected.image.extension}`;
    const { error: uploadError } = await context.supabase.storage
      .from("customer-assets")
      .upload(imagePath, inspected.image.bytes, { contentType: inspected.image.contentType, upsert: false });
    if (uploadError) {
      console.error("Customer style photo upload failed", { code: uploadError.name });
      return { status: "error", message: "We couldn’t upload this reference image. Please try again." };
    }
  }

  const { error } = await context.supabase.from("customer_style_entries").insert({
    business_id: context.businessId,
    customer_id: parsed.data.customerId,
    created_by: context.userId,
    category: parsed.data.category,
    title: parsed.data.title,
    description: parsed.data.description || null,
    image_path: imagePath,
  });
  if (error) {
    console.error("Customer style entry creation failed", { code: error.code });
    if (imagePath) {
      const { error: cleanupError } = await context.supabase.storage.from("customer-assets").remove([imagePath]);
      if (cleanupError) console.error("Unattached customer style photo cleanup failed", { code: cleanupError.name });
    }
    return { status: "error", message: "We couldn’t save this style-book entry. Please try again." };
  }

  revalidatePath(`/customers/${parsed.data.customerId}`);
  return { status: "success", message: "Style-book entry saved." };
}

export async function archiveCustomerAction(formData: FormData) {
  const customerId = formData.get("customerId");
  if (typeof customerId !== "string" || !zUuid(customerId)) {
    throw new Error("This customer record is invalid.");
  }

  const context = await getActionContext();
  if (isActionState(context)) throw new Error(context.message);

  const { data, error } = await context.supabase
    .from("customers")
    .update({ is_archived: true, updated_at: new Date().toISOString() })
    .eq("id", customerId)
    .eq("business_id", context.businessId)
    .eq("is_archived", false)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("Customer archival failed", { code: error.code });
    throw new Error("This customer could not be archived.");
  }
  revalidatePath("/customers");
  redirect("/customers");
}

function zUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
