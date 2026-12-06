import { create } from "zustand";
import { DEFAULT_COMPANY_PROFILE } from "../assets/svk-logo";
import {
  calculatePoLineAmount,
  calculatePoTotals,
  generateNextPoNumber,
} from "../models/schemas";
import {
  CompanyProfile,
  Currency,
  DocumentMode,
  PageOrientation,
  PlaceOfDelivery,
  PoTerms,
  PurchaseOrder,
  PurchaseOrderItem,
  VendorInfo,
} from "../models/types";
import {
  deletePoFromHistory,
  loadPosFromStorage,
  loadProfileFromStorage,
  savePoToHistory,
  savePosToStorage,
} from "../services/storage";
import {
  deletePoFromCloud,
  scheduleCloudSync,
  upsertPoToCloud,
} from "../services/cloudSync";
import { useAuthStore } from "./useAuthStore";
import { useProductStore } from "./useProductStore";

export const DEFAULT_PO_NOTES: string[] = [
  "Mohon diperhatikan waktu pengiriman yang sudah ditentukan berdasarkan kesepakatan bersama",
  "Mohon diperhatikan kualitas produk harus SESUAI, tidak ada kualitas yang berubah setelah sampe gudang.",
];

export const DEFAULT_PO_REMARKS: string[] = [
  "Nomor PO harus muncul pada Surat Jalan, Bukti Terima Barang dan Invoice",
  "Untuk kepentingan administrasi, mohon kirimkan kembali PO paling lambat sehari setelah PO diterima dan ditandatangani oleh vendor.",
  "Seluruh item dalam pesanan harus sesuai dengan spesifikasi master sample",
  "Apabila ditemukan item yang rusak/tidak sesuai spesifikasi WAJIB diperbaiki/diganti oleh supplier",
];

export const SAMPLE_PO_ITEMS: PurchaseOrderItem[] = [
  {
    id: "po-item-1",
    sequenceNo: 1,
    project: "SMK-14",
    productCode: "ST - 005",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 10,
    dimW: 18,
    dimH: 3,
    quantity: 22,
    unit: "PCS",
    unitPrice: 10000,
    discountPercent: 0,
    amount: 220000,
    photoUrl: null,
  },
  {
    id: "po-item-2",
    sequenceNo: 2,
    project: "SMK-14",
    productCode: "ST - 006",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 10.5,
    dimW: 10.5,
    dimH: 3.8,
    quantity: 22,
    unit: "PCS",
    unitPrice: 6000,
    discountPercent: 0,
    amount: 132000,
    photoUrl: null,
  },
  {
    id: "po-item-3",
    sequenceNo: 3,
    project: "SMK-14",
    productCode: "ST - 008",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 10,
    dimW: 9,
    dimH: 1.7,
    quantity: 22,
    unit: "PCS",
    unitPrice: 5500,
    discountPercent: 0,
    amount: 121000,
    photoUrl: null,
  },
  {
    id: "po-item-4",
    sequenceNo: 4,
    project: "SMK-14",
    productCode: "ST - 011",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 7.7,
    dimW: 12,
    dimH: 1.7,
    quantity: 22,
    unit: "PCS",
    unitPrice: 7000,
    discountPercent: 0,
    amount: 154000,
    photoUrl: null,
  },
  {
    id: "po-item-5",
    sequenceNo: 5,
    project: "SMK-14",
    productCode: "ST - 013",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 10.3,
    dimW: 10.3,
    dimH: 3.5,
    quantity: 22,
    unit: "PCS",
    unitPrice: 6000,
    discountPercent: 0,
    amount: 132000,
    photoUrl: null,
  },
  {
    id: "po-item-6",
    sequenceNo: 6,
    project: "SMK-14",
    productCode: "ST - 021",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 8.3,
    dimW: 11,
    dimH: 2.2,
    quantity: 22,
    unit: "PCS",
    unitPrice: 5500,
    discountPercent: 0,
    amount: 121000,
    photoUrl: null,
  },
  {
    id: "po-item-7",
    sequenceNo: 7,
    project: "SMK-14",
    productCode: "ST - 026",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 10.2,
    dimW: 20.3,
    dimH: 1.5,
    quantity: 22,
    unit: "PCS",
    unitPrice: 10000,
    discountPercent: 0,
    amount: 220000,
    photoUrl: null,
  },
  {
    id: "po-item-8",
    sequenceNo: 8,
    project: "SMK-14",
    productCode: "ST - 020",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 12,
    dimW: 10,
    dimH: 2,
    quantity: 22,
    unit: "PCS",
    unitPrice: 7000,
    discountPercent: 0,
    amount: 154000,
    photoUrl: null,
  },
  {
    id: "po-item-9",
    sequenceNo: 9,
    project: "SMK-14",
    productCode: "ST - 022",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 11,
    dimW: 11,
    dimH: 1.7,
    quantity: 22,
    unit: "PCS",
    unitPrice: 6000,
    discountPercent: 0,
    amount: 132000,
    photoUrl: null,
  },
  {
    id: "po-item-10",
    sequenceNo: 10,
    project: "SMK-14",
    productCode: "ST - 016",
    description: "Serving Plate Capiz Shell",
    dimDia: null,
    dimL: 14,
    dimW: 14,
    dimH: 1.5,
    quantity: 22,
    unit: "PCS",
    unitPrice: 10000,
    discountPercent: 0,
    amount: 220000,
    photoUrl: null,
  },
  {
    id: "po-item-11",
    sequenceNo: 11,
    project: "SMK-14",
    productCode: "SC - 004",
    description: "Coaster Capiz Shell",
    dimDia: null,
    dimL: 10,
    dimW: 10,
    dimH: 0.5,
    quantity: 105,
    unit: "PCS",
    unitPrice: 4500,
    discountPercent: 0,
    amount: 472500,
    photoUrl: null,
  },
];

