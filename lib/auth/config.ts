export function getAuthCallbackUrl(path = "") {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  return new URL(path || "/", base).toString();
}
