import React from "react";
import { CompanyProfile, PurchaseOrder } from "../../models/types";

interface PoHeaderProps {
  po: PurchaseOrder;
  profile: CompanyProfile;
  isContinuationPage?: boolean;
  pageNumber?: number;
  totalPages?: number;
}

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function formatDateReadable(iso: string): string {
  if (!iso) return "-";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const monthName = MONTH_NAMES_ID[monthIdx] || parts[1];
  return `${day} ${monthName} ${year}`;
}

export const PoHeader: React.FC<PoHeaderProps> = ({
  po,
  profile,
  isContinuationPage = false,
  pageNumber = 1,
  totalPages = 1,
}) => {
  if (isContinuationPage) {
    return (
      <div className="w-full text-black font-sans mb-2 pb-1.5 border-b-2 border-gray-900 flex items-center justify-between">
        <div>
          <span className="font-extrabold text-xs uppercase tracking-tight text-gray-950">
            {profile.companyName}
          </span>
          <span className="text-[11px] text-gray-700 ml-2">
            • {po.title} ({po.poNumber})
          </span>
        </div>
        <div className="text-[10px] font-bold text-gray-700 bg-gray-100 border border-gray-300 px-2 py-0.5 rounded-sm">
          PAGE {pageNumber} OF {totalPages}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full text-black font-sans mb-2">
      {/* Top Boxed Header matching PO Bayhaqi */}
      <div className="border border-gray-950">
        {/* Row 1: Logo + PURCHASE ORDER Banner & Metadata */}
        <div className="grid grid-cols-12 border-b border-gray-950">
          {/* Logo Cell */}
          <div className="col-span-3 p-2 border-r border-gray-950 flex items-center justify-center">
            {profile.logoDataUrl ? (
              <img
                src={profile.logoDataUrl}
                alt="Company Logo"
                className="max-h-16 max-w-full object-contain"
              />
            ) : (
              <div className="text-base font-black text-gray-800 text-center">
                {profile.companyName}
              </div>
            )}
          </div>

          {/* Right Title & Metadata */}
          <div className="col-span-9 flex flex-col">
            <div className="bg-[#cfe2f3] border-b border-gray-950 py-1.5 px-3 text-center font-bold text-sm tracking-wider uppercase text-gray-950 relative flex items-center justify-center">
              <span>{po.title}</span>
              {totalPages > 1 && (
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-gray-700 bg-white/90 border border-gray-400 px-1.5 py-0.5 rounded-sm leading-none">
                  Page {pageNumber} of {totalPages}
                </span>
              )}
            </div>
            <div className="grid grid-cols-12 text-[10px] flex-1">
              <div className="col-span-4 border-r border-gray-950 bg-gray-50/40" />
              <div className="col-span-8 p-1.5 space-y-0.5">
                <div className="grid grid-cols-12">
                  <span className="col-span-5 text-gray-800">No PO.</span>
                  <span className="col-span-7 font-bold text-gray-950">
                    : {po.poNumber}
                  </span>
                </div>
                <div className="grid grid-cols-12">
                  <span className="col-span-5 text-gray-800">Date of Issued</span>
                  <span className="col-span-7 font-medium text-gray-900">
                    : {formatDateReadable(po.dateOfIssued)}
                  </span>
                </div>
                <div className="grid grid-cols-12">
                  <span className="col-span-5 text-gray-800">Date of Delivered</span>
                  <span className="col-span-7 font-medium text-gray-900">
                    : {formatDateReadable(po.dateOfDelivered)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Symmetrical 50/50 1. Vendor & 2. Place of Delivery */}
        <div className="grid grid-cols-2 text-[10px] border-b border-gray-950">
          {/* 1. Vendor */}
          <div className="border-r border-gray-950 flex flex-col">
            <div className="bg-gray-100/70 border-b border-gray-950 px-2 py-1 font-bold text-gray-950">
              1. Vendor
            </div>
            <div className="p-2 leading-snug flex-1">
              <div className="font-bold uppercase text-gray-950">
                {po.vendor.companyName || "-"}
              </div>
              {po.vendor.address && (
                <div className="text-gray-800 mt-1 uppercase">
                  {po.vendor.address}
                </div>
              )}
              {po.vendor.phone && (
                <div className="text-gray-700 mt-0.5">{po.vendor.phone}</div>
              )}
            </div>
          </div>

          {/* 2. Place of Delivery */}
          <div className="flex flex-col">
            <div className="bg-gray-100/70 border-b border-gray-950 px-2 py-1 font-bold text-gray-950">
              2. Place of Delivery
            </div>
            <div className="p-2 leading-snug flex-1">
              <div className="font-bold uppercase text-gray-950">
                {po.placeOfDelivery.companyName}
              </div>
              <div className="text-gray-800 mt-1">{po.placeOfDelivery.address}</div>
              <div className="text-gray-800">
                {po.placeOfDelivery.cityRegion} {po.placeOfDelivery.phone}
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: 3. Please supply the following items : */}
        <div className="bg-[#1f497d] text-white text-[10px] font-bold px-2 py-1">
          3. Please supply the following items :
        </div>
      </div>
    </div>
  );
};
