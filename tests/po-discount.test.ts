import { describe, expect, it } from "bun:test";
import {
  calculatePoLineAmount,
  calculatePoLineBreakdown,
  calculatePoTotals,
} from "../src/models/schemas";

describe("Actual PO Discount Calculation Logic", () => {
  it("should preserve gross amount when discount is 0%", () => {
    const res = calculatePoLineBreakdown(10000, 22, 0);
    expect(res.grossAmount).toBe(220000);
    expect(res.discountAmount).toBe(0);
    expect(res.actualUnitPrice).toBe(10000);
    expect(res.actualAmount).toBe(220000);
    expect(calculatePoLineAmount(10000, 22, 0)).toBe(220000);
  });

  it("should deduct integer discount percentage accurately for actual item amount", () => {
    const res = calculatePoLineBreakdown(10000, 22, 10);
    expect(res.grossAmount).toBe(220000);
    expect(res.discountAmount).toBe(22000);
    expect(res.actualUnitPrice).toBe(9000);
    expect(res.actualAmount).toBe(198000);
  });

  it("should support decimal discount percentages in IDR and USD", () => {
    const idr = calculatePoLineBreakdown(10000, 20, 2.5);
    expect(idr.grossAmount).toBe(200000);
    expect(idr.discountAmount).toBe(5000);
    expect(idr.actualAmount).toBe(195000);

    const usd = calculatePoLineBreakdown(12.5, 4, 12.5);
    expect(usd.grossAmount).toBe(50);
    expect(usd.discountAmount).toBe(6.25);
    expect(usd.actualAmount).toBe(43.75);
  });

  it("should clamp discount percentages to [0, 100]", () => {
    const negative = calculatePoLineBreakdown(5000, 2, -10);
    expect(negative.discountPercent).toBe(0);
    expect(negative.actualAmount).toBe(10000);

    const over100 = calculatePoLineBreakdown(5000, 2, 150);
    expect(over100.discountPercent).toBe(100);
    expect(over100.actualAmount).toBe(0);
  });

  it("should compute PO summary totals, DP (50%), and Balance strictly from actual post-discount amounts", () => {
    const item1Amount = calculatePoLineAmount(10000, 22, 10); // 198,000
    const item2Amount = calculatePoLineAmount(5000, 4, 0); // 20,000
    const totals = calculatePoTotals([{ amount: item1Amount }, { amount: item2Amount }], 50);

    expect(totals.subTotal).toBe(218000);
    expect(totals.totalOrder).toBe(218000);
    expect(totals.dpAmount).toBe(109000);
    expect(totals.balanceAmount).toBe(109000);
  });
});
