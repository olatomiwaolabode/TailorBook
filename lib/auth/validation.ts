import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const password = z.string().min(12, "Use at least 12 characters.").max(128, "Password must be 128 characters or fewer.");
const optionalPhone = z.string().trim().max(32).optional().or(z.literal(""));

export const registrationSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  businessName: z.string().trim().min(2, "Enter your studio name.").max(120),
  email,
  phone: optionalPhone,
  password,
  confirmPassword: z.string(),
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(128),
  next: z.string().optional(),
});

export const emailSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  password,
  confirmPassword: z.string(),
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});

export const onboardingSchema = z.object({
  businessName: z.string().trim().min(2, "Enter your studio name.").max(120),
  ownerName: z.string().trim().min(2, "Enter your name.").max(120),
  phone: optionalPhone,
  address: z.string().trim().max(240).optional().or(z.literal("")),
  state: z.string().trim().max(80).optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  category: z.string().trim().max(100).optional().or(z.literal("")),
  measurementUnit: z.enum(["in", "cm"]),
});

export function formDataToObject(formData: FormData) {
  return Object.fromEntries(
    Array.from(formData.entries(), ([key, value]) => [key, typeof value === "string" ? value : ""]),
  );
}

export type AuthFormState = {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
};

export const emptyAuthFormState: AuthFormState = {
  status: "idle",
  message: "",
};

export function validationState(error: z.ZodError): AuthFormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !fieldErrors[field]) fieldErrors[field] = issue.message;
  }
  return { status: "error", message: "Review the highlighted fields.", fieldErrors };
}
