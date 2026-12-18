export function parseCustomerCsv(input: string): { rows: string[][]; error: string | null } {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  let closedQuote = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          value += '"';
          index += 1;
        } else {
          quoted = false;
          closedQuote = true;
        }
      } else {
        value += character;
      }
      continue;
    }

    if (character === '"' && value.length === 0 && !closedQuote) {
      quoted = true;
    } else if (character === "," ) {
      row.push(value);
      value = "";
      closedQuote = false;
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(value);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      value = "";
      closedQuote = false;
    } else if (closedQuote && character.trim()) {
      return { rows: [], error: "Unexpected text after a quoted CSV value." };
    } else {
      value += character;
    }
  }

  if (quoted) return { rows: [], error: "A quoted CSV value was not closed." };
  row.push(value);
  if (row.some((cell) => cell.trim())) rows.push(row);
  if (!rows.length) return { rows: [], error: "The CSV file is empty." };
  if (rows.length > 501) return { rows: [], error: "Import up to 500 customer rows at a time." };
  const width = rows[0].length;
  if (!width || rows.some((csvRow) => csvRow.length !== width)) {
    return { rows: [], error: "Every CSV row must have the same number of columns." };
  }
  return { rows, error: null };
}

export function csvCell(value: unknown) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[\t\r ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function csvRow(values: unknown[]) {
  return `${values.map(csvCell).join(",")}\r\n`;
}

export function minorUnitsToDecimal(value: number | string | null | undefined) {
  if (value === null || value === undefined || !/^-?\d+$/.test(String(value))) return "";
  const minor = BigInt(value);
  const hundred = BigInt(100);
  const units = minor / hundred;
  const cents = (minor % hundred).toString().replace("-", "").padStart(2, "0");
  return `${units}.${cents}`;
}

export function customerRowsFingerprint(rows: Array<{ phone: string; email?: string }>) {
  const input = JSON.stringify(rows.map((row) => [row.phone, row.email?.toLowerCase() || ""]));
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}
