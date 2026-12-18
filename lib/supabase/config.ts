export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY before using authentication.");
  }

  return { url, publishableKey };
}

export function getSiteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!value) {
    throw new Error("Set NEXT_PUBLIC_SITE_URL to the canonical application origin.");
  }

  const siteUrl = new URL(value);
  if (siteUrl.protocol !== "https:" && siteUrl.hostname !== "localhost") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS outside localhost.");
  }

  return siteUrl.origin;
}

export function getAuthCallbackUrl(nextPath: string) {
  const url = new URL("/auth/callback", getSiteUrl());
  url.searchParams.set("next", nextPath);
  return url.toString();
}
