import { z } from "zod";
import { normalizePhoneNumber } from "@/lib/customers/phone";

const phoneSchema = z.string().trim().min(1, "Enter a phone number.").max(40).transform((value, context) => {
  const normalized = normalizePhoneNumber(value);
  if (!normalized) {
    context.addIssue({ code: "custom", message: "Use a Nigerian local number or an international number with its country code." });
    return z.NEVER;
  }
  return normalized;
});

const optionalEmailSchema = z.union([
  z.literal(""),
  z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.").max(254)),
]).optional();

export const customerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the customer’s full name.").max(120),
  phone: phoneSchema,
  email: optionalEmailSchema,
  address: z.string().trim().max(240).optional().or(z.literal("")),
  state: z.string().trim().max(80).optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(4000).optional().or(z.literal("")),
  preferredContactMethod: z.enum(["whatsapp", "phone", "email"]),
}).superRefine((value, context) => {
  if (value.preferredContactMethod === "email" && !value.email) {
    context.addIssue({ code: "custom", path: ["email"], message: "Add an email address to use email as the preferred contact method." });
  }
});

export const customerNoteSchema = z.object({
  customerId: z.uuid(),
  content: z.string().trim().min(1, "Write a note before saving.").max(4000),
});

export const reminderSchema = z.object({
  customerId: z.uuid(),
  reminderType: z.enum(["fitting", "follow_up", "delivery"]),
  title: z.string().trim().min(1, "Enter a reminder title.").max(120),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
  dueAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a valid reminder date and time."),
});

export const styleEntrySchema = z.object({
  customerId: z.uuid(),
  category: z.enum(["style", "fabric", "colour", "instruction", "reference"]),
  title: z.string().trim().min(1, "Enter a title.").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type CustomerActionState = {
  status: "idle" | "success" | "warning" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
  duplicateMatches?: Array<{ id: string; customerNumber: string; fullName: string }>;
  duplicateRows?: number[];
  customerId?: string;
  values?: Record<string, string>;
};

export const emptyCustomerActionState: CustomerActionState = {
  status: "idle",
  message: "",
};

export function customerValidationState(error: z.ZodError): CustomerActionState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !fieldErrors[field]) fieldErrors[field] = issue.message;
  }
  return { status: "error", message: "Review the highlighted fields.", fieldErrors };
}
