"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCustomerActionContext, isCustomerActionState } from "@/lib/customers/server";
import { customerValidationState, type CustomerActionState } from "@/lib/customers/validation";
import { localDateTimeToUtc } from "@/lib/customers/time";
import { parseNairaToMinor } from "@/lib/money";

const orderSchema = z.object({
  customerId: z.uuid("Select an active customer."),
  description: z.string().trim().min(1, "Enter a garment or service description.").max(240),
  quantity: z.coerce.number().int().min(1).max(1000),
  unitPrice: z.string().trim().min(1, "Enter the unit price."),
  expectedDeliveryDate: z.union([z.literal(""), z.iso.date()]),
  fabricDescription: z.string().trim().max(1000),
  specialInstructions: z.string().trim().max(2000),
  deposit: z.string().trim(),
  paymentMethod: z.enum(["Bank transfer", "Cash", "POS", "Card", "Other"]),
});

const paymentSchema = z.object({
  customerId: z.uuid("Select an active customer."),
  orderId: z.union([z.literal(""), z.uuid()]),
  amount: z.string().trim().min(1, "Enter the amount received."),
  method: z.enum(["Bank transfer", "Cash", "POS", "Card", "Other"]),
  reference: z.string().trim().max(120),
  paidAt: z.union([z.literal(""), z.iso.date()]),
});

const measurementSchema = z.object({
  customerId: z.uuid("Select an active customer."),
  name: z.string().trim().min(1, "Name this measurement profile.").max(120),
  garmentType: z.string().trim().max(120),
  unit: z.enum(["in", "cm"]),
  notes: z.string().trim().max(2000),
});

function getValues(formData: FormData) {
  return Object.fromEntries(
    Array.from(formData.entries(), ([key, value]) => [key, typeof value === "string" ? value : ""]),
  );
}

function workflowError(message: string, fieldErrors?: Record<string, string>, values?: Record<string, string>): CustomerActionState {
  return { status: "error", message, ...(fieldErrors ? { fieldErrors } : {}), ...(values ? { values } : {}) };
}

export async function createCustomerOrderAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const values = getValues(formData);
  const parsed = orderSchema.safeParse(values);
  if (!parsed.success) return { ...customerValidationState(parsed.error), values };

  const unitPriceMinor = parseNairaToMinor(parsed.data.unitPrice);
  const depositMinor = parseNairaToMinor(parsed.data.deposit || "0");
  if (unitPriceMinor === null) return workflowError("Enter a valid non-negative price with up to two decimal places.", { unitPrice: "Enter a valid amount." }, values);
  if (depositMinor === null) return workflowError("Enter a valid non-negative deposit with up to two decimal places.", { deposit: "Enter a valid amount." }, values);
  if (BigInt(depositMinor) > BigInt(unitPriceMinor) * BigInt(parsed.data.quantity)) {
    return workflowError("The deposit cannot be greater than the order total.", { deposit: "Reduce the deposit or increase the order total." }, values);
  }

  const context = await getCustomerActionContext();
  if (isCustomerActionState(context)) return context;

  const { data: orderId, error } = await context.supabase.rpc("create_customer_order", {
    p_business_id: context.businessId,
    p_created_by: context.userId,
    p_customer_id: parsed.data.customerId,
    p_description: parsed.data.description,
    p_quantity: parsed.data.quantity,
    p_unit_price_minor: unitPriceMinor,
    p_expected_delivery_date: parsed.data.expectedDeliveryDate || null,
    p_fabric_description: parsed.data.fabricDescription,
    p_special_instructions: parsed.data.specialInstructions,
    p_deposit_minor: depositMinor,
    p_payment_method: parsed.data.paymentMethod,
  });
  if (error || !orderId) {
    console.error("Customer order creation failed", { code: error?.code });
    return workflowError("The order could not be saved. Confirm the customer is active and try again.", undefined, values);
  }

  revalidatePath("/orders");
  revalidatePath("/payments");
  revalidatePath("/dashboard");
  revalidatePath(`/customers/${parsed.data.customerId}`);
  redirect(`/customers/${parsed.data.customerId}#orders`);
}

