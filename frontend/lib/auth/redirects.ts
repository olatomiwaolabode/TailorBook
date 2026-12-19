export function safeNextPath(value: string | null | undefined, fallback = "/dashboard") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }

  const parsed = new URL(value, "https://local.invalid");
  if (
    parsed.origin !== "https://local.invalid"
    || parsed.pathname === "/auth"
    || parsed.pathname.startsWith("/auth/")
  ) {
    return fallback;
  }

  return `${parsed.pathname}${parsed.search}`;
}
