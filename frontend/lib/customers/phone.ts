export function normalizePhoneNumber(input: string): string | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  let internationalDigits: string;
  if (trimmed.startsWith("+")) {
    internationalDigits = digits;
  } else if (trimmed.startsWith("00")) {
    internationalDigits = digits.slice(2);
  } else if (digits.startsWith("234") && digits.length === 13) {
    internationalDigits = digits;
  } else if (digits.startsWith("0") && digits.length === 11) {
    internationalDigits = `234${digits.slice(1)}`;
  } else if (digits.length === 10) {
    internationalDigits = `234${digits}`;
  } else {
    return null;
  }

  if (internationalDigits.length < 8 || internationalDigits.length > 15 || internationalDigits.startsWith("0")) {
    return null;
  }
  return `+${internationalDigits}`;
}
