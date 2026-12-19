import assert from "node:assert/strict";
import test from "node:test";
import { csvCell, minorUnitsToDecimal, parseCustomerCsv } from "../lib/customers/csv";
import { formatNairaMinor } from "../lib/customers/format";
import { normalizePhoneNumber } from "../lib/customers/phone";
import { localDateTimeToUtc, localMonthStartToUtc } from "../lib/customers/time";
import { parseNairaToMinor } from "../lib/money";

test("normalizes Nigerian local and international numbers", () => {
  assert.equal(normalizePhoneNumber("0803 123 4567"), "+2348031234567");
  assert.equal(normalizePhoneNumber("803-123-4567"), "+2348031234567");
  assert.equal(normalizePhoneNumber("+1 (415) 555-2671"), "+14155552671");
  assert.equal(normalizePhoneNumber("123"), null);
});

test("converts studio-local dates and month boundaries using the studio timezone", () => {
  assert.equal(localDateTimeToUtc("2026-07-14T09:30", "Africa/Lagos"), "2026-07-14T08:30:00.000Z");
  assert.equal(localMonthStartToUtc("Africa/Lagos", new Date("2026-07-14T12:00:00.000Z")), "2026-06-30T23:00:00.000Z");
  assert.equal(localDateTimeToUtc("2026-02-31T09:30", "Africa/Lagos"), null);
});

test("parses quoted CSV fields and rejects malformed rows", () => {
  const parsed = parseCustomerCsv('\uFEFFName,Phone,Notes\r\n"Ada, Tailor",08031234567,"First line\nSecond line"\r\n');
  assert.equal(parsed.error, null);
  assert.deepEqual(parsed.rows, [
    ["Name", "Phone", "Notes"],
    ["Ada, Tailor", "08031234567", "First line\nSecond line"],
  ]);
  assert.match(parseCustomerCsv('Name,Phone\n"Ada,0803').error ?? "", /not closed/);
  assert.match(parseCustomerCsv("Name,Phone\nAda").error ?? "", /same number of columns/);
});

test("CSV output neutralizes spreadsheet formulas and formats monetary values", () => {
  assert.equal(csvCell('=HYPERLINK("https://example.test")'), '"\'=HYPERLINK(""https://example.test"")"');
  assert.equal(minorUnitsToDecimal("123450"), "1234.50");
  assert.equal(formatNairaMinor("123450"), "₦1,234.50");
});

test("parses Naira amounts exactly into bounded minor units", () => {
  assert.equal(parseNairaToMinor("1,234.5"), "123450");
  assert.equal(parseNairaToMinor("0.09"), "9");
  assert.equal(parseNairaToMinor("1,23"), null);
  assert.equal(parseNairaToMinor("-1.00"), null);
  assert.equal(parseNairaToMinor("92233720368547759"), null);
});
