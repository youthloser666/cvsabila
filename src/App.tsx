import React, { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  Sparkles,
  PlusCircle,
  Cloud,
  Lock,
  LogOut,
  Package,
  History,
  Settings,
} from "lucide-react";
import { useInvoiceStore } from "./hooks/useInvoiceStore";
import { usePoStore } from "./hooks/usePoStore";
import { useAuthStore } from "./hooks/useAuthStore";
import { useExportEngine } from "./hooks/useExportEngine";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { fetchCloudWorkspace } from "./services/cloudSync";
import { AuthGate } from "./components/auth/AuthGate";
import { InvoiceEditor } from "./components/editor/InvoiceEditor";
import { A4DocumentCanvas } from "./components/preview/A4DocumentCanvas";
import { PoEditor } from "./components/po/PoEditor";
import { PoA4DocumentCanvas } from "./components/po/PoA4DocumentCanvas";
import { ToolbarControls } from "./components/preview/ToolbarControls";
import { BrandingModal } from "./components/branding/BrandingModal";
import { UnifiedHistoryModal } from "./components/history/UnifiedHistoryModal";
import { ProductCatalogModal } from "./components/catalog/ProductCatalogModal";
import { ProductFormModal } from "./components/catalog/ProductFormModal";
import { useProductStore } from "./hooks/useProductStore";
import { Button } from "./components/ui/Button";