export function createSamplePo(
  profile: CompanyProfile,
  poNumber = "PO.014/SMK-V/2026"
): PurchaseOrder {
  const items = [...SAMPLE_PO_ITEMS];
  const { subTotal, totalOrder, dpAmount, balanceAmount } = calculatePoTotals(
    items,
    50
  );

  return {
    id: "po-" + Date.now(),
    poNumber,
    title: "PURCHASE ORDER",
    dateOfIssued: "2026-05-18",
    dateOfDelivered: "2026-05-28",
    vendor: {
      companyName: "BAIHAQI",
      address: "BONDOWOSO",
      phone: "",
    },
    placeOfDelivery: {
      companyName: profile.companyName,
      address: profile.address,
      cityRegion: profile.cityRegion,
      phone: profile.phone,
    },
    currency: "IDR",
    items,
    subTotal,
    totalOrder,
    dpPercent: 50,
    dpAmount,
    balanceAmount,
    notes: [...DEFAULT_PO_NOTES],
    remarks: [...DEFAULT_PO_REMARKS],
    terms: {
      paymentTerms: "DP 50% , Balance 50%",
      deliveryBy: "VENDOR",
      packingBy: "VENDOR",
    },
    orderedBy: "Purchase",
    confirmedBy: "Supplier",
    pageOrientation: "portrait",
    status: "draft",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function createDefaultPo(
  profile: CompanyProfile,
  poNumber = "PO.014/SMK-V/2026"
): PurchaseOrder {
  const today = new Date().toISOString().split("T")[0];
  const delivery = new Date(Date.now() + 10 * 86400000)
    .toISOString()
    .split("T")[0];

  return {
    id: "po-" + Date.now(),
    poNumber,
    title: "PURCHASE ORDER",
    dateOfIssued: today,
    dateOfDelivered: delivery,
    vendor: {
      companyName: "",
      address: "",
      phone: "",
    },
    placeOfDelivery: {
      companyName: profile.companyName,
      address: profile.address,
      cityRegion: profile.cityRegion,
      phone: profile.phone,
    },
    currency: "IDR",
    items: [],
    subTotal: 0,
    totalOrder: 0,
    dpPercent: 50,
    dpAmount: 0,
    balanceAmount: 0,
    notes: [...DEFAULT_PO_NOTES],
    remarks: [...DEFAULT_PO_REMARKS],
    terms: {
      paymentTerms: "DP 50% , Balance 50%",
      deliveryBy: "VENDOR",
      packingBy: "VENDOR",
    },
    orderedBy: "Purchase",
    confirmedBy: "Supplier",
    pageOrientation: "portrait",
    status: "draft",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

interface PoStore {
  activeMode: DocumentMode;
  po: PurchaseOrder;
  zoom: number;

  setActiveMode: (mode: DocumentMode) => void;
  setZoom: (zoom: number) => void;
  setPoOrientation: (orientation: PageOrientation) => void;
  updatePoMetadata: (data: {
    poNumber?: string;
    dateOfIssued?: string;
    dateOfDelivered?: string;
  }) => void;
  setCurrencyAndSync: (currency: Currency) => void;
  updateVendor: (vendor: Partial<VendorInfo>) => void;
  updatePlaceOfDelivery: (place: Partial<PlaceOfDelivery>) => void;

  addPoItem: (
    item: Omit<PurchaseOrderItem, "id" | "sequenceNo" | "amount">
  ) => void;
  updatePoItem: (id: string, item: Partial<PurchaseOrderItem>) => void;
  removePoItem: (id: string) => void;

  setDpPercent: (percent: number) => void;
  updateNotes: (notes: string[]) => void;
  resetDefaultNotes: () => void;
  updateRemarks: (remarks: string[]) => void;
  resetDefaultRemarks: () => void;
  updatePoTerms: (terms: Partial<PoTerms>) => void;
  updateSigners: (data: { orderedBy?: string; confirmedBy?: string }) => void;

  createNewPo: () => void;
  loadPo: (po: PurchaseOrder) => void;
  duplicatePo: (source: PurchaseOrder) => void;
  deletePo: (id: string) => void;
  resetToSamplePo: () => void;
  hydrateFromCloud: (pos: PurchaseOrder[]) => void;
}

export const usePoStore = create<PoStore>((set, get) => {
  const initialProfile = loadProfileFromStorage() || DEFAULT_COMPANY_PROFILE;
  const storedPos = loadPosFromStorage();
  const initialPo =
    storedPos.length > 0 ? storedPos[0] : createDefaultPo(initialProfile);

  const recompute = (po: PurchaseOrder): PurchaseOrder => {
    const updatedItems = po.items.map((item, index) => ({
      ...item,
      sequenceNo: index + 1,
      amount: calculatePoLineAmount(
        item.unitPrice,
        item.quantity,
        item.discountPercent
      ),
    }));
    const { subTotal, totalOrder, dpAmount, balanceAmount } = calculatePoTotals(
      updatedItems,
      po.dpPercent
    );
    const updated: PurchaseOrder = {
      ...po,
      items: updatedItems,
      subTotal,
      totalOrder,
      dpAmount,
      balanceAmount,
      updatedAt: new Date().toISOString(),
    };
    savePoToHistory(updated);
    scheduleCloudSync(
      `po:${updated.id}`,
      () => upsertPoToCloud(updated),
      (status) => useAuthStore.getState().setCloudSyncStatus(status, new Date().toISOString())
    );
    return updated;
  };

  return {
    activeMode: "invoice",
    po: initialPo,
    zoom: 1.0,

    setActiveMode: (activeMode) => set({ activeMode }),

    setZoom: (zoom) => set({ zoom: Math.min(Math.max(zoom, 0.4), 2.0) }),

    setPoOrientation: (pageOrientation) => {
      set((state) => ({
        po: recompute({ ...state.po, pageOrientation }),
      }));
    },

    updatePoMetadata: (meta) => {
      set((state) => ({
        po: recompute({ ...state.po, ...meta }),
      }));
    },

    setCurrencyAndSync: (newCurrency) => {
      set((state) => {
        const catalog = useProductStore.getState().products;
        const fallbackRate = 15000;
        const syncedItems = state.po.items.map((item) => {
          const matched = catalog.find(
            (p) =>
              p.code.trim().toUpperCase() ===
              item.productCode.trim().toUpperCase()
          );
          let unitPrice = item.unitPrice;
          if (newCurrency === "USD") {
            if (matched && matched.priceUsd != null && matched.priceUsd > 0) {
              unitPrice = matched.priceUsd;
            } else {
              unitPrice = Number((item.unitPrice / fallbackRate).toFixed(2));
            }
          } else {
            if (matched && matched.priceIdr > 0) {
              unitPrice = matched.priceIdr;
            } else {
              unitPrice = Math.round(item.unitPrice * fallbackRate);
            }
          }
          return { ...item, unitPrice };
        });

        return {
          po: recompute({
            ...state.po,
            currency: newCurrency,
            items: syncedItems,
          }),
        };
      });
    },

    updateVendor: (vendorData) => {
      set((state) => ({
        po: recompute({
          ...state.po,
          vendor: { ...state.po.vendor, ...vendorData },
        }),
      }));
    },

    updatePlaceOfDelivery: (placeData) => {
      set((state) => ({
        po: recompute({
          ...state.po,
          placeOfDelivery: { ...state.po.placeOfDelivery, ...placeData },
        }),
      }));
    },

    addPoItem: (itemData) => {
      set((state) => {
        const newItem: PurchaseOrderItem = {
          ...itemData,
          id: "po-item-" + Date.now(),
          sequenceNo: state.po.items.length + 1,
          amount: calculatePoLineAmount(
            itemData.unitPrice,
            itemData.quantity,
            itemData.discountPercent
          ),
        };
        return {
          po: recompute({
            ...state.po,
            items: [...state.po.items, newItem],
          }),
        };
      });
    },

    updatePoItem: (id, itemData) => {
      set((state) => ({
        po: recompute({
          ...state.po,
          items: state.po.items.map((it) =>
            it.id === id ? { ...it, ...itemData } : it
          ),
        }),
      }));
    },

    removePoItem: (id) => {
      set((state) => ({
        po: recompute({
          ...state.po,
          items: state.po.items.filter((it) => it.id !== id),
        }),
      }));
    },

    setDpPercent: (percent) => {
      const clamped = Math.min(Math.max(percent, 0), 100);
      set((state) => ({
        po: recompute({
          ...state.po,
          dpPercent: clamped,
          terms: {
            ...state.po.terms,
            paymentTerms: `DP ${clamped}% , Balance ${100 - clamped}%`,
          },
        }),
      }));
    },

    updateNotes: (notes) => {
      set((state) => ({
        po: recompute({ ...state.po, notes }),
      }));
    },

    resetDefaultNotes: () => {
      set((state) => ({
        po: recompute({ ...state.po, notes: [...DEFAULT_PO_NOTES] }),
      }));
    },

    updateRemarks: (remarks) => {
      set((state) => ({
        po: recompute({ ...state.po, remarks }),
      }));
    },

    resetDefaultRemarks: () => {
      set((state) => ({
        po: recompute({ ...state.po, remarks: [...DEFAULT_PO_REMARKS] }),
      }));
    },

    updatePoTerms: (termsData) => {
      set((state) => ({
        po: recompute({
          ...state.po,
          terms: { ...state.po.terms, ...termsData },
        }),
      }));
    },

    updateSigners: (data) => {
      set((state) => ({
        po: recompute({ ...state.po, ...data }),
      }));
    },

    createNewPo: () => {
      const profile = loadProfileFromStorage() || DEFAULT_COMPANY_PROFILE;
      const history = loadPosFromStorage();
      const existingNumbers = [
        ...history.map((p) => p.poNumber),
        get().po.poNumber,
      ].filter(Boolean);
      const nextNumber = generateNextPoNumber(existingNumbers);
      const fresh = createDefaultPo(profile, nextNumber);
      set({ po: recompute(fresh) });
    },

    loadPo: (selectedPo) => set({ po: selectedPo }),

    duplicatePo: (source) => {
      const history = loadPosFromStorage();
      const existingNumbers = [
        ...history.map((p) => p.poNumber),
        get().po.poNumber,
        source.poNumber,
      ].filter(Boolean);
      const nextNumber = generateNextPoNumber(existingNumbers);
      const duplicated: PurchaseOrder = {
        ...source,
        id: "po-" + Date.now(),
        poNumber: nextNumber,
        dateOfIssued: new Date().toISOString().split("T")[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      set({ po: recompute(duplicated) });
    },

    deletePo: (id) => {
      deletePoFromHistory(id);
      deletePoFromCloud(id).catch(() => {});
      const history = loadPosFromStorage();
      if (history.length > 0) {
        set({ po: history[0] });
      } else {
        const profile = loadProfileFromStorage() || DEFAULT_COMPANY_PROFILE;
        const fresh = createDefaultPo(profile);
        set({ po: recompute(fresh) });
      }
    },

    resetToSamplePo: () => {
      const profile = loadProfileFromStorage() || DEFAULT_COMPANY_PROFILE;
      const sample = createSamplePo(profile);
      set({ po: recompute(sample) });
    },

    hydrateFromCloud: (cloudPos) => {
      if (cloudPos.length === 0) return;
      savePosToStorage(cloudPos);
      set((state) => {
        const matchedActive = cloudPos.find((p) => p.id === state.po.id);
        return { po: matchedActive || cloudPos[0] };
      });
    },
  };
});
