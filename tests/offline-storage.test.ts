import { describe, expect, it, beforeEach } from "bun:test";
import {
  clearOfflineMemoryCacheForTests,
  getOfflineItem,
  initOfflineStorage,
  setOfflineItem,
} from "../src/services/indexedDb";
import {
  buildFullBackupContainer,
  parseFullBackupJson,
  restoreFullBackup,
} from "../src/services/fullBackup";
import { DEFAULT_INITIAL_PRODUCTS } from "../src/services/productCatalog";
import { compressImageDataUrl } from "../src/services/imagePicker";

describe("Offline IndexedDB Storage, Image Compression & Full Backup", () => {
  beforeEach(async () => {
    clearOfflineMemoryCacheForTests();
    await initOfflineStorage();
  });

  it("should store and retrieve items via offline storage cache", () => {
    setOfflineItem("cv_sabila_product_catalog_v1", DEFAULT_INITIAL_PRODUCTS);
    const loaded = getOfflineItem<typeof DEFAULT_INITIAL_PRODUCTS>(
      "cv_sabila_product_catalog_v1"
    );
    expect(loaded).not.toBeNull();
    expect(loaded?.length).toBe(DEFAULT_INITIAL_PRODUCTS.length);
  });

  it("should preserve SVG data URLs without raster corruption", async () => {
    const svg = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'></svg>";
    const result = await compressImageDataUrl(svg);
    expect(result).toBe(svg);
  });

  it("should build, serialize, parse, and restore a valid FullBackupContainer", async () => {
    setOfflineItem("cv_sabila_product_catalog_v1", DEFAULT_INITIAL_PRODUCTS);
    const backup = buildFullBackupContainer();

    expect(backup.type).toBe("cvsabila-full-backup");
    expect(backup.products.length).toBe(DEFAULT_INITIAL_PRODUCTS.length);

    const rawJson = JSON.stringify(backup);
    const parsed = parseFullBackupJson(rawJson);
    expect(parsed.companyName).toBe(backup.companyName);

    clearOfflineMemoryCacheForTests();
    await initOfflineStorage();
    await restoreFullBackup(parsed);

    const restoredProducts = getOfflineItem<typeof DEFAULT_INITIAL_PRODUCTS>(
      "cv_sabila_product_catalog_v1"
    );
    expect(restoredProducts?.length).toBe(DEFAULT_INITIAL_PRODUCTS.length);
  });
});
