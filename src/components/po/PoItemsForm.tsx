import React, { useState } from "react";
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  PlusCircle,
} from "lucide-react";
import { usePoStore } from "../../hooks/usePoStore";
import { useProductStore } from "../../hooks/useProductStore";
import { calculatePoLineBreakdown } from "../../models/schemas";
import { ItemCatalogPreviewCard } from "../editor/ItemCatalogPreviewCard";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

export const PoItemsForm: React.FC = () => {
  const { po, addPoItem, updatePoItem, removePoItem } = usePoStore();
  const { products, openCreateModal } = useProductStore();

  const findCatalogMatch = (productCode: string, description: string) => {
    const codeNorm = productCode.trim().toUpperCase();
    const descNorm = description.trim().toLowerCase();
    return (
      products.find(
        (p) =>
          p.code.trim().toUpperCase() === codeNorm &&
          p.description.trim().toLowerCase() === descNorm
      ) ||
      products.find((p) => p.code.trim().toUpperCase() === codeNorm)
    );
  };

  const [expandedItemIds, setExpandedItemIds] = useState<Record<string, boolean>>({});
  const isUsd = po.currency === "USD";

  const toggleExpand = (itemId: string) => {
    setExpandedItemIds((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const handleAddNewItem = () => {
    const firstProduct = products[0];
    if (firstProduct) {
      const unitPrice =
        isUsd && firstProduct.priceUsd != null
          ? firstProduct.priceUsd
          : firstProduct.priceIdr;

      addPoItem({
        project: "SMK-14",
        productCode: firstProduct.code,
        description: firstProduct.description,
        dimDia: firstProduct.dimDia,
        dimL: firstProduct.dimL,
        dimW: firstProduct.dimW,
        dimH: firstProduct.dimH,
        quantity: 1,
        unit: "PCS",
        unitPrice,
        discountPercent: 0,
        photoUrl: firstProduct.photoUrl || null,
      });
    } else {
      addPoItem({
        project: "SMK-14",
        productCode: "ST - " + String(po.items.length + 1).padStart(3, "0"),
        description: "Item Baru",
        dimDia: null,
        dimL: 10.0,
        dimW: 10.0,
        dimH: 1.0,
        quantity: 1,
        unit: "PCS",
        unitPrice: isUsd ? 1.0 : 10000,
        discountPercent: 0,
        photoUrl: null,
      });
    }
  };

  const handleProductSelect = (itemId: string, productId: string) => {
    const matched = products.find((p) => p.id === productId);
    if (!matched) return;

    const unitPrice =
      isUsd && matched.priceUsd != null ? matched.priceUsd : matched.priceIdr;

    updatePoItem(itemId, {
      productCode: matched.code,
      description: matched.description,
      unitPrice,
      dimDia: matched.dimDia,
      dimL: matched.dimL,
      dimW: matched.dimW,
      dimH: matched.dimH,
      photoUrl: matched.photoUrl || null,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-apple-divider pb-3">
        <div>
          <h3 className="text-sm font-bold text-apple-ink tracking-tight">
            Daftar Item Purchase Order
          </h3>
          <p className="text-xs text-apple-ink-muted">
            Pilih kode barang dari Master Katalog untuk mengisi deskripsi, ukuran (Dia/L/W/H), foto, dan harga otomatis.
          </p>
        </div>
        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={handleAddNewItem}
        >
          Tambah Baris Item
        </Button>
      </div>

      <div className="space-y-3">
        {po.items.length === 0 && (
          <div className="p-6 text-center border border-dashed border-apple-hairline rounded-md bg-apple-parchment/40 text-xs text-apple-ink-muted">
            Belum ada item PO. Klik <strong>+ Tambah Baris Item</strong> untuk menambahkan produk.
          </div>
        )}

        {po.items.map((item, idx) => {
          const matchedCatalog = findCatalogMatch(item.productCode, item.description);
          const isExpanded = !!expandedItemIds[item.id];

          return (
            <div
              key={item.id}
              className="p-3 bg-apple-parchment/50 border border-apple-hairline rounded-md space-y-3 relative hover:border-apple-blue/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-apple-blue bg-blue-50 px-2 py-0.5 rounded">
                    #{idx + 1}
                  </span>
                  <span className="text-[11px] font-semibold text-apple-ink truncate max-w-[200px]">
                    {item.productCode} — {item.description}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-apple-ink-muted hover:text-apple-ink px-2 py-0.5 rounded bg-white border border-apple-hairline"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="w-3 h-3" />
                        <span>Tutup Dimensi</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3 h-3" />
                        <span>Edit Dimensi</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removePoItem(item.id)}
                    className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-colors"
                    title="Hapus baris"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Code + Project + Qty + Unit + Price + % */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-apple-ink-muted mb-1">
                    Kode (CODE)
                  </label>
                  <select
                    value={matchedCatalog ? matchedCatalog.id : ""}
                    onChange={(e) => {
                      if (e.target.value) handleProductSelect(item.id, e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-apple-hairline rounded-sm focus:outline-none focus:ring-2 focus:ring-apple-blue font-semibold text-apple-ink"
                  >
                    <option value="">-- Pilih Kode Barang --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.description}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <Input
                    label="PROJECT"
                    value={item.project}
                    onChange={(e) =>
                      updatePoItem(item.id, { project: e.target.value })
                    }
                    placeholder="SMK-14"
                  />
                </div>

                <div className="md:col-span-2">
                  <Input
                    label="QTY"
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) =>
                      updatePoItem(item.id, {
                        quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                      })
                    }
                  />
                </div>

                <div className="md:col-span-2">
                  <Input
                    label="UNIT"
                    value={item.unit}
                    onChange={(e) =>
                      updatePoItem(item.id, { unit: e.target.value })
                    }
                    placeholder="PCS"
                  />
                </div>

                <div className="md:col-span-2">
                  <Input
                    label="Diskon (%)"
                    type="number"
                    step="any"
                    min="0"
                    max="100"
                    value={item.discountPercent}
                    onChange={(e) =>
                      updatePoItem(item.id, {
                        discountPercent: Math.min(
                          100,
                          Math.max(0, Number(e.target.value) || 0)
                        ),
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                <div className="md:col-span-6">
                  <Input
                    label={`UNIT PRICE (${isUsd ? "USD $" : "IDR Rp"})`}
                    type="number"
                    step={isUsd ? "0.01" : "500"}
                    min="0"
                    value={item.unitPrice}
                    onChange={(e) =>
                      updatePoItem(item.id, {
                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                  />
                </div>
                {(() => {
                  const breakdown = calculatePoLineBreakdown(
                    item.unitPrice,
                    item.quantity,
                    item.discountPercent
                  );
                  const formatMoney = (val: number) =>
                    isUsd
                      ? `$ ${val.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : `IDR ${val.toLocaleString("id-ID")}`;

                  return (
                    <div className="md:col-span-6 bg-white px-3 py-1.5 rounded-sm border border-apple-hairline">
                      {breakdown.discountPercent > 0 ? (
                        <div className="space-y-0.5">
                          <span className="text-[10px] text-apple-blue block uppercase font-bold">
                            Harga Aktual (Diskon {breakdown.discountPercent}%)
                          </span>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="line-through text-apple-ink-muted">
                              {formatMoney(breakdown.grossAmount)}
                            </span>
                            <span className="text-red-600 font-semibold">
                              -{formatMoney(breakdown.discountAmount)}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-extrabold text-apple-ink">
                              {formatMoney(breakdown.actualAmount)}
                            </span>
                            <span className="text-[10px] text-apple-ink-muted">
                              ({formatMoney(breakdown.actualUnitPrice)} / {item.unit || "PCS"})
                            </span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <span className="text-[10px] text-apple-ink-muted block uppercase font-bold">
                            Amount Baris
                          </span>
                          <span className="text-xs font-extrabold text-apple-ink">
                            {formatMoney(item.amount)}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })()}
              </div>

              {matchedCatalog ? (
                <ItemCatalogPreviewCard
                  item={{
                    id: item.id,
                    sequenceNo: item.sequenceNo,
                    productCode: item.productCode,
                    photoUrl: item.photoUrl,
                    description: item.description,
                    colour: matchedCatalog.colour,
                    unitPrice: item.unitPrice,
                    dimDia: item.dimDia,
                    dimL: item.dimL,
                    dimW: item.dimW,
                    dimH: item.dimH,
                    quantity: item.quantity,
                    totalPrice: item.amount,
                  }}
                  catalogProduct={matchedCatalog}
                  isUsd={isUsd}
                />
              ) : (
                <div className="flex items-center justify-between p-2.5 bg-amber-50/70 border border-amber-200 rounded-md text-xs text-amber-800">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Kode <strong>{item.productCode || "(kosong)"}</strong> belum ada di katalog lokal.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal()}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:underline shrink-0"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Tambah ke Katalog</span>
                  </button>
                </div>
              )}

              {isExpanded && (
                <div className="pt-2 border-t border-apple-hairline/70 grid grid-cols-4 gap-2">
                  <Input
                    label="Dia (Cm)"
                    type="number"
                    step="0.1"
                    placeholder="(-)"
                    value={item.dimDia ?? ""}
                    onChange={(e) =>
                      updatePoItem(item.id, {
                        dimDia: e.target.value ? parseFloat(e.target.value) : null,
                      })
                    }
                  />
                  <Input
                    label="L (Cm)"
                    type="number"
                    step="0.1"
                    placeholder="(-)"
                    value={item.dimL ?? ""}
                    onChange={(e) =>
                      updatePoItem(item.id, {
                        dimL: e.target.value ? parseFloat(e.target.value) : null,
                      })
                    }
                  />
                  <Input
                    label="W (Cm)"
                    type="number"
                    step="0.1"
                    placeholder="(-)"
                    value={item.dimW ?? ""}
                    onChange={(e) =>
                      updatePoItem(item.id, {
                        dimW: e.target.value ? parseFloat(e.target.value) : null,
                      })
                    }
                  />
                  <Input
                    label="H (Cm)"
                    type="number"
                    step="0.1"
                    placeholder="(-)"
                    value={item.dimH ?? ""}
                    onChange={(e) =>
                      updatePoItem(item.id, {
                        dimH: e.target.value ? parseFloat(e.target.value) : null,
                      })
                    }
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
