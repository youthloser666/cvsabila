import React from "react";
import { PurchaseOrder } from "../../models/types";

interface PoFooterProps {
  po: PurchaseOrder;
}

export const PoFooter: React.FC<PoFooterProps> = ({ po }) => {
  const isUsd = po.currency === "USD";
  const currCode = isUsd ? "USD" : "IDR";

  const formatNum = (val: number) =>
    isUsd
      ? val.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : val.toLocaleString("id-ID");

  return (
    <div className="w-full text-black font-sans text-[9.5px] leading-snug border-x border-b border-gray-950">
      {/* Row 1: 4. NOTES + Totals Box */}
      <div className="grid grid-cols-12 border-b border-gray-950">
        <div className="col-span-8 border-r border-gray-950">
          <div className="bg-gray-300/80 border-b border-gray-950 px-2 py-0.5 font-bold text-gray-950">
            4. NOTES
          </div>
          <div className="p-2 space-y-0.5 text-[9px] text-gray-900">
            {po.notes.map((note, idx) => (
              <div key={idx}>*{note}</div>
            ))}
          </div>
        </div>

        <div className="col-span-4 flex flex-col justify-between text-[9.5px]">
          <div className="grid grid-cols-12 border-b border-gray-950 px-2 py-1">
            <span className="col-span-5" />
            <span className="col-span-2 font-semibold">{currCode}</span>
            <span className="col-span-5 text-right font-bold">
              {formatNum(po.subTotal)}
            </span>
          </div>
          <div className="grid grid-cols-12 border-b border-gray-950 px-2 py-0.5">
            <span className="col-span-5 font-medium">Sub Total</span>
            <span className="col-span-2">{currCode}</span>
            <span className="col-span-5 text-right font-semibold">
              {formatNum(po.subTotal)}
            </span>
          </div>
          <div className="grid grid-cols-12 border-b border-gray-950 px-2 py-0.5 bg-gray-50 font-bold">
            <span className="col-span-5">Total Order</span>
            <span className="col-span-2">{currCode}</span>
            <span className="col-span-5 text-right">
              {formatNum(po.totalOrder)}
            </span>
          </div>
          <div className="grid grid-cols-12 border-b border-gray-950 px-2 py-0.5">
            <span className="col-span-5 font-medium">DP ({po.dpPercent}%)</span>
            <span className="col-span-2">{currCode}</span>
            <span className="col-span-5 text-right font-semibold">
              {formatNum(po.dpAmount)}
            </span>
          </div>
          <div className="grid grid-cols-12 px-2 py-0.5 font-bold">
            <span className="col-span-5">Balance</span>
            <span className="col-span-2">{currCode}</span>
            <span className="col-span-5 text-right">
              {formatNum(po.balanceAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: 5. REMARKS + 7. TERMS */}
      <div className="grid grid-cols-12 border-b border-gray-950">
        <div className="col-span-8 border-r border-gray-950">
          <div className="bg-gray-300/80 border-b border-gray-950 px-2 py-0.5 font-bold text-gray-950">
            5. REMARKS
          </div>
          <div className="p-2 space-y-0.5 text-[9px] text-gray-900">
            {po.remarks.map((remark, idx) => (
              <div key={idx}>*{remark}</div>
            ))}
          </div>
        </div>

        <div className="col-span-4 flex flex-col">
          <div className="bg-gray-300/80 border-b border-gray-950 px-2 py-0.5 font-bold text-gray-950">
            7. TERMS
          </div>
          <div className="p-2 space-y-1.5 text-[9px]">
            <div className="border-b border-gray-400 pb-1">
              <div className="text-gray-700">Payment Terms</div>
              <div className="font-semibold text-gray-950">
                {po.terms.paymentTerms}
              </div>
            </div>
            <div className="border-b border-gray-400 pb-1">
              <div className="text-gray-700">Delivery by</div>
              <div className="font-semibold uppercase text-gray-950">
                {po.terms.deliveryBy}
              </div>
            </div>
            <div>
              <div className="text-gray-700">Packing by</div>
              <div className="font-semibold uppercase text-gray-950">
                {po.terms.packingBy}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Symmetrical Signatures (Ordered by & Confirmed by) */}
      <div className="grid grid-cols-2 min-h-[75px]">
        <div className="border-r border-gray-950 p-2 flex flex-col justify-between items-center text-center">
          <span className="font-medium text-gray-900">Ordered by</span>
          <span className="font-semibold text-gray-950">{po.orderedBy}</span>
        </div>
        <div className="p-2 flex flex-col justify-between items-center text-center">
          <span className="font-medium text-gray-900">Confirmed by</span>
          <span className="font-semibold text-gray-950">{po.confirmedBy}</span>
        </div>
      </div>
    </div>
  );
};
