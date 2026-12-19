import assert from "node:assert/strict";
import test from "node:test";
import { formatDashboardDate, formatDashboardTimestamp, getDashboardGreeting } from "../lib/dashboard/format";
import { normalizeDashboardPeriod } from "../lib/dashboard/schema";

test("accepts only supported dashboard revenue periods", () => {
  assert.equal(normalizeDashboardPeriod("day"), "day");
  assert.equal(normalizeDashboardPeriod(["year", "month"]), "year");
  assert.equal(normalizeDashboardPeriod("quarter"), "month");
  assert.equal(normalizeDashboardPeriod(["invalid"]), "month");
});

test("formats dashboard dates and greetings in the studio timezone", () => {
  assert.match(formatDashboardDate("2026-12-18"), /18.*2026/);
  assert.equal(getDashboardGreeting("Africa/Lagos", new Date("2026-12-18T07:00:00.000Z")), "Good morning");
  assert.equal(getDashboardGreeting("Africa/Lagos", new Date("2026-12-18T12:00:00.000Z")), "Good afternoon");
  assert.match(formatDashboardTimestamp("2026-12-18T08:30:00.000Z", "Africa/Lagos"), /9:30/);
});
