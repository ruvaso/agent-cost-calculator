import { readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const source = html.match(/<script id="cost-math">([\s\S]*?)<\/script>/)?.[1];
assert.ok(source, "Embedded cost math must exist");
const calculateCost = vm.runInNewContext(`${source}\ncalculateCost`);
const base = {
  inputTokens: 100000, outputTokens: 20000, cachedTokens: 25000,
  inputPrice: 3, outputPrice: 15, cachePrice: 0.3
};
const near = (actual, expected) => assert.ok(
  Math.abs(actual - expected) < 1e-12, `${actual} should equal ${expected}`
);

test("mixed usage charges cached input once, at the cache rate", () => {
  const cost = calculateCost(base);
  near(cost.inputCost, 0.225);
  near(cost.outputCost, 0.3);
  near(cost.cacheCost, 0.0075);
  near(cost.total, 0.5325);
});
test("uncached and fully cached input", () => {
  near(calculateCost({ ...base, cachedTokens: 0 }).total, 0.6);
  const cost = calculateCost({ ...base, cachedTokens: 100000 });
  assert.equal(cost.inputCost, 0);
  near(cost.total, 0.33);
});
test("zero usage and free prices", () => {
  assert.equal(calculateCost({ ...base, inputTokens: 0, outputTokens: 0, cachedTokens: 0 }).total, 0);
  assert.equal(calculateCost({ ...base, inputPrice: 0, outputPrice: 0, cachePrice: 0 }).total, 0);
});
test("single tokens preserve sub-cent precision", () => {
  near(calculateCost({ ...base, inputTokens: 1, outputTokens: 1, cachedTokens: 0 }).total, 0.000018);
});
test("invalid counts and prices are rejected", () => {
  for (const key of ["inputTokens", "outputTokens", "cachedTokens"]) {
    for (const value of [-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, "100", undefined])
      assert.throws(() => calculateCost({ ...base, [key]: value }), { name: "RangeError" });
  }
  for (const key of ["inputPrice", "outputPrice", "cachePrice"]) {
    for (const value of [-1, NaN, Infinity, "3", undefined])
      assert.throws(() => calculateCost({ ...base, [key]: value }), { name: "RangeError" });
  }
  assert.throws(() => calculateCost({ ...base, cachedTokens: 100001 }), /cannot exceed/);
});
test("overflow is rejected but large finite costs remain valid", () => {
  assert.throws(() => calculateCost({ ...base, outputTokens: Number.MAX_SAFE_INTEGER,
    outputPrice: Number.MAX_VALUE }), /too large/);
  assert.ok(Number.isFinite(calculateCost({ ...base, inputTokens: Number.MAX_SAFE_INTEGER }).total));
});
