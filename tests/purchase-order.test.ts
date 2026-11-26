import { describe, expect, it } from "bun:test";
import { DEFAULT_COMPANY_PROFILE } from "../src/assets/svk-logo";
import {
  calculatePoLineAmount,
  calculatePoTotals,
  generateNextPoNumber,
  purchaseOrderSchema,
} from "../src/models/schemas";
import { createSamplePo } from "../src/hooks/usePoStore";

describe("Purchase Order (PO) Math, Numbering & Validation", () => {
  it("should calculate PO line amount with and without discount %", () => {
    expect(calculatePoLineAmount(10000, 22, 0)).toBe(220000);
    expect(calculatePoLineAmount(10000, 20, 10)).toBe(180000);
    expect(calculatePoLineAmount(1.5, 4, 25)).toBe(4.5);
  });

  it("should match exact totals, DP (50%), and Balance from PO Bayhaqi 18 Mei 2026.pdf", () => {
    const sample = createSamplePo(DEFAULT_COMPANY_PROFILE);

    expect(sample.poNumber).toBe("PO.014/SMK-V/2026");
    expect(sample.items.length).toBe(11);
    expect(sample.subTotal).toBe(2078500);
    expect(sample.totalOrder).toBe(2078500);
    expect(sample.dpAmount).toBe(1039250);
    expect(sample.balanceAmount).toBe(1039250);
  });

  it("should recalculate DP and Balance accurately for custom DP percentage", () => {
    const items = [{ amount: 200000 }, { amount: 100000 }];
    const totals = calculatePoTotals(items, 30);

    expect(totals.subTotal).toBe(300000);
    expect(totals.totalOrder).toBe(300000);
    expect(totals.dpAmount).toBe(90000);
    expect(totals.balanceAmount).toBe(210000);
  });

  it("should auto-increment PO numbers starting from PO.014/SMK-V/2026", () => {
    expect(generateNextPoNumber([])).toBe("PO.014/SMK-V/2026");
    expect(generateNextPoNumber(["PO.014/SMK-V/2026"])).toBe("PO.015/SMK-V/2026");
    expect(
      generateNextPoNumber(["PO.014/SMK-V/2026", "PO.019/SMK-V/2026"])
    ).toBe("PO.020/SMK-V/2026");
  });

  it("should validate complete PurchaseOrder object against Zod schema", () => {
    const sample = createSamplePo(DEFAULT_COMPANY_PROFILE);
    const parsed = purchaseOrderSchema.safeParse(sample);
    expect(parsed.success).toBe(true);
  });
});
