const MAX_MINOR_UNITS = BigInt("9223372036854775807");

export function parseNairaToMinor(value: string): string | null {
  const normalized = value.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(normalized)) return null;

  const [whole, fraction = ""] = normalized.replaceAll(",", "").split(".");
  const amount = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
  return amount <= MAX_MINOR_UNITS ? amount.toString() : null;
}

export function calculateOutstanding(
  totalMinor: number,
  confirmedPaymentsMinor: number,
  additionalChargesMinor = 0,
  discountsMinor = 0
): number {
  const values = [totalMinor, confirmedPaymentsMinor, additionalChargesMinor, discountsMinor];
  if (values.some((value) => !Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError("Money values must be non-negative safe integers in minor units.");
  }
  return totalMinor - confirmedPaymentsMinor + additionalChargesMinor - discountsMinor;
}
