import React from "react";
import { Sparkles } from "lucide-react";
import { usePoStore } from "../../hooks/usePoStore";
import { loadPosFromStorage } from "../../services/storage";
import { incrementPoNumber } from "../../models/schemas";
import { Input } from "../ui/Input";

export const PoVendorForm: React.FC = () => {
  const {
    po,
    updatePoMetadata,
    setCurrencyAndSync,
    updateVendor,
    updatePlaceOfDelivery,
  } = usePoStore();

  const handleRegenerateNumber = () => {
    const history = loadPosFromStorage();
    const existing = history.map((p) => p.poNumber);
    const nextNum = incrementPoNumber(po.poNumber, existing);
    updatePoMetadata({ poNumber: nextNum });
  };

  return (
    <div className="space-y-4">
      <div className="border-b border-apple-divider pb-3">
        <h3 className="text-sm font-bold text-apple-ink tracking-tight">
          Informasi Purchase Order & Vendor
        </h3>
        <p className="text-xs text-apple-ink-muted">
          Nomor PO otomatis, tanggal terbit & pengiriman, mata uang, vendor, dan lokasi pengiriman.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-7">
          <Input
            label="Nomor PO (No PO.)"
            value={po.poNumber}
            onChange={(e) => updatePoMetadata({ poNumber: e.target.value })}
            placeholder="PO.014/SMK-V/2026"
            helperText="Nomor PO berurutan otomatis dari PO.014, PO.015, dst."
          />
        </div>
        <div className="md:col-span-5 flex items-center pb-5">
          <button
            type="button"
            onClick={handleRegenerateNumber}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-apple-blue bg-blue-50 hover:bg-blue-100 rounded-sm border border-blue-200 transition-colors"
            title="Hitung ulang nomor PO urut berikutnya"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Nomor Berikutnya</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <Input
          label="Date of Issued"
          type="date"
          value={po.dateOfIssued}
          onChange={(e) => updatePoMetadata({ dateOfIssued: e.target.value })}
        />
        <Input
          label="Date of Delivered"
          type="date"
          value={po.dateOfDelivered}
          onChange={(e) => updatePoMetadata({ dateOfDelivered: e.target.value })}
        />
        <div>
          <label className="block text-xs font-semibold text-apple-ink mb-1">
            Mata Uang (Currency)
          </label>
          <div className="flex rounded-md border border-apple-hairline overflow-hidden p-0.5 bg-apple-parchment/60">
            <button
              type="button"
              onClick={() => setCurrencyAndSync("IDR")}
              className={`flex-1 py-1.5 text-xs font-semibold rounded transition-colors ${
                po.currency === "IDR"
                  ? "bg-white text-apple-blue shadow-xs"
                  : "text-apple-ink-muted hover:text-apple-ink"
              }`}
            >
              IDR (Rp)
            </button>
            <button
              type="button"
              onClick={() => setCurrencyAndSync("USD")}
              className={`flex-1 py-1.5 text-xs font-semibold rounded transition-colors ${
                po.currency === "USD"
                  ? "bg-white text-apple-blue shadow-xs"
                  : "text-apple-ink-muted hover:text-apple-ink"
              }`}
            >
              USD ($)
            </button>
          </div>
        </div>
      </div>

      {/* 1. Vendor */}
      <div className="pt-3 border-t border-apple-divider space-y-3">
        <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider">
          1. Vendor (Supplier)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="Nama Vendor / Supplier"
            value={po.vendor.companyName}
            onChange={(e) => updateVendor({ companyName: e.target.value })}
            placeholder="Contoh: BAIHAQI"
          />
          <Input
            label="Kota / Alamat Vendor"
            value={po.vendor.address}
            onChange={(e) => updateVendor({ address: e.target.value })}
            placeholder="Contoh: BONDOWOSO"
          />
        </div>
        <Input
          label="Nomor Telepon Vendor (Opsional)"
          value={po.vendor.phone || ""}
          onChange={(e) => updateVendor({ phone: e.target.value })}
          placeholder="Contoh: 0812..."
        />
      </div>

      {/* 2. Place of Delivery */}
      <div className="pt-3 border-t border-apple-divider space-y-3">
        <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider">
          2. Place of Delivery (Tujuan Pengiriman)
        </h4>
        <Input
          label="Nama Perusahaan Penerima"
          value={po.placeOfDelivery.companyName}
          onChange={(e) => updatePlaceOfDelivery({ companyName: e.target.value })}
          placeholder="CV. SABILA MULTI KREASINDO"
        />
        <Input
          label="Alamat Penerima"
          value={po.placeOfDelivery.address}
          onChange={(e) => updatePlaceOfDelivery({ address: e.target.value })}
          placeholder="Jln. Soekarno Hatta, No. 16..."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="Kota / Wilayah"
            value={po.placeOfDelivery.cityRegion}
            onChange={(e) => updatePlaceOfDelivery({ cityRegion: e.target.value })}
            placeholder="Magelang, Central Java 56215"
          />
          <Input
            label="Telepon"
            value={po.placeOfDelivery.phone}
            onChange={(e) => updatePlaceOfDelivery({ phone: e.target.value })}
            placeholder="+62 856 2696 881"
          />
        </div>
      </div>
    </div>
  );
};