export async function createMeasurementSessionAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const values = getValues(formData);
  const parsed = measurementSchema.safeParse(values);
  if (!parsed.success) return { ...customerValidationState(parsed.error), values };

  const measurements: Array<{ fieldId: string; value: number }> = [];
  const fieldErrors: Record<string, string> = {};
  for (const [key, rawValue] of formData.entries()) {
    const match = /^measurement_([0-9a-f-]{36})$/i.exec(key);
    if (!match || typeof rawValue !== "string" || rawValue.trim() === "") continue;
    const fieldId = match[1];
    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(rawValue.trim())) {
      fieldErrors[key] = "Enter a non-negative value with up to two decimal places.";
      continue;
    }
    const value = Number(rawValue);
    if (!Number.isFinite(value) || value > 99_999_999.99) {
      fieldErrors[key] = "This measurement is outside the allowed range.";
      continue;
    }
    measurements.push({ fieldId, value });
  }
  if (Object.keys(fieldErrors).length) {
    return workflowError("Review the highlighted measurements.", fieldErrors, values);
  }
  if (measurements.length === 0) {
    return workflowError("Enter at least one measurement before saving.", { measurements: "Add at least one measurement." }, values);
  }

  const context = await getCustomerActionContext();
  if (isCustomerActionState(context)) return context;

  const { data: profileId, error } = await context.supabase.rpc("create_measurement_session", {
    p_business_id: context.businessId,
    p_created_by: context.userId,
    p_customer_id: parsed.data.customerId,
    p_name: parsed.data.name,
    p_garment_type: parsed.data.garmentType,
    p_unit: parsed.data.unit,
    p_notes: parsed.data.notes,
    p_measurements: measurements,
  });
  if (error || !profileId) {
    console.error("Measurement session creation failed", { code: error?.code });
    return workflowError("The measurement session could not be saved. Confirm the customer and measurement fields are available.", undefined, values);
  }

  revalidatePath("/measurements");
  revalidatePath("/dashboard");
  revalidatePath(`/customers/${parsed.data.customerId}`);
  redirect(`/customers/${parsed.data.customerId}#measurements`);
}

export async function createPaymentAction(
  _previousState: CustomerActionState,
  formData: FormData,
): Promise<CustomerActionState> {
  const values = getValues(formData);
  const parsed = paymentSchema.safeParse(values);
  if (!parsed.success) return { ...customerValidationState(parsed.error), values };

  const amountMinor = parseNairaToMinor(parsed.data.amount);
  if (amountMinor === null || BigInt(amountMinor) <= BigInt(0)) {
    return workflowError("Enter a valid payment greater than zero.", { amount: "Enter an amount greater than zero." }, values);
  }

  const context = await getCustomerActionContext();
  if (isCustomerActionState(context)) return context;

  const { data: customer, error: customerError } = await context.supabase
    .from("customers")
    .select("id")
    .eq("id", parsed.data.customerId)
    .eq("business_id", context.businessId)
    .eq("is_archived", false)
    .maybeSingle();
  if (customerError || !customer) {
    if (customerError) console.error("Payment customer lookup failed", { code: customerError.code });
    return workflowError("Choose an active customer before recording a payment.", { customerId: "Select an active customer." }, values);
  }

  let orderId: string | null = parsed.data.orderId || null;
  if (orderId) {
    const { data: order, error: orderError } = await context.supabase
      .from("orders")
      .select("id")
      .eq("id", orderId)
      .eq("business_id", context.businessId)
      .eq("customer_id", parsed.data.customerId)
      .maybeSingle();
    if (orderError || !order) {
      if (orderError) console.error("Payment order lookup failed", { code: orderError.code });
      return workflowError("Choose an order belonging to this customer.", { orderId: "Select a valid customer order." }, values);
    }
    orderId = order.id;
  }

  const { data: business, error: businessError } = await context.supabase
    .from("businesses")
    .select("timezone")
    .eq("id", context.businessId)
    .maybeSingle();
  if (businessError || !business) {
    if (businessError) console.error("Payment studio timezone lookup failed", { code: businessError.code });
    return workflowError("The studio settings could not be loaded. Please try again.", undefined, values);
  }
  const paidAt = parsed.data.paidAt
    ? localDateTimeToUtc(`${parsed.data.paidAt}T12:00`, business.timezone)
    : new Date().toISOString();
  if (!paidAt) return workflowError("Choose a valid date for the payment.", { paidAt: "Choose a valid date." }, values);

  const { error } = await context.supabase.from("payments").insert({
    business_id: context.businessId,
    customer_id: parsed.data.customerId,
    order_id: orderId,
    amount_minor: amountMinor,
    method: parsed.data.method,
    reference: parsed.data.reference || null,
    status: "Recorded",
    paid_at: paidAt,
    recorded_by: context.userId,
  });
  if (error) {
    console.error("Payment record creation failed", { code: error.code });
    return workflowError("The payment record could not be saved. Confirm the customer is active and try again.", undefined, values);
  }

  revalidatePath("/payments");
  revalidatePath("/dashboard");
  revalidatePath(`/customers/${parsed.data.customerId}`);
  redirect(`/customers/${parsed.data.customerId}#payments`);
}
