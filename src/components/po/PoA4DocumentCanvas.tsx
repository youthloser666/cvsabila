import React from "react";
import { usePoStore } from "../../hooks/usePoStore";
import { useInvoiceStore } from "../../hooks/useInvoiceStore";
import { splitInvoicePages } from "../../services/pagination";
import { PoHeader } from "./PoHeader";
import { PoTable } from "./PoTable";
import { PoFooter } from "./PoFooter";

export const PoA4DocumentCanvas: React.FC = () => {
  const { po, zoom } = usePoStore();
  const { profile } = useInvoiceStore();
  const isLandscape = po.pageOrientation === "landscape";

  const pages = splitInvoicePages(po.items, po.pageOrientation);

  const sheetStyles: React.CSSProperties = {
    width: isLandscape ? "297mm" : "210mm",
    minHeight: isLandscape ? "210mm" : "297mm",
    transform: `scale(${zoom})`,
    transformOrigin: "top center",
    transition: "transform 0.15s ease-out, width 0.2s ease, min-height 0.2s ease",
  };

  return (
    <div className="w-full h-full flex flex-col items-start sm:items-center overflow-auto p-3 sm:p-8 bg-[#4a4d52]/10 gap-6 sm:gap-8">
      {pages.map((pageSegment, pageIndex) => (
        <div
          key={`po-a4-page-${pageIndex}`}
          id={`a4-page-${pageIndex}`}
          style={sheetStyles}
          className="bg-white text-black shadow-2xl rounded-[1px] p-[10mm] border border-gray-300 relative shrink-0 box-border print:m-0 print:p-[10mm] print:shadow-none print:border-none flex flex-col justify-between"
        >
          <div>
            <PoHeader
              po={po}
              profile={profile}
              isContinuationPage={!pageSegment.showMainHeader}
              pageNumber={pageSegment.pageNumber}
              totalPages={pageSegment.totalPages}
            />

            <PoTable
              po={po}
              itemsSegment={pageSegment.items}
              startIndex={pageSegment.startIndex}
              showContinuationFooter={!pageSegment.showTotalsAndSignatures}
            />

            {pageSegment.showTotalsAndSignatures && <PoFooter po={po} />}
          </div>

          {pages.length > 1 && (
            <div className="text-right text-[8px] text-gray-400 mt-2 font-mono print:hidden">
              Page {pageSegment.pageNumber} of {pageSegment.totalPages}
            </div>
          )}
        </div>
      ))}

      <div id="a4-document-container" className="hidden" />
    </div>
  );
};
