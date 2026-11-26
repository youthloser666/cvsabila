import React, { useState } from "react";
import { Building2, Package, ClipboardList } from "lucide-react";
import { usePoStore } from "../../hooks/usePoStore";
import { PoVendorForm } from "./PoVendorForm";
import { PoItemsForm } from "./PoItemsForm";
import { PoNotesTermsForm } from "./PoNotesTermsForm";

type ActivePoTab = "vendor" | "items" | "notes";

export const PoEditor: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActivePoTab>("vendor");
  const { po } = usePoStore();

  const isUsd = po.currency === "USD";
  const formatVal = (val: number) =>
    isUsd
      ? `$ ${val.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : `IDR ${val.toLocaleString("id-ID")}`;

  const tabs: { id: ActivePoTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "vendor",
      label: "Vendor & Pengiriman",
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      id: "items",
      label: `Item PO (${po.items.length})`,
      icon: <Package className="w-4 h-4" />,
    },
    {
      id: "notes",
      label: "DP, Notes & Terms",
      icon: <ClipboardList className="w-4 h-4" />,
    },
  ];

  return (
    <div className="flex flex-col h-full bg-white border border-apple-hairline rounded-lg shadow-sm overflow-hidden">
      <div className="flex overflow-x-auto border-b border-apple-divider bg-apple-parchment/70 px-2 pt-2 gap-1 shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-t-sm transition-all border-b-2 whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? "bg-white text-apple-blue border-apple-blue shadow-sm"
                : "text-apple-ink-muted hover:text-apple-ink border-transparent"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 p-3 sm:p-5 overflow-y-auto">
        {activeTab === "vendor" && <PoVendorForm />}
        {activeTab === "items" && <PoItemsForm />}
        {activeTab === "notes" && <PoNotesTermsForm />}
      </div>

      <div className="border-t border-apple-divider bg-apple-pearl px-5 py-3 flex items-center justify-between shrink-0">
        <div className="text-xs text-apple-ink-muted">
          DP ({po.dpPercent}%):{" "}
          <span className="font-bold text-apple-ink">{formatVal(po.dpAmount)}</span>
          <span className="mx-2 text-gray-300">|</span>
          Balance:{" "}
          <span className="font-bold text-apple-ink">
            {formatVal(po.balanceAmount)}
          </span>
        </div>
        <div className="text-right">
          <span className="text-[10px] uppercase tracking-wider text-apple-ink-muted block">
            Total Order
          </span>
          <span className="text-base font-bold text-apple-blue">
            {formatVal(po.totalOrder)}
          </span>
        </div>
      </div>
    </div>
  );
};
