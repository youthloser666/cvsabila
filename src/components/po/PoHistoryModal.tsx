import React, { useEffect, useState } from "react";
import { Copy, Trash2, FileText, FolderOpen } from "lucide-react";
import { usePoStore } from "../../hooks/usePoStore";
import { loadPosFromStorage, savePosToStorage } from "../../services/storage";
import { fetchCloudPurchaseOrders } from "../../services/cloudSync";
import { PurchaseOrder } from "../../models/types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

interface PoHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PoHistoryModal: React.FC<PoHistoryModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { po: activePo, loadPo, duplicatePo, deletePo } = usePoStore();
  const [history, setHistory] = useState<PurchaseOrder[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshList = async () => {
    setHistory(loadPosFromStorage());
    setIsRefreshing(true);
    try {
      const cloudPos = await fetchCloudPurchaseOrders();
      if (cloudPos) {
        savePosToStorage(cloudPos);
        setHistory(cloudPos);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      refreshList();
    }
  }, [isOpen]);

  const handleLoad = (item: PurchaseOrder) => {
    loadPo(item);
    onClose();
  };

  const handleDuplicate = (item: PurchaseOrder) => {
    duplicatePo(item);
    onClose();
  };

  const handleDelete = (id: string) => {
    if (confirm("Hapus Purchase Order ini dari riwayat?")) {
      deletePo(id);
      refreshList();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Riwayat Purchase Order (PO)"
      maxWidth="xl"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-apple-ink-muted">
            Daftar Purchase Order yang tersimpan di cloud &amp; cache lokal.
          </p>
          {isRefreshing && (
            <span className="text-[11px] font-medium text-apple-blue">
              Menyinkronkan...
            </span>
          )}
        </div>

        {history.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-apple-hairline rounded-md text-xs text-apple-ink-muted">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
            Belum ada Purchase Order tersimpan di riwayat.
          </div>
        ) : (
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {history.map((item) => {
              const isCurrent = item.id === activePo.id;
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
                  className={`p-3 rounded-md border flex items-center justify-between transition-colors ${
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

                  <div className="flex items-center gap-1.5">
                    {!isCurrent && (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<FolderOpen className="w-3.5 h-3.5" />}
                        onClick={() => handleLoad(item)}
                      >
                        Buka
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Copy className="w-3.5 h-3.5" />}
                      onClick={() => handleDuplicate(item)}
                      title="Duplikat PO dengan nomor baru"
                    >
                      Duplikat
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                      title="Hapus dari riwayat"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
};
