import { z } from "zod";

export const companyProfileSchema = z.object({
  id: z.string(),
  companyName: z.string().min(2, "Nama perusahaan wajib diisi"),
  tagline: z.string().optional(),
  logoDataUrl: z.string().optional(),
  address: z.string().min(3, "Alamat wajib diisi"),
  cityRegion: z.string().min(2, "Kota / Wilayah wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  phone: z.string().min(6, "Nomor telepon wajib diisi"),
  defaultBankName: z.string().min(2, "Nama bank wajib diisi"),
  defaultBankAccount: z.string().min(4, "Nomor rekening wajib diisi"),
  defaultAccountName: z.string().min(2, "Atas nama rekening wajib diisi"),
  defaultTerms: z.array(z.string()),
  defaultSignature: z.string().optional(),
  authorizedSigner: z.string().min(2, "Nama penandatangan wajib diisi"),
});

export const consigneeSchema = z.object({
  id: z.string(),
  companyName: z.string().min(2, "Nama pemesan/klien wajib diisi"),
  contactPerson: z.string().optional(),
  streetAddress: z.string().min(3, "Alamat pengiriman wajib diisi"),
  cityRegion: z.string().min(2, "Kota / Daerah pengiriman wajib diisi"),
  phone: z.string().min(5, "Nomor kontak wajib diisi"),
  country: z.string().min(2, "Negara tujuan wajib diisi"),
});

export const invoiceItemSchema = z.object({
  id: z.string(),
  sequenceNo: z.number().int().min(1),
  productCode: z.string().min(1, "Kode produk wajib diisi"),
  photoUrl: z.string().nullable().optional(),
  description: z.string().min(1, "Deskripsi produk wajib diisi"),
  colour: z.string().min(1, "Warna/finishing wajib diisi"),
  unitPrice: z.number().min(0, "Harga satuan minimal 0"),
  dimDia: z.number().positive().nullable().optional(),
  dimL: z.number().positive().nullable().optional(),
  dimW: z.number().positive().nullable().optional(),
  dimH: z.number().positive().nullable().optional(),
  quantity: z.number().int().min(1, "Jumlah minimal 1"),
  totalPrice: z.number().min(0),
});

export const additionalChargeSchema = z.object({
  id: z.string(),
  description: z.string().min(1, "Keterangan biaya wajib diisi"),
  amount: z.number().min(0, "Nominal biaya minimal 0"),
});

export const invoiceSchema = z.object({
  id: z.string(),
  invoiceNumber: z.string().min(1, "Nomor invoice wajib diisi"),
  documentType: z.enum(["PROFORMA INVOICE", "COMMERCIAL INVOICE"]),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  countryOfOrigin: z.string().min(2),
  countryOfDestination: z.string().min(2),
  shipper: companyProfileSchema,
  consignee: consigneeSchema,
  items: z.array(invoiceItemSchema),
  additionalCharges: z.array(additionalChargeSchema),
  totalQuantity: z.number().int().min(0),
  subtotal: z.number().min(0),
  grandTotal: z.number().min(0),
  currency: z.string().default("IDR"),
  paymentTerms: z.array(z.string()),
  bankName: z.string().min(2),
  bankAccountNo: z.string().min(4),
  bankAccountName: z.string().min(2),
  shipperSigner: z.string().min(2),
  buyerSigner: z.string().min(2),
  shipperSignatureUrl: z.string().nullable().optional(),
  pageOrientation: z.enum(["portrait", "landscape"]),
  status: z.enum(["draft", "finalized"]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const invoiceTemplateSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "Nama template wajib diisi"),
  description: z.string().optional(),
  consignee: consigneeSchema,
  items: z.array(invoiceItemSchema),
  additionalCharges: z.array(additionalChargeSchema),
  paymentTerms: z.array(z.string()),
  createdAt: z.string(),
});

export const productMasterSchema = z.object({
  id: z.string(),
  code: z.string().min(1, "Kode produk wajib diisi"),
  photoUrl: z.string().nullable().optional(),
  description: z.string().min(1, "Deskripsi produk wajib diisi"),
  colour: z.string().min(1, "Warna/finishing wajib diisi"),
  dimDia: z.number().positive().nullable().optional(),
  dimL: z.number().positive().nullable().optional(),
  dimW: z.number().positive().nullable().optional(),
  dimH: z.number().positive().nullable().optional(),
  priceIdr: z.number().min(0, "Harga IDR minimal 0"),
  priceUsd: z.number().min(0, "Harga USD minimal 0").nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const catalogMemorySchema = z.object({
  version: z.string().default("1.0.0"),
  exportedAt: z.string(),
  companyName: z.string().min(1),
  totalProducts: z.number().int().min(0),
  products: z.array(productMasterSchema),
});

// Helper math calculations
export function calculateLineTotal(unitPrice: number, quantity: number): number {
  return Math.round(unitPrice * quantity);
}

export function calculateSubtotal(items: { totalPrice: number }[]): number {
  return items.reduce((sum, item) => sum + item.totalPrice, 0);
}

export function calculateTotalQuantity(items: { quantity: number }[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function calculateGrandTotal(
  subtotal: number,
  additionalCharges: { amount: number }[]
): number {
  const chargesTotal = additionalCharges.reduce((sum, c) => sum + c.amount, 0);
  return subtotal + chargesTotal;
}

// Auto-numbering helper
export function generateNextInvoiceNumber(
  existingNumbers: string[],
  fallbackYear = "2026"
): string {
  const defaultSuffix = `/PI/SMK-SL-V/${fallbackYear}`;
  if (!existingNumbers || existingNumbers.length === 0) {
    return `026${defaultSuffix}`;
  }

  let maxSeq = 25; // Base starting point so the first default is 026
  let matchedSuffix = defaultSuffix;
  let padWidth = 3;

  for (const num of existingNumbers) {
    const match = num.trim().match(/^(\d+)(\/.*)?$/);
    if (match) {
      const val = parseInt(match[1], 10);
      if (!isNaN(val) && val >= maxSeq) {
        maxSeq = val;
        padWidth = Math.max(3, match[1].length);
        matchedSuffix = match[2] || defaultSuffix;
      }
    }
  }

  const nextSeq = maxSeq + 1;
  return `${String(nextSeq).padStart(padWidth, "0")}${matchedSuffix}`;
}

export function incrementInvoiceNumber(
  currentNumber: string,
  fallbackHistory: string[] = [],
  fallbackYear = "2026"
): string {
  const match = currentNumber.trim().match(/^(\d+)(\/.*)?$/);
  if (match) {
    const val = parseInt(match[1], 10);
    if (!isNaN(val)) {
      const width = Math.max(3, match[1].length);
      const suffix = match[2] || `/PI/SMK-SL-V/${fallbackYear}`;
      return `${String(val + 1).padStart(width, "0")}${suffix}`;
    }
  }
  return generateNextInvoiceNumber(fallbackHistory, fallbackYear);
}

// Purchase Order (PO) Schemas & Helpers
export const vendorInfoSchema = z.object({
  companyName: z.string().min(1, "Nama vendor wajib diisi"),
  address: z.string().min(1, "Alamat vendor wajib diisi"),
  phone: z.string().optional(),
});

export const placeOfDeliverySchema = z.object({
  companyName: z.string().min(1, "Nama penerima wajib diisi"),
  address: z.string().min(1, "Alamat tujuan wajib diisi"),
  cityRegion: z.string().min(1),
  phone: z.string(),
});

export const purchaseOrderItemSchema = z.object({
  id: z.string(),
  sequenceNo: z.number().int().min(1),
  project: z.string(),
  productCode: z.string().min(1, "Kode barang wajib diisi"),
  photoUrl: z.string().nullable().optional(),
  description: z.string().min(1, "Deskripsi barang wajib diisi"),
  dimDia: z.number().positive().nullable().optional(),
  dimL: z.number().positive().nullable().optional(),
  dimW: z.number().positive().nullable().optional(),
  dimH: z.number().positive().nullable().optional(),
  quantity: z.number().int().min(1, "Jumlah minimal 1"),
  unit: z.string().min(1).default("PCS"),
  unitPrice: z.number().min(0, "Harga satuan minimal 0"),
  discountPercent: z.number().min(0).max(100).default(0),
  amount: z.number().min(0),
});

export const poTermsSchema = z.object({
  paymentTerms: z.string(),
  deliveryBy: z.string(),
  packingBy: z.string(),
});

export const purchaseOrderSchema = z.object({
  id: z.string(),
  poNumber: z.string().min(1, "Nomor PO wajib diisi"),
  title: z.literal("PURCHASE ORDER"),
  dateOfIssued: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  dateOfDelivered: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  vendor: vendorInfoSchema,
  placeOfDelivery: placeOfDeliverySchema,
  currency: z.enum(["IDR", "USD"]).default("IDR"),
  items: z.array(purchaseOrderItemSchema),
  subTotal: z.number().min(0),
  totalOrder: z.number().min(0),
  dpPercent: z.number().min(0).max(100),
  dpAmount: z.number().min(0),
  balanceAmount: z.number().min(0),
  notes: z.array(z.string()),
  remarks: z.array(z.string()),
  terms: poTermsSchema,
  orderedBy: z.string(),
  confirmedBy: z.string(),
  pageOrientation: z.enum(["portrait", "landscape"]),
  status: z.enum(["draft", "finalized"]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export interface PoLineBreakdown {
  grossAmount: number;
  discountPercent: number;
  discountAmount: number;
  actualUnitPrice: number;
  actualAmount: number;
}

export function calculatePoLineBreakdown(
  unitPrice: number,
  quantity: number,
  discountPercent = 0
): PoLineBreakdown {
  const safePrice = Math.max(0, Number.isFinite(unitPrice) ? unitPrice : 0);
  const safeQty = Math.max(0, Number.isFinite(quantity) ? quantity : 0);
  const clampedDisc = Math.min(
    Math.max(Number.isFinite(discountPercent) ? discountPercent : 0, 0),
    100
  );
  const grossAmount = Math.round(safePrice * safeQty * 100) / 100;
  const discountAmount =
    Math.round(grossAmount * (clampedDisc / 100) * 100) / 100;
  const actualAmount = Math.round((grossAmount - discountAmount) * 100) / 100;
  const actualUnitPrice =
    Math.round(safePrice * (1 - clampedDisc / 100) * 100) / 100;
  return {
    grossAmount,
    discountPercent: clampedDisc,
    discountAmount,
    actualUnitPrice,
    actualAmount,
  };
}

export function calculatePoLineAmount(
  unitPrice: number,
  quantity: number,
  discountPercent = 0
): number {
  return calculatePoLineBreakdown(unitPrice, quantity, discountPercent).actualAmount;
}

export function calculatePoTotals(
  items: { amount: number }[],
  dpPercent = 50
): {
  subTotal: number;
  totalOrder: number;
  dpAmount: number;
  balanceAmount: number;
} {
  const clampedDp = Math.min(Math.max(dpPercent, 0), 100);
  const subTotal =
    Math.round(items.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;
  const totalOrder = subTotal;
  const dpAmount = Math.round(totalOrder * (clampedDp / 100) * 100) / 100;
  const balanceAmount = Math.round((totalOrder - dpAmount) * 100) / 100;
  return { subTotal, totalOrder, dpAmount, balanceAmount };
}

export function generateNextPoNumber(
  existingNumbers: string[],
  fallbackYear = "2026"
): string {
  const defaultSuffix = `/SMK-V/${fallbackYear}`;
  if (!existingNumbers || existingNumbers.length === 0) {
    return `PO.014${defaultSuffix}`;
  }

  let maxSeq = 13; // Base starting point so the first default is PO.014
  let matchedPrefix = "PO.";
  let matchedSuffix = defaultSuffix;
  let padWidth = 3;

  for (const num of existingNumbers) {
    const match = num.trim().match(/^(PO[.\-\s]*)(\d+)(\/.*)?$/i);
    if (match) {
      const val = parseInt(match[2], 10);
      if (!isNaN(val) && val >= maxSeq) {
        maxSeq = val;
        matchedPrefix = match[1];
        padWidth = Math.max(3, match[2].length);
        matchedSuffix = match[3] || defaultSuffix;
      }
    }
  }

  const nextSeq = maxSeq + 1;
  return `${matchedPrefix}${String(nextSeq).padStart(padWidth, "0")}${matchedSuffix}`;
}

export function incrementPoNumber(
  currentNumber: string,
  fallbackHistory: string[] = [],
  fallbackYear = "2026"
): string {
  const match = currentNumber.trim().match(/^(PO[.\-\s]*)(\d+)(\/.*)?$/i);
  if (match) {
    const val = parseInt(match[2], 10);
    if (!isNaN(val)) {
      const prefix = match[1];
      const width = Math.max(3, match[2].length);
      const suffix = match[3] || `/SMK-V/${fallbackYear}`;
      return `${prefix}${String(val + 1).padStart(width, "0")}${suffix}`;
    }
  }
  return generateNextPoNumber(fallbackHistory, fallbackYear);
}
