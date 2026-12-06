import React, { useEffect, useState } from "react";
import {
  Search,
  FolderOpen,
  Copy,
  Trash2,
  Calendar,
  User,
  Package,
  FileText,
} from "lucide-react";
import { useInvoiceStore } from "../../hooks/useInvoiceStore";
import { usePoStore } from "../../hooks/usePoStore";
import {
  loadInvoicesFromStorage,
  loadPosFromStorage,
  saveInvoicesToStorage,
  savePosToStorage,
} from "../../services/storage";
import {
  fetchCloudInvoices,
  fetchCloudPurchaseOrders,
} from "../../services/cloudSync";
import { Invoice, PurchaseOrder } from "../../models/types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

interface UnifiedHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "invoice" | "po";
}

export const UnifiedHistoryModal: React.FC<UnifiedHistoryModalProps> = ({
  isOpen,
  onClose,
  initialTab = "invoice",
}) => {
  const {
    invoice: activeInvoice,
    loadInvoice,
    duplicateInvoice,
    deleteInvoice,
  } = useInvoiceStore();
  const {
    activeMode,
    setActiveMode,
    po: activePo,
    loadPo,
    duplicatePo,
    deletePo,
  } = usePoStore();

  const [activeTab, setActiveTab] = useState<"invoice" | "po">(initialTab);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshAll = async () => {
    setInvoices(loadInvoicesFromStorage());
    setPos(loadPosFromStorage());
    setIsRefreshing(true);
    try {
      const [cloudInvoices, cloudPos] = await Promise.all([
        fetchCloudInvoices(),
        fetchCloudPurchaseOrders(),
      ]);
      if (cloudInvoices) {
        saveInvoicesToStorage(cloudInvoices);
        setInvoices(cloudInvoices);
      }
      if (cloudPos) {
        savePosToStorage(cloudPos);
        setPos(cloudPos);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      refreshAll();
    }
  }, [isOpen, initialTab]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredInvoices = invoices.filter((inv) => {
    if (!normalizedQuery) return true;
    return (
      inv.invoiceNumber.toLowerCase().includes(normalizedQuery) ||
      inv.consignee.companyName.toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredPos = pos.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.poNumber.toLowerCase().includes(normalizedQuery) ||
      item.vendor.companyName.toLowerCase().includes(normalizedQuery)
    );
  });

  const handleOpenInvoice = (inv: Invoice) => {
    setActiveMode("invoice");
    loadInvoice(inv);
    onClose();
  };

  const handleDuplicateInvoice = (inv: Invoice) => {
    setActiveMode("invoice");
    duplicateInvoice(inv);
    onClose();
  };

  const handleDeleteInvoice = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus arsip invoice ini?")) {
      deleteInvoice(id);
      refreshAll();
    }
  };

  const handleOpenPo = (item: PurchaseOrder) => {
    setActiveMode("po");
    loadPo(item);
    onClose();
  };

  const handleDuplicatePo = (item: PurchaseOrder) => {
    setActiveMode("po");
    duplicatePo(item);
    onClose();
  };

  const handleDeletePo = (id: string) => {
    if (confirm("Hapus Purchase Order ini dari riwayat?")) {
      deletePo(id);
      refreshAll();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Riwayat Dokumen (Invoice & Purchase Order)"
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {/* Tabs + Sync Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center rounded-md border border-apple-hairline bg-apple-parchment/70 p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab("invoice")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "invoice"
                  ? "bg-white text-apple-blue shadow-xs"
                  : "text-apple-ink-muted hover:text-apple-ink"
              }`}
            >
              Invoice ({invoices.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("po")}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                activeTab === "po"
                  ? "bg-white text-apple-blue shadow-xs"
                  : "text-apple-ink-muted hover:text-apple-ink"
              }`}
            >
              Purchase Order ({pos.length})
            </button>
          </div>

          {isRefreshing && (
            <span className="text-[11px] font-medium text-apple-blue">
              Menyinkronkan riwayat dari cloud...
            </span>
          )}
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-apple-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              activeTab === "invoice"
                ? "Cari berdasarkan nomor invoice atau nama pemesan..."
                : "Cari berdasarkan nomor PO atau nama vendor..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-apple-parchment/60 border border-apple-hairline rounded-md pl-9 pr-4 py-2 text-sm text-apple-ink placeholder:text-apple-ink-muted/60 focus:outline-none focus:ring-1 focus:ring-apple-blue"
          />
        </div>

        {/* Document List */}
        {activeTab === "invoice" ? (
          <div className="max-h-[55vh] overflow-y-auto space-y-2 pr-1">
            {filteredInvoices.length === 0 ? (
              <div className="py-12 text-center text-apple-ink-muted text-sm">
                Tidak ada arsip invoice yang ditemukan.
              </div>
            ) : (
              filteredInvoices.map((inv) => {
                const isCurrent =
                  activeMode === "invoice" && inv.id === activeInvoice.id;
                const isUsd = inv.currency === "USD";
                const totalFmt = isUsd
                  ? `$ ${inv.grandTotal.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : `Rp ${inv.grandTotal.toLocaleString("id-ID")}`;

                return (
                  <div
                    key={inv.id}
                    className={`p-4 border rounded-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm ${
                      isCurrent
                        ? "bg-blue-50/50 border-apple-blue/40"
                        : "bg-white border-apple-hairline hover:border-apple-blue/50"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-apple-ink tracking-tight">
                          {inv.invoiceNumber}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm bg-blue-50 text-apple-blue border border-blue-200">
                          {inv.pageOrientation}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-apple-blue text-white">
                            AKTIF
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-apple-ink-muted">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {inv.consignee.companyName || "Tanpa Nama Klien"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {inv.issueDate}
                        </span>
                        <span className="flex items-center gap-1">
                          <Package className="w-3 h-3" />
                          {inv.items.length} item ({inv.totalQuantity} pcs)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] uppercase text-apple-ink-muted block">
                          Total Nilai
                        </span>
                        <span className="text-sm font-bold text-apple-blue">
                          {totalFmt}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="primary"
                          icon={<FolderOpen className="w-3 h-3" />}
                          onClick={() => handleOpenInvoice(inv)}
                          title="Buka invoice ke editor"
                        >
                          Buka
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Copy className="w-3 h-3" />}
                          onClick={() => handleDuplicateInvoice(inv)}
                          title="Duplikat sebagai invoice baru dengan nomor urut berikutnya"
                        >
                          Duplikat
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInvoice(inv.id)}
                          className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-sm transition-colors"
                          title="Hapus dari riwayat"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="max-h-[55vh] overflow-y-auto space-y-2 pr-1">
            {filteredPos.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-apple-hairline rounded-md text-xs text-apple-ink-muted">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
                Tidak ada arsip Purchase Order yang ditemukan.
              </div>
            ) : (
              filteredPos.map((item) => {
                const isCurrent = activeMode === "po" && item.id === activePo.id;
                const isUsd = item.currency === "USD";
                const totalFmt = isUsd
                  ? `$ ${item.totalOrder.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : `IDR ${item.totalOrder.toLocaleString("id-ID")}`;

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-md border flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                      isCurrent
                        ? "bg-blue-50/50 border-apple-blue/40"
                        : "bg-white border-apple-hairline hover:bg-apple-parchment/50"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-apple-ink">
                          {item.poNumber}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm bg-blue-50 text-apple-blue border border-blue-200">
                          {item.pageOrientation}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-apple-blue text-white">
                            AKTIF
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-apple-ink-muted">
                        Vendor: <strong>{item.vendor.companyName || "-"}</strong> •{" "}
                        {item.items.length} item • Total:{" "}
                        <strong className="text-apple-ink">{totalFmt}</strong>
                      </div>
                      <div className="text-[10px] text-gray-400">
                        Issued: {item.dateOfIssued} • Delivered: {item.dateOfDelivered}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="primary"
                        icon={<FolderOpen className="w-3.5 h-3.5" />}
                        onClick={() => handleOpenPo(item)}
                      >
                        Buka
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Copy className="w-3.5 h-3.5" />}
                        onClick={() => handleDuplicatePo(item)}
                        title="Duplikat PO dengan nomor baru"
                      >
                        Duplikat
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleDeletePo(item.id)}
                        className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                        title="Hapus dari riwayat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
