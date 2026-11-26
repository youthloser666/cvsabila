import React from "react";
import { PurchaseOrder, PurchaseOrderItem } from "../../models/types";

interface PoTableProps {
  po: PurchaseOrder;
  itemsSegment?: PurchaseOrderItem[];
  startIndex?: number;
  showContinuationFooter?: boolean;
}

export const PoTable: React.FC<PoTableProps> = ({
  po,
  itemsSegment,
  startIndex = 0,
  showContinuationFooter = false,
}) => {
  const items = itemsSegment || po.items;
  const isUsd = po.currency === "USD";

  const formatNumber = (num?: number | null) => {
    if (num === null || num === undefined || isNaN(num)) return "(-)";
    return num.toLocaleString("id-ID", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    });
  };

  const formatUnitPrice = (val: number) => {
    if (isUsd) {
      return `$ ${val.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return `Rp ${val.toLocaleString("id-ID")}`;
  };

  const formatAmount = (val: number) => {
    if (isUsd) {
      return `USD ${val.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return `IDR ${val.toLocaleString("id-ID")}`;
  };

  return (
    <div className="w-full">
      <table className="w-full border-collapse border border-gray-950 text-[9.5px] text-gray-900 leading-tight">
        <thead>
          <tr className="bg-white text-gray-950 font-bold text-center border-b border-gray-950">
            <th className="border border-gray-950 py-1 px-1 w-[4%]" rowSpan={2}>
              NO
            </th>
            <th className="border border-gray-950 py-1 px-1 w-[8%]" rowSpan={2}>
              PROJECT
            </th>
            <th className="border border-gray-950 py-1 px-1 w-[8%]" rowSpan={2}>
              CODE
            </th>
            <th className="border border-gray-950 py-1 px-1 w-[11%]" rowSpan={2}>
              PHOTOS
            </th>
            <th className="border border-gray-950 py-1 px-1.5 w-[19%]" rowSpan={2}>
              DESCRIPTION
            </th>
            <th className="border border-gray-950 py-0.5 px-1" colSpan={4}>
              SIZE / DIMENSIONS (Cm)
            </th>
            <th className="border border-gray-950 py-1 px-1 w-[5%]" rowSpan={2}>
              QTY
            </th>
            <th className="border border-gray-950 py-1 px-1 w-[5%]" rowSpan={2}>
              UNIT
            </th>
            <th className="border border-gray-950 py-1 px-1 w-[10%]" rowSpan={2}>
              UNIT PRICE
            </th>
            <th className="border border-gray-950 py-1 px-1 w-[4%]" rowSpan={2}>
              %
            </th>
            <th className="border border-gray-950 py-1 px-1 w-[12%]" rowSpan={2}>
              AMOUNT
            </th>
          </tr>
          <tr className="bg-gray-50 text-gray-900 font-bold text-center border-b border-gray-950 text-[8.5px]">
            <th className="border border-gray-950 py-0.5 w-[3.5%]">Dia</th>
            <th className="border border-gray-950 py-0.5 w-[3.5%]">L</th>
            <th className="border border-gray-950 py-0.5 w-[3.5%]">W</th>
            <th className="border border-gray-950 py-0.5 w-[3.5%]">H</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr className="border-b border-gray-950">
              <td
                colSpan={14}
                className="border border-gray-950 text-center py-6 px-3 text-gray-400 italic text-[10.5px]"
              >
                No PO items added yet. Click &quot;+ Tambah Baris Item&quot; to add products.
              </td>
            </tr>
          )}

          {items.map((item, idx) => (
            <tr key={item.id} className="border-b border-gray-950">
              <td className="border border-gray-950 text-center py-1.5 px-1 font-medium">
                {startIndex + idx + 1}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-1 font-medium">
                {item.project || "-"}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-1 font-semibold">
                {item.productCode}
              </td>
              <td className="border border-gray-950 text-center p-1">
                {item.photoUrl ? (
                  <div className="w-12 h-12 mx-auto flex items-center justify-center overflow-hidden">
                    <img
                      src={item.photoUrl}
                      alt={item.productCode}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-10 h-10 mx-auto border border-dashed border-gray-300 rounded flex items-center justify-center text-[7.5px] text-gray-400">
                    No Photo
                  </div>
                )}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-1.5 font-medium">
                {item.description}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-0.5 text-[8.5px]">
                {formatNumber(item.dimDia)}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-0.5 text-[8.5px]">
                {formatNumber(item.dimL)}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-0.5 text-[8.5px]">
                {formatNumber(item.dimW)}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-0.5 text-[8.5px]">
                {formatNumber(item.dimH)}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-1 font-bold">
                {item.quantity}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-1 uppercase">
                {item.unit || "PCS"}
              </td>
              <td className="border border-gray-950 text-right py-1.5 px-1.5 font-medium whitespace-nowrap">
                {formatUnitPrice(item.unitPrice)}
              </td>
              <td className="border border-gray-950 text-center py-1.5 px-1">
                {item.discountPercent ?? 0}
              </td>
              <td className="border border-gray-950 text-right py-1.5 px-1.5 font-bold whitespace-nowrap">
                {formatAmount(item.amount)}
              </td>
            </tr>
          ))}

          {showContinuationFooter && (
            <tr className="border-t border-gray-950 bg-gray-50/50">
              <td
                colSpan={14}
                className="text-right py-1.5 px-3 italic text-[9px] text-gray-500"
              >
                Continued on next page...
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};
