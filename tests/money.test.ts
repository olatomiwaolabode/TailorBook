import assert from "node:assert/strict";
import test from "node:test";
import { calculateOutstanding } from "../lib/money";

test("calculates outstanding balance with minor units", () => {
  assert.equal(calculateOutstanding(100000, 40000, 5000, 10000), 55000);
});

test("rejects unsafe and negative money values", () => {
  assert.throws(() => calculateOutstanding(-1, 0), RangeError);
  assert.throws(() => calculateOutstanding(Number.MAX_SAFE_INTEGER + 1, 0), RangeError);
});
