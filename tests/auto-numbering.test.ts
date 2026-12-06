import { describe, expect, it } from "bun:test";
import {
  generateNextInvoiceNumber,
  generateNextPoNumber,
  incrementInvoiceNumber,
  incrementPoNumber,
} from "../src/models/schemas";

describe("Auto-Incrementing Invoice Number Engine", () => {
  it("should start with 026/PI/SMK-SL-V/2026 when no history exists", () => {
    const next = generateNextInvoiceNumber([]);
    expect(next).toBe("026/PI/SMK-SL-V/2026");
  });

  it("should increment from 026 to 027", () => {
    const history = ["026/PI/SMK-SL-V/2026"];
    const next = generateNextInvoiceNumber(history);
    expect(next).toBe("027/PI/SMK-SL-V/2026");
  });

  it("should find the highest sequence among multiple past invoices", () => {
    const history = [
      "026/PI/SMK-SL-V/2026",
      "028/PI/SMK-SL-V/2026",
      "027/PI/SMK-SL-V/2026",
    ];
    const next = generateNextInvoiceNumber(history);
    expect(next).toBe("029/PI/SMK-SL-V/2026");
  });

  it("should maintain custom suffix formatting from highest invoice", () => {
    const history = ["030/INV-EXP/2026"];
    const next = generateNextInvoiceNumber(history);
    expect(next).toBe("031/INV-EXP/2026");
  });

  it("continues sequentially after manual jump from 026 to 030", () => {
    const step1 = incrementInvoiceNumber("030/PI/SMK-SL-V/2026", ["026/PI/SMK-SL-V/2026"]);
    expect(step1).toBe("031/PI/SMK-SL-V/2026");
    const step2 = incrementInvoiceNumber(step1, ["026/PI/SMK-SL-V/2026"]);
    expect(step2).toBe("032/PI/SMK-SL-V/2026");
  });

  it("handles unpadded or bare numbers and backward manual jumps", () => {
    expect(incrementInvoiceNumber("30/PI/SMK-SL-V/2026")).toBe("031/PI/SMK-SL-V/2026");
    expect(incrementInvoiceNumber("30")).toBe("031/PI/SMK-SL-V/2026");
    expect(incrementInvoiceNumber("010/PI/SMK-SL-V/2026", ["026/PI/SMK-SL-V/2026"])).toBe(
      "011/PI/SMK-SL-V/2026"
    );
  });

  it("falls back to history when current invoice number has no parseable digits", () => {
    const fallback = incrementInvoiceNumber("DRAFT", ["026/PI/SMK-SL-V/2026", "029/PI/SMK-SL-V/2026"]);
    expect(fallback).toBe("030/PI/SMK-SL-V/2026");
  });
});

describe("Auto-Incrementing Purchase Order Number Engine", () => {
  it("should start with PO.014/SMK-V/2026 when no history exists", () => {
    expect(generateNextPoNumber([])).toBe("PO.014/SMK-V/2026");
  });

  it("continues sequentially after manual jump from PO.014 to PO.030", () => {
    expect(incrementPoNumber("PO.030/SMK-V/2026", ["PO.014/SMK-V/2026"])).toBe(
      "PO.031/SMK-V/2026"
    );
    expect(
      generateNextPoNumber(["PO.014/SMK-V/2026", "PO.030/SMK-V/2026"])
    ).toBe("PO.031/SMK-V/2026");
  });

  it("preserves custom prefix separators and unpadded PO numbers", () => {
    expect(incrementPoNumber("PO 30/SMK-VI/2026")).toBe("PO 031/SMK-VI/2026");
    expect(generateNextPoNumber(["PO.014/SMK-V/2026", "PO 30/SMK-VI/2026"])).toBe(
      "PO 031/SMK-VI/2026"
    );
  });

  it("falls back to PO history when active PO number has no digits", () => {
    expect(incrementPoNumber("PO-DRAFT", ["PO.014/SMK-V/2026", "PO.019/SMK-V/2026"])).toBe(
      "PO.020/SMK-V/2026"
    );
  });
});
