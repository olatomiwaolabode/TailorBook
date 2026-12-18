import assert from "node:assert/strict";
import test from "node:test";
import { registrationSchema, validationState } from "../lib/auth/validation";
import { safeNextPath } from "../lib/auth/redirects";

test("registration normalizes email and rejects mismatched passwords", () => {
  const parsed = registrationSchema.safeParse({
    fullName: "Ada Tailor",
    businessName: "Ada Studio",
    email: "  ADA@example.com ",
    password: "A secure password",
    confirmPassword: "A different password",
  });

  assert.equal(parsed.success, false);
  if (!parsed.success) {
    assert.ok(parsed.error.issues.some((issue) => issue.path[0] === "confirmPassword"));
    assert.equal(validationState(parsed.error).fieldErrors?.confirmPassword, "Passwords do not match.");
  }
});

test("registration accepts matching passwords and normalized email", () => {
  const parsed = registrationSchema.safeParse({
    fullName: "Ada Tailor",
    businessName: "Ada Studio",
    email: "  ADA@example.com ",
    password: "A secure password",
    confirmPassword: "A secure password",
  });

  assert.equal(parsed.success, true);
  if (parsed.success) assert.equal(parsed.data.email, "ada@example.com");
});

test("post-auth redirects remain local and reject auth callback loops", () => {
  assert.equal(safeNextPath("/orders?view=open"), "/orders?view=open");
  assert.equal(safeNextPath("//outside.example"), "/dashboard");
  assert.equal(safeNextPath("/auth/callback?next=/dashboard"), "/dashboard");
  assert.equal(safeNextPath("/\\outside.example"), "/dashboard");
});
