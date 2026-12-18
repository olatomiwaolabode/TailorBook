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
