import { CompanyProfile, Invoice, InvoiceTemplate, PurchaseOrder } from "../models/types";
import { getOfflineItem, setOfflineItem } from "./indexedDb";

const SETTINGS_KEY = "cvsabila_settings";
const INVOICES_KEY = "cvsabila_invoices";
const TEMPLATES_KEY = "cvsabila_templates";
const PO_KEY = "cvsabila_purchase_orders";

// Company Profile Persistence
export function saveProfileToStorage(profile: CompanyProfile): void {
  try {
    setOfflineItem(SETTINGS_KEY, profile);
  } catch (err) {
    console.error("Failed to save profile to storage:", err);
  }
}

export function loadProfileFromStorage(): CompanyProfile | null {
  try {
    return getOfflineItem<CompanyProfile>(SETTINGS_KEY);
  } catch (err) {
    console.error("Failed to load profile from storage:", err);
    return null;
  }
}

// Invoices Archive & History Persistence
export function saveInvoicesToStorage(invoices: Invoice[]): void {
  try {
    setOfflineItem(INVOICES_KEY, invoices);
  } catch (err) {
    console.error("Failed to save invoices to storage:", err);
  }
}

export function loadInvoicesFromStorage(): Invoice[] {
  try {
    return getOfflineItem<Invoice[]>(INVOICES_KEY) || [];
  } catch (err) {
    console.error("Failed to load invoices from storage:", err);
    return [];
  }
}

export function saveInvoiceToHistory(invoice: Invoice): void {
  try {
    const existing = loadInvoicesFromStorage();
    const index = existing.findIndex((inv) => inv.id === invoice.id);
    let updated: Invoice[];
    if (index >= 0) {
      updated = [...existing];
      updated[index] = invoice;
    } else {
      updated = [invoice, ...existing];
    }
    saveInvoicesToStorage(updated);
  } catch (err) {
    console.error("Failed to save invoice to history:", err);
  }
}

export function deleteInvoiceFromHistory(id: string): void {
  try {
    const existing = loadInvoicesFromStorage();
    const filtered = existing.filter((inv) => inv.id !== id);
    saveInvoicesToStorage(filtered);
  } catch (err) {
    console.error("Failed to delete invoice from history:", err);
  }
}

// Templates / Memory Persistence
export function saveTemplate(template: InvoiceTemplate): void {
  try {
    const existing = loadTemplates();
    const index = existing.findIndex((t) => t.id === template.id);
    let updated: InvoiceTemplate[];
    if (index >= 0) {
      updated = [...existing];
      updated[index] = template;
    } else {
      updated = [template, ...existing];
    }
    setOfflineItem(TEMPLATES_KEY, updated);
  } catch (err) {
    console.error("Failed to save template:", err);
  }
}

export function loadTemplates(): InvoiceTemplate[] {
  try {
    return getOfflineItem<InvoiceTemplate[]>(TEMPLATES_KEY) || [];
  } catch (err) {
    console.error("Failed to load templates:", err);
    return [];
  }
}

export function deleteTemplate(id: string): void {
  try {
    const existing = loadTemplates();
    const filtered = existing.filter((t) => t.id !== id);
    setOfflineItem(TEMPLATES_KEY, filtered);
  } catch (err) {
    console.error("Failed to delete template:", err);
  }
}

// Purchase Orders Archive & History Persistence
export function savePosToStorage(pos: PurchaseOrder[]): void {
  try {
    setOfflineItem(PO_KEY, pos);
  } catch (err) {
    console.error("Failed to save purchase orders to storage:", err);
  }
}

export function loadPosFromStorage(): PurchaseOrder[] {
  try {
    return getOfflineItem<PurchaseOrder[]>(PO_KEY) || [];
  } catch (err) {
    console.error("Failed to load purchase orders from storage:", err);
    return [];
  }
}

export function savePoToHistory(po: PurchaseOrder): void {
  try {
    const existing = loadPosFromStorage();
    const index = existing.findIndex((item) => item.id === po.id);
    let updated: PurchaseOrder[];
    if (index >= 0) {
      updated = [...existing];
      updated[index] = po;
    } else {
      updated = [po, ...existing];
    }
    savePosToStorage(updated);
  } catch (err) {
    console.error("Failed to save purchase order to history:", err);
  }
}

export function deletePoFromHistory(id: string): void {
  try {
    const existing = loadPosFromStorage();
    const filtered = existing.filter((item) => item.id !== id);
    savePosToStorage(filtered);
  } catch (err) {
    console.error("Failed to delete purchase order from history:", err);
  }
}
