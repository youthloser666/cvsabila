import {
  CompanyProfile,
  Invoice,
  ProductMaster,
  PurchaseOrder,
} from "../models/types";
import { getSupabaseClient } from "./supabaseClient";

export interface CloudWorkspaceSnapshot {
  profile: CompanyProfile | null;
  products: ProductMaster[];
  invoices: Invoice[];
  purchaseOrders: PurchaseOrder[];
}

interface ProductDbRow {
  id: string;
  code: string;
  description: string;
  colour: string;
  dim_dia: number | null;
  dim_l: number | null;
  dim_w: number | null;
  dim_h: number | null;
  price_idr: number;
  price_usd: number | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
}

function toProductDbRow(p: ProductMaster): ProductDbRow {
  return {
    id: p.id,
    code: p.code,
    description: p.description,
    colour: p.colour,
    dim_dia: p.dimDia ?? null,
    dim_l: p.dimL ?? null,
    dim_w: p.dimW ?? null,
    dim_h: p.dimH ?? null,
    price_idr: Number(p.priceIdr) || 0,
    price_usd: p.priceUsd ?? null,
    photo_url: p.photoUrl ?? null,
    created_at: p.createdAt || new Date().toISOString(),
    updated_at: p.updatedAt || new Date().toISOString(),
  };
}

function fromProductDbRow(row: ProductDbRow): ProductMaster {
  return {
    id: row.id,
    code: row.code,
    description: row.description,
    colour: row.colour,
    dimDia: row.dim_dia != null ? Number(row.dim_dia) : null,
    dimL: row.dim_l != null ? Number(row.dim_l) : null,
    dimW: row.dim_w != null ? Number(row.dim_w) : null,
    dimH: row.dim_h != null ? Number(row.dim_h) : null,
    priceIdr: Number(row.price_idr) || 0,
    priceUsd: row.price_usd != null ? Number(row.price_usd) : null,
    photoUrl: row.photo_url ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function getAuthenticatedClient() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  return supabase;
}

export async function fetchCloudProducts(): Promise<ProductMaster[] | null> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error || !data) {
    console.warn("Failed to fetch cloud products:", error?.message);
    return null;
  }
  return (data as ProductDbRow[]).map(fromProductDbRow);
}

export async function fetchCloudInvoices(): Promise<Invoice[] | null> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("invoices")
    .select("data")
    .order("updated_at", { ascending: false });

  if (error || !data) {
    console.warn("Failed to fetch cloud invoices:", error?.message);
    return null;
  }
  return (data as { data: Invoice }[]).map((r) => r.data);
}

export async function fetchCloudPurchaseOrders(): Promise<PurchaseOrder[] | null> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("purchase_orders")
    .select("data")
    .order("updated_at", { ascending: false });

  if (error || !data) {
    console.warn("Failed to fetch cloud POs:", error?.message);
    return null;
  }
  return (data as { data: PurchaseOrder }[]).map((r) => r.data);
}

export async function fetchCloudWorkspace(): Promise<CloudWorkspaceSnapshot | null> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return null;

  const [profileRes, productsRes, invoicesRes, posRes] = await Promise.all([
    supabase
      .from("company_profiles")
      .select("data")
      .order("updated_at", { ascending: false })
      .limit(1),
    supabase.from("products").select("*").order("updated_at", { ascending: false }),
    supabase
      .from("invoices")
      .select("data")
      .order("updated_at", { ascending: false }),
    supabase
      .from("purchase_orders")
      .select("data")
      .order("updated_at", { ascending: false }),
  ]);

  if (profileRes.error || productsRes.error || invoicesRes.error || posRes.error) {
    console.warn("Cloud workspace fetch partial error", {
      profile: profileRes.error?.message,
      products: productsRes.error?.message,
      invoices: invoicesRes.error?.message,
      pos: posRes.error?.message,
    });
    return null;
  }

  const profileRow = (profileRes.data as { data: CompanyProfile }[] | null)?.[0];
  return {
    profile: profileRow?.data ?? null,
    products: ((productsRes.data as ProductDbRow[] | null) || []).map(fromProductDbRow),
    invoices: ((invoicesRes.data as { data: Invoice }[] | null) || []).map((r) => r.data),
    purchaseOrders: (
      (posRes.data as { data: PurchaseOrder }[] | null) || []
    ).map((r) => r.data),
  };
}

export async function upsertProfileToCloud(
  profile: CompanyProfile
): Promise<boolean> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return false;

  const { error } = await supabase.from("company_profiles").upsert({
    id: profile.id || "profile-cv-sabila",
    data: profile,
    updated_at: new Date().toISOString(),
  });
  return !error;
}

export async function upsertProductToCloud(
  product: ProductMaster
): Promise<boolean> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return false;

  const { error } = await supabase.from("products").upsert(toProductDbRow(product));
  return !error;
}

export async function upsertProductsBatchToCloud(
  products: ProductMaster[]
): Promise<boolean> {
  if (products.length === 0) return true;
  const supabase = await getAuthenticatedClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("products")
    .upsert(products.map(toProductDbRow));
  return !error;
}

export async function deleteProductFromCloud(id: string): Promise<boolean> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return false;

  const { error } = await supabase.from("products").delete().eq("id", id);
  return !error;
}

export async function upsertInvoiceToCloud(invoice: Invoice): Promise<boolean> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return false;

  const { error } = await supabase.from("invoices").upsert({
    id: invoice.id,
    invoice_number: invoice.invoiceNumber,
    issue_date: invoice.issueDate,
    consignee_name: invoice.consignee?.companyName || "",
    grand_total: invoice.grandTotal,
    currency: invoice.currency || "IDR",
    data: invoice,
    created_at: invoice.createdAt || new Date().toISOString(),
    updated_at: invoice.updatedAt || new Date().toISOString(),
  });
  return !error;
}

export async function deleteInvoiceFromCloud(id: string): Promise<boolean> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return false;

  const { error } = await supabase.from("invoices").delete().eq("id", id);
  return !error;
}

export async function upsertPoToCloud(po: PurchaseOrder): Promise<boolean> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return false;

  const { error } = await supabase.from("purchase_orders").upsert({
    id: po.id,
    po_number: po.poNumber,
    date_of_issued: po.dateOfIssued,
    vendor_name: po.vendor?.companyName || "",
    total_order: po.totalOrder,
    currency: po.currency || "IDR",
    data: po,
    created_at: po.createdAt || new Date().toISOString(),
    updated_at: po.updatedAt || new Date().toISOString(),
  });
  return !error;
}

export async function deletePoFromCloud(id: string): Promise<boolean> {
  const supabase = await getAuthenticatedClient();
  if (!supabase) return false;

  const { error } = await supabase.from("purchase_orders").delete().eq("id", id);
  return !error;
}

// Debounced write-through timers so rapid typing doesn't spam Supabase
const syncTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function scheduleCloudSync(
  timerKey: string,
  task: () => Promise<boolean>,
  onStatus?: (status: "syncing" | "synced" | "error") => void,
  delayMs = 600
): void {
  const existing = syncTimers.get(timerKey);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(async () => {
    syncTimers.delete(timerKey);
    const supabase = await getAuthenticatedClient();
    if (!supabase) return;
    onStatus?.("syncing");
    const ok = await task().catch(() => false);
    onStatus?.(ok ? "synced" : "error");
  }, delayMs);

  syncTimers.set(timerKey, timer);
}
