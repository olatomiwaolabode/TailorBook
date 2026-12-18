import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/redirects";
import { createClient } from "@/lib/supabase/server";

const emailOtpTypes = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = request.nextUrl;
  const nextPath = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  let authError: { code?: string } | null = null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    authError = error;
  } else if (tokenHash && otpType && emailOtpTypes.has(otpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });
    authError = error;
  } else {
    authError = { code: "missing_or_invalid_callback_parameters" };
  }

  if (authError) {
    console.error("Supabase auth callback failed", { code: authError.code ?? "unknown" });
    return NextResponse.redirect(new URL("/login?authError=callback", request.url));
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
