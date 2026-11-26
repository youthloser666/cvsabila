import React, { useState } from "react";
import { Plus, Trash2, ChevronUp, ChevronDown, RotateCcw } from "lucide-react";
import { usePoStore } from "../../hooks/usePoStore";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

interface CrudBulletListProps {
  title: string;
  subtitle: string;
  items: string[];
  placeholder: string;
  onChange: (next: string[]) => void;
  onResetPreset: () => void;
}

const CrudBulletList: React.FC<CrudBulletListProps> = ({
  title,
  subtitle,
  items,
  placeholder,
  onChange,
  onResetPreset,
}) => {
  const [newText, setNewText] = useState("");

  const handleAdd = () => {
    if (!newText.trim()) return;
    onChange([...items, newText.trim()]);
    setNewText("");
  };

  const handleUpdate = (idx: number, val: string) => {
    const next = [...items];
    next[idx] = val;
    onChange(next);
  };

  const handleDelete = (idx: number) => {
    const next = [...items];
    next.splice(idx, 1);
    onChange(next);
  };

  const handleMove = (idx: number, dir: "up" | "down") => {
    const target = dir === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    onChange(next);
  };

  return (
    <div className="space-y-3 pt-3 border-t border-apple-divider">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider">
            {title}
          </h4>
          <p className="text-[11px] text-apple-ink-muted">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onResetPreset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-apple-blue bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 transition-colors"
          title="Muat ulang teks standar sesuai PO Bayhaqi"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Muat Preset Standar</span>
        </button>
      </div>

      <div className="space-y-2">
        {items.length === 0 ? (
          <div className="p-3 text-center text-xs text-apple-ink-muted border border-dashed border-apple-hairline rounded-md bg-apple-parchment/30">
            Belum ada poin. Tambahkan di bawah atau klik &quot;Muat Preset Standar&quot;.
          </div>
        ) : (
          items.map((text, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 p-2 bg-white border border-apple-hairline rounded-sm"
            >
              <span className="text-xs font-mono font-bold text-gray-400 w-5 text-center">
                #{idx + 1}
              </span>
              <input
                type="text"
                value={text}
                onChange={(e) => handleUpdate(idx, e.target.value)}
                className="flex-1 text-xs px-2.5 py-1.5 border border-apple-hairline rounded-sm focus:outline-none focus:ring-1 focus:ring-apple-blue text-apple-ink"
              />
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, "up")}
                  className={`p-1.5 rounded ${
                    idx === 0
                      ? "text-gray-300 cursor-not-allowed"
                      : "text-gray-500 hover:text-apple-ink hover:bg-gray-100"
                  }`}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => handleMove(idx, "down")}
                  className={`p-1.5 rounded ${
                    idx === items.length - 1
                      ? "text-gray-300 cursor-not-allowed"
                      : "text-gray-500 hover:text-apple-ink hover:bg-gray-100"
                  }`}
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(idx)}
                  className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1 text-xs px-3 py-1.5 border border-apple-hairline rounded-sm focus:outline-none focus:ring-1 focus:ring-apple-blue"
        />
        <Button
          size="sm"
          variant="secondary"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={handleAdd}
        >
          Tambah
        </Button>
      </div>
    </div>
  );
};

export const PoNotesTermsForm: React.FC = () => {
  const {
    po,
    setDpPercent,
    updateNotes,
    resetDefaultNotes,
    updateRemarks,
    resetDefaultRemarks,
    updatePoTerms,
    updateSigners,
  } = usePoStore();

  const isUsd = po.currency === "USD";
  const formatVal = (val: number) =>
    isUsd
      ? `$ ${val.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : `IDR ${val.toLocaleString("id-ID")}`;

  return (
    <div className="space-y-6">
      <div className="border-b border-apple-divider pb-3">
        <h3 className="text-sm font-bold text-apple-ink tracking-tight">
          DP, Catatan (Notes/Remarks) & Terms PO
        </h3>
        <p className="text-xs text-apple-ink-muted">
          Atur persentase Down Payment (DP), 7. TERMS, penandatangan, serta 4. NOTES dan 5. REMARKS.
        </p>
      </div>

      {/* DP Percentage & Preview */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider">
          Perhitungan DP & Balance
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
          <Input
            label="Persentase DP (%)"
            type="number"
            min="0"
            max="100"
            value={po.dpPercent}
            onChange={(e) => setDpPercent(Number(e.target.value) || 0)}
          />
          <div className="p-2.5 bg-apple-parchment/60 border border-apple-hairline rounded-sm">
            <span className="text-[10px] uppercase font-bold text-apple-ink-muted block">
              Nominal DP ({po.dpPercent}%)
            </span>
            <span className="text-xs font-bold text-apple-ink">
              {formatVal(po.dpAmount)}
            </span>
          </div>
          <div className="p-2.5 bg-apple-parchment/60 border border-apple-hairline rounded-sm">
            <span className="text-[10px] uppercase font-bold text-apple-ink-muted block">
              Sisa Balance ({100 - po.dpPercent}%)
            </span>
            <span className="text-xs font-bold text-apple-blue">
              {formatVal(po.balanceAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* 7. TERMS */}
      <div className="space-y-3 pt-3 border-t border-apple-divider">
        <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider">
          7. TERMS
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="Payment Terms"
            value={po.terms.paymentTerms}
            onChange={(e) => updatePoTerms({ paymentTerms: e.target.value })}
            placeholder="DP 50% , Balance 50%"
          />
          <Input
            label="Delivery by"
            value={po.terms.deliveryBy}
            onChange={(e) => updatePoTerms({ deliveryBy: e.target.value })}
            placeholder="VENDOR"
          />
          <Input
            label="Packing by"
            value={po.terms.packingBy}
            onChange={(e) => updatePoTerms({ packingBy: e.target.value })}
            placeholder="VENDOR"
          />
        </div>
      </div>

      {/* Signers */}
      <div className="space-y-3 pt-3 border-t border-apple-divider">
        <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider">
          Penandatangan (Ordered by & Confirmed by)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="Ordered by (Label Jabatan)"
            value={po.orderedBy}
            onChange={(e) => updateSigners({ orderedBy: e.target.value })}
            placeholder="Purchase"
          />
          <Input
            label="Confirmed by (Label Jabatan)"
            value={po.confirmedBy}
            onChange={(e) => updateSigners({ confirmedBy: e.target.value })}
            placeholder="Supplier"
          />
        </div>
      </div>

      {/* 4. NOTES CRUD */}
      <CrudBulletList
        title="4. NOTES"
        subtitle="Catatan pengiriman dan kualitas produk."
        items={po.notes}
        placeholder="Ketik catatan baru lalu tekan Tambah..."
        onChange={updateNotes}
        onResetPreset={resetDefaultNotes}
      />

      {/* 5. REMARKS CRUD */}
      <CrudBulletList
        title="5. REMARKS"
        subtitle="Syarat administrasi, Surat Jalan, dan retur barang."
        items={po.remarks}
        placeholder="Ketik remark baru lalu tekan Tambah..."
        onChange={updateRemarks}
        onResetPreset={resetDefaultRemarks}
      />
    </div>
  );
};