const AppWorkspace: React.FC = () => {
  const [isBrandingOpen, setIsBrandingOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");

  const { invoice, createNewInvoice, hydrateFromCloud: hydrateInvoices } =
    useInvoiceStore();
  const { activeMode, setActiveMode, po, createNewPo, hydrateFromCloud: hydratePos } =
    usePoStore();
  const { openCatalogModal, hydrateFromCloud: hydrateProducts } = useProductStore();
  const {
    step: authStep,
    cloudSyncStatus,
    setCloudSyncStatus,
    lockWorkspace,
    signOut,
  } = useAuthStore();
  const { exportAsPdf, exportAsImage } = useExportEngine();

  useEffect(() => {
    if (authStep !== "unlocked") return;
    let cancelled = false;
    const syncWorkspace = async () => {
      setCloudSyncStatus("syncing");
      const snap = await fetchCloudWorkspace();
      if (cancelled) return;
      if (snap) {
        hydrateInvoices(snap.profile, snap.invoices);
        hydratePos(snap.purchaseOrders);
        hydrateProducts(snap.products);
        setCloudSyncStatus("synced", new Date().toISOString());
      } else {
        setCloudSyncStatus("error");
      }
    };
    syncWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authStep, hydrateInvoices, hydratePos, hydrateProducts, setCloudSyncStatus]);

  const isPo = activeMode === "po";
  const activeDocNumber = isPo ? po.poNumber : invoice.invoiceNumber;
  const activeOrientation = isPo ? po.pageOrientation : invoice.pageOrientation;

  // Register global shortcuts
  useKeyboardShortcuts({
    onExportPdf: exportAsPdf,
    onExportImage: exportAsImage,
    onToggleBranding: () => setIsBrandingOpen((prev) => !prev),
  });

  return (
    <div className="flex flex-col h-screen w-screen bg-apple-parchment overflow-hidden select-none">
      {/* Top Application Bar */}
      <header className="min-h-14 border-b border-apple-hairline bg-white/80 backdrop-blur-md px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-apple-blue flex items-center justify-center text-white shadow-sm shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xs sm:text-sm font-bold text-apple-ink tracking-tight leading-tight">
                CV. Sabila Multi Kreasindo
              </h1>
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-apple-blue block leading-none mt-0.5">
                {isPo ? "PURCHASE ORDER STUDIO" : "INVOICE STUDIO"}
              </span>
            </div>
          </div>

          <div className="hidden sm:block h-6 w-[1px] bg-apple-divider" />

          {/* Document Mode Switcher */}
          <div className="flex items-center rounded-md border border-apple-hairline bg-apple-parchment/70 p-0.5">
            <button
              type="button"
              onClick={() => setActiveMode("invoice")}
              className={`px-2.5 sm:px-3 py-1 text-xs font-semibold rounded transition-colors ${
                !isPo
                  ? "bg-white text-apple-blue shadow-xs"
                  : "text-apple-ink-muted hover:text-apple-ink"
              }`}
            >
              Invoice
            </button>
            <button
              type="button"
              onClick={() => setActiveMode("po")}
              className={`px-2.5 sm:px-3 py-1 text-xs font-semibold rounded transition-colors ${
                isPo
                  ? "bg-white text-apple-blue shadow-xs"
                  : "text-apple-ink-muted hover:text-apple-ink"
              }`}
            >
              Purchase Order
            </button>
          </div>
        </div>

        {/* Right Info Badges & Quick Action */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            icon={<Package className="w-3.5 h-3.5" />}
            onClick={() => openCatalogModal()}
            title="Kelola master kode dan memory barang"
          >
            Katalog Barang
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={<History className="w-3.5 h-3.5" />}
            onClick={() => setIsHistoryOpen(true)}
            title="Buka semua riwayat Invoice & Purchase Order"
          >
            Riwayat
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={<Settings className="w-3.5 h-3.5" />}
            onClick={() => setIsBrandingOpen(true)}
            title="Pengaturan Header, Logo & Backup"
          >
            Header
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={<PlusCircle className="w-3.5 h-3.5" />}
            onClick={isPo ? createNewPo : createNewInvoice}
            title={
              isPo
                ? "Buat Purchase Order baru dengan penomoran urut otomatis"
                : "Buat invoice baru dengan penomoran urut otomatis"
            }
          >
            {isPo ? "PO Baru" : "Invoice Baru"}
          </Button>

          <div className="hidden md:block h-6 w-[1px] bg-apple-divider" />

          <div className="hidden md:block text-right text-xs">
            <span className="text-apple-ink-muted block text-[10px] uppercase font-semibold">
              Dokumen Aktif
            </span>
            <span className="font-bold text-apple-ink">{activeDocNumber}</span>
          </div>

          <div className="hidden sm:block h-6 w-[1px] bg-apple-divider" />

          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
            <Sparkles className="w-3 h-3 text-apple-blue" />
            <span>{activeOrientation.toUpperCase()} A4</span>
          </div>

          <div
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              cloudSyncStatus === "synced"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : cloudSyncStatus === "syncing"
                ? "bg-blue-50 border-blue-200 text-apple-blue"
                : cloudSyncStatus === "error"
                ? "bg-amber-50 border-amber-200 text-amber-700"
                : "bg-slate-100 border-slate-200 text-slate-600"
            }`}
            title="Status koneksi penyimpanan cloud"
          >
            <Cloud className="w-3 h-3" />
            <span>
              {cloudSyncStatus === "synced"
                ? "Cloud Synced"
                : cloudSyncStatus === "syncing"
                ? "Syncing..."
                : cloudSyncStatus === "error"
                ? "Sync Retry"
                : "Mode Lokal"}
            </span>
          </div>

          {authStep === "unlocked" && (
            <>
              <button
                type="button"
                onClick={lockWorkspace}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-apple-ink-muted hover:text-apple-ink bg-white border border-apple-hairline rounded-sm transition-colors"
                title="Kunci layar dengan PIN"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Kunci</span>
              </button>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 bg-white border border-red-200 rounded-sm transition-colors"
                title="Keluar dari akun cloud"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Keluar</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Mobile View Switcher (< 1024px) */}
      <div className="lg:hidden flex items-center justify-between gap-2 px-3 py-1.5 bg-white border-b border-apple-hairline shrink-0">
        <div className="flex flex-1 rounded-md border border-apple-hairline bg-apple-parchment/70 p-0.5">
          <button
            type="button"
            onClick={() => setMobileView("editor")}
            className={`flex-1 py-1.5 text-xs font-semibold rounded transition-colors ${
              mobileView === "editor"
                ? "bg-white text-apple-blue shadow-xs"
                : "text-apple-ink-muted"
            }`}
          >
            Edit Data
          </button>
          <button
            type="button"
            onClick={() => setMobileView("preview")}
            className={`flex-1 py-1.5 text-xs font-semibold rounded transition-colors ${
              mobileView === "preview"
                ? "bg-white text-apple-blue shadow-xs"
                : "text-apple-ink-muted"
            }`}
          >
            Preview A4 ({activeDocNumber})
          </button>
        </div>
      </div>

      {/* Main Workspace Split-View */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden p-2 sm:p-3 gap-3 min-h-0">
        {/* Left: Data Editor */}
        <section
          className={`${
            mobileView === "editor" ? "flex" : "hidden"
          } lg:flex w-full lg:w-[42%] lg:min-w-[420px] lg:max-w-[600px] h-full flex-col shrink-0 min-h-0`}
        >
          {isPo ? <PoEditor /> : <InvoiceEditor />}
        </section>

        {/* Right: Live A4 Document Preview & Toolbar */}
        <section
          className={`${
            mobileView === "preview" ? "flex" : "hidden"
          } lg:flex flex-1 h-full flex-col gap-2 sm:gap-3 min-w-0 min-h-0`}
        >
          {/* Preview Toolbar */}
          <div className="shrink-0">
            <ToolbarControls />
          </div>

          {/* Virtual A4 Canvas Viewport */}
          <div className="flex-1 rounded-lg border border-apple-hairline overflow-hidden bg-white shadow-sm">
            {isPo ? <PoA4DocumentCanvas /> : <A4DocumentCanvas />}
          </div>
        </section>
      </main>

      {/* Modals */}
      <BrandingModal
        isOpen={isBrandingOpen}
        onClose={() => setIsBrandingOpen(false)}
      />

      <UnifiedHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        initialTab={activeMode}
      />

      <ProductCatalogModal />
      <ProductFormModal />
    </div>
  );
};

export const App: React.FC = () => (
  <AuthGate>
    <AppWorkspace />
  </AuthGate>
);

export default App;
