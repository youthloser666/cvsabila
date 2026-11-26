import { z } from "zod";
import {
  companyProfileSchema,
  invoiceSchema,
  productMasterSchema,
  purchaseOrderSchema,
} from "../models/schemas";
import {
  CompanyProfile,
  Invoice,
  ProductMaster,
  PurchaseOrder,
} from "../models/types";
import { setOfflineItemAsync } from "./indexedDb";
import { loadProductsFromStorage } from "./productCatalog";
import {
  loadInvoicesFromStorage,
  loadPosFromStorage,
  loadProfileFromStorage,
} from "./storage";
import { DEFAULT_COMPANY_PROFILE } from "../assets/svk-logo";

export const fullBackupSchema = z.object({
  version: z.string().default("1.0.0"),
  type: z.literal("cvsabila-full-backup"),
  exportedAt: z.string(),
  companyName: z.string(),
  profile: companyProfileSchema,
  products: z.array(productMasterSchema),
  invoices: z.array(invoiceSchema),
  purchaseOrders: z.array(purchaseOrderSchema),
});

export type FullBackupContainer = z.infer<typeof fullBackupSchema>;

export function buildFullBackupContainer(): FullBackupContainer {
  const profile = loadProfileFromStorage() || DEFAULT_COMPANY_PROFILE;
  const products = loadProductsFromStorage();
  const invoices = loadInvoicesFromStorage();
  const purchaseOrders = loadPosFromStorage();

  return {
    version: "1.0.0",
    type: "cvsabila-full-backup",
    exportedAt: new Date().toISOString(),
    companyName: profile.companyName,
    profile,
    products,
    invoices,
    purchaseOrders,
  };
}

export function parseFullBackupJson(rawText: string): FullBackupContainer {
  const parsed = JSON.parse(rawText);
  const result = fullBackupSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      "Format file Full Backup JSON tidak valid: " + result.error.message
    );
  }
  return result.data;
}

export async function restoreFullBackup(
  backup: FullBackupContainer
): Promise<void> {
  await setOfflineItemAsync<CompanyProfile>("cvsabila_settings", backup.profile);
  await setOfflineItemAsync<ProductMaster[]>(
    "cv_sabila_product_catalog_v1",
    backup.products
  );
  await setOfflineItemAsync<Invoice[]>("cvsabila_invoices", backup.invoices);
  await setOfflineItemAsync<PurchaseOrder[]>(
    "cvsabila_purchase_orders",
    backup.purchaseOrders
  );
}

export async function exportFullBackupWithNativeDialog(): Promise<{
  success: boolean;
  cancelled?: boolean;
  filePath?: string;
  error?: string;
}> {
  const container = buildFullBackupContainer();
  const jsonString = JSON.stringify(container, null, 2);
  const dateStr = new Date().toISOString().split("T")[0];
  const defaultFileName = `Backup_CVSabila_${dateStr}.json`;

  try {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const { writeTextFile } = await import("@tauri-apps/plugin-fs");

    const filePath = await save({
      defaultPath: defaultFileName,
      title: "Simpan Full Backup Database (JSON)",
      filters: [{ name: "JSON Backup", extensions: ["json"] }],
    });

    if (!filePath) {
      return { success: false, cancelled: true };
    }

    await writeTextFile(filePath, jsonString);
    return { success: true, filePath };
  } catch (err) {
    const msg = String(err || "").toLowerCase();
    const isNonTauriEnv =
      msg.includes("tauri") ||
      msg.includes("__tauri_internals__") ||
      msg.includes("window.__tauri");

    if (!isNonTauriEnv) {
      return { success: false, error: (err as Error).message };
    }

    try {
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = defaultFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return { success: true, filePath: defaultFileName };
    } catch (fallbackErr) {
      return { success: false, error: (fallbackErr as Error).message };
    }
  }
}
