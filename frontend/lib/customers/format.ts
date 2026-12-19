const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

export function formatNairaMinor(value: number | string | null | undefined) {
  if (value === null || value === undefined) return "—";
  const raw = String(value);
  if (!/^-?\d+$/.test(raw)) return "—";
  const minor = BigInt(raw);
  const hundred = BigInt(100);
  const naira = minor / hundred;
  const kobo = minor % hundred;
  const fraction = kobo === BigInt(0) ? "" : `.${kobo.toString().padStart(2, "0")}`;
  return `${nairaFormatter.format(naira)}${fraction}`;
}

export function formatCustomerDate(value: string | null | undefined, options?: Intl.DateTimeFormatOptions) {
  if (!value) return "Never";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(date.valueOf())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

export function customerInitials(fullName: string) {
  return fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("en")).join("") || "?";
}
