import { DEFAULT_COMPANY_PROFILE, SVK_DEFAULT_LOGO_SVG } from "../assets/svk-logo";
import {
  CompanyProfile,
  Invoice,
  ProductMaster,
  PurchaseOrder,
} from "../models/types";
import {
  isBase64ImageDataUrl,
  isCloudinaryConfigured,
  isRemoteImageUrl,
  uploadAssetOrFallback,
} from "./cloudinary";
import {
  upsertInvoiceToCloud,
  upsertPoToCloud,
  upsertProductsBatchToCloud,
  upsertProfileToCloud,
} from "./cloudSync";
import { loadProductsFromStorage, saveProductsToStorage } from "./productCatalog";
import {
  loadInvoicesFromStorage,
  loadPosFromStorage,
  loadProfileFromStorage,
  saveInvoicesToStorage,
  savePosToStorage,
  saveProfileToStorage,
} from "./storage";

export interface MigrationSummary {
  uploadedImages: number;
  migratedProfile: boolean;
  migratedProducts: number;
  migratedInvoices: number;
  migratedPos: number;
}

export async function migrateLocalDataToCloud(
  onProgress?: (status: string) => void
): Promise<MigrationSummary> {
  const imageCache = new Map<string, string>();
  let uploadedImages = 0;
  const cloudinaryReady = isCloudinaryConfigured();

  const resolveMediaUrl = async (
    url: string | null | undefined,
    folder: string,
    skipDefaultLogo = false
  ): Promise<string | null | undefined> => {
    if (!url) return url;
    if (isRemoteImageUrl(url)) return url;
    if (skipDefaultLogo && url === SVK_DEFAULT_LOGO_SVG) return url;
    if (!isBase64ImageDataUrl(url) || !cloudinaryReady) return url;

    const cached = imageCache.get(url);
    if (cached) return cached;

    onProgress?.(`Mengunggah gambar ke Cloudinary (${folder})...`);
    const uploaded = await uploadAssetOrFallback(url, folder, url);
    if (uploaded && uploaded !== url && isRemoteImageUrl(uploaded)) {
      imageCache.set(url, uploaded);
      uploadedImages++;
    }
    return uploaded;
  };

  onProgress?.("Memproses Profil Perusahaan & Branding...");
  const localProfile = loadProfileFromStorage() || DEFAULT_COMPANY_PROFILE;
  const migratedLogo = await resolveMediaUrl(
    localProfile.logoDataUrl,
    "branding",
    true
  );
  const migratedSig = await resolveMediaUrl(
    localProfile.defaultSignature,
    "branding"
  );
  const nextProfile: CompanyProfile = {
    ...localProfile,
    logoDataUrl: migratedLogo || localProfile.logoDataUrl,
    defaultSignature: migratedSig || localProfile.defaultSignature,
  };
  saveProfileToStorage(nextProfile);
  const profileOk = await upsertProfileToCloud(nextProfile);

  onProgress?.("Memproses Master Katalog Barang...");
  const localProducts = loadProductsFromStorage();
  const nextProducts: ProductMaster[] = [];
  for (let i = 0; i < localProducts.length; i++) {
    const p = localProducts[i];
    const nextPhoto = await resolveMediaUrl(p.photoUrl, "products");
    nextProducts.push({ ...p, photoUrl: nextPhoto ?? null });
  }
  saveProductsToStorage(nextProducts);
  const productsOk = await upsertProductsBatchToCloud(nextProducts);

  onProgress?.("Memproses Riwayat Invoice...");
  const localInvoices = loadInvoicesFromStorage();
  const nextInvoices: Invoice[] = [];
  let invoicesCount = 0;
  for (const inv of localInvoices) {
    const shipperLogo = await resolveMediaUrl(
      inv.shipper?.logoDataUrl,
      "branding",
      true
    );
    const sigUrl = await resolveMediaUrl(inv.shipperSignatureUrl, "branding");
    const nextItems = [];
    for (const it of inv.items) {
      const nextPhoto = await resolveMediaUrl(it.photoUrl, "products");
      nextItems.push({ ...it, photoUrl: nextPhoto ?? null });
    }
    const updatedInv: Invoice = {
      ...inv,
      shipper: {
        ...inv.shipper,
        logoDataUrl: shipperLogo || inv.shipper?.logoDataUrl,
      },
      shipperSignatureUrl: sigUrl ?? null,
      items: nextItems,
    };
    nextInvoices.push(updatedInv);
    const ok = await upsertInvoiceToCloud(updatedInv);
    if (ok) invoicesCount++;
  }
  saveInvoicesToStorage(nextInvoices);

  onProgress?.("Memproses Riwayat Purchase Order...");
  const localPos = loadPosFromStorage();
  const nextPos: PurchaseOrder[] = [];
  let posCount = 0;
  for (const po of localPos) {
    const nextItems = [];
    for (const it of po.items) {
      const nextPhoto = await resolveMediaUrl(it.photoUrl, "products");
      nextItems.push({ ...it, photoUrl: nextPhoto ?? null });
    }
    const updatedPo: PurchaseOrder = { ...po, items: nextItems };
    nextPos.push(updatedPo);
    const ok = await upsertPoToCloud(updatedPo);
    if (ok) posCount++;
  }
  savePosToStorage(nextPos);

  onProgress?.("Migrasi selesai!");
  return {
    uploadedImages,
    migratedProfile: profileOk,
    migratedProducts: productsOk ? nextProducts.length : 0,
    migratedInvoices: invoicesCount,
    migratedPos: posCount,
  };
}
