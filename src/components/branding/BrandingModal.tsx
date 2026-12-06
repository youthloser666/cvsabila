import React, { useEffect, useRef, useState } from "react";
import { Upload, Trash2, Building, PenTool, Download, Database, Cloud, RefreshCw } from "lucide-react";
import { useInvoiceStore } from "../../hooks/useInvoiceStore";
import { usePoStore } from "../../hooks/usePoStore";
import { useProductStore } from "../../hooks/useProductStore";
import { useAuthStore } from "../../hooks/useAuthStore";
import { pickImageAsBase64 } from "../../services/imagePicker";
import { isCloudinaryConfigured } from "../../services/cloudinary";
import { isSupabaseConfigured } from "../../services/supabaseClient";
import { fetchCloudWorkspace } from "../../services/cloudSync";
import { migrateLocalDataToCloud } from "../../services/cloudMigration";
import {
  exportFullBackupWithNativeDialog,
  parseFullBackupJson,
  restoreFullBackup,
} from "../../services/fullBackup";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";

interface BrandingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BrandingModal: React.FC<BrandingModalProps> = ({ isOpen, onClose }) => {
  const { profile, updateProfile, setSellerSignature, hydrateFromCloud: hydrateInvoices } = useInvoiceStore();
  const { hydrateFromCloud: hydratePos } = usePoStore();
  const { hydrateFromCloud: hydrateProducts } = useProductStore();
  const { step: authStep, setCloudSyncStatus } = useAuthStore();

  const [formData, setFormData] = useState({ ...profile });
  const [migrationStatus, setMigrationStatus] = useState<string | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const backupInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData({ ...profile });
    }
  }, [isOpen, profile]);

  const handleLogoUpload = async () => {
    const uploadedOrBase64 = await pickImageAsBase64({
      maxDimension: 600,
      quality: 0.85,
      cloudinaryFolder: "branding",
    });
    if (uploadedOrBase64) {
      setFormData((prev) => ({ ...prev, logoDataUrl: uploadedOrBase64 }));
    }
  };

  const handleRemoveLogo = () => {
    setFormData((prev) => ({ ...prev, logoDataUrl: "" }));
  };

  const handleSignatureUpload = async () => {
    const uploadedOrBase64 = await pickImageAsBase64({
      maxDimension: 600,
      quality: 0.85,
      cloudinaryFolder: "branding",
    });
    if (uploadedOrBase64) {
      setFormData((prev) => ({ ...prev, defaultSignature: uploadedOrBase64 }));
      setSellerSignature(uploadedOrBase64);
    }
  };

  const handleMigrateToCloud = async () => {
    if (!isSupabaseConfigured()) {
      alert("Supabase belum dikonfigurasi pada environment variables (.env / Vercel).");
      return;
    }
    if (authStep !== "unlocked") {
      alert("Silakan login terlebih dahulu untuk melakukan migrasi ke cloud.");
      return;
    }
    setIsMigrating(true);
    setCloudSyncStatus("syncing");
    try {
      const summary = await migrateLocalDataToCloud((msg) => setMigrationStatus(msg));
      const snap = await fetchCloudWorkspace();
      if (snap) {
        hydrateInvoices(snap.profile, snap.invoices);
        hydratePos(snap.purchaseOrders);
        hydrateProducts(snap.products);
      }
      setCloudSyncStatus("synced", new Date().toISOString());
      setMigrationStatus(
        `Selesai: ${summary.uploadedImages} gambar ke Cloudinary, ${summary.migratedProducts} produk, ${summary.migratedInvoices} invoice, ${summary.migratedPos} PO tersinkron.`
      );
    } catch (err) {
      setCloudSyncStatus("error");
      setMigrationStatus("Migrasi gagal: " + (err as Error).message);
    } finally {
      setIsMigrating(false);
    }
  };

  const handlePullFromCloud = async () => {
    if (!isSupabaseConfigured() || authStep !== "unlocked") return;
    setIsMigrating(true);
    setCloudSyncStatus("syncing");
    setMigrationStatus("Mengambil data terbaru dari Supabase...");
    try {
      const snap = await fetchCloudWorkspace();
      if (snap) {
        hydrateInvoices(snap.profile, snap.invoices);
        hydratePos(snap.purchaseOrders);
        hydrateProducts(snap.products);
        setCloudSyncStatus("synced", new Date().toISOString());
        setMigrationStatus(
          `Tersinkron: ${snap.products.length} produk, ${snap.invoices.length} invoice, ${snap.purchaseOrders.length} PO.`
        );
      } else {
        setCloudSyncStatus("error");
        setMigrationStatus("Gagal mengambil data dari cloud.");
      }
    } finally {
      setIsMigrating(false);
    }
  };

  const handleExportBackup = async () => {
    const res = await exportFullBackupWithNativeDialog();
    if (res.success && !res.cancelled) {
      alert(`Full Backup berhasil disimpan ke: ${res.filePath}`);
    } else if (!res.cancelled && res.error) {
      alert(`Gagal mengekspor backup: ${res.error}`);
    }
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = evt.target?.result as string;
        const parsed = parseFullBackupJson(text);
        if (
          confirm(
            `Pulihkan backup (${parsed.products.length} produk, ${parsed.invoices.length} invoice, ${parsed.purchaseOrders.length} PO)? Aplikasi akan dimuat ulang.`
          )
        ) {
          await restoreFullBackup(parsed);
          window.location.reload();
        }
      } catch (err) {
        alert("Gagal memulihkan backup: " + (err as Error).message);
      } finally {
        if (backupInputRef.current) backupInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleRemoveSignature = () => {
    setFormData((prev) => ({ ...prev, defaultSignature: "" }));
    setSellerSignature(null);
  };

  const handleSave = () => {
    updateProfile(formData);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Pengaturan Header & Branding Perusahaan" maxWidth="xl">
      <div className="space-y-6">
        {/* Logo Section */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-apple-ink-muted mb-2">
            Logo Perusahaan / Kop Surat
          </label>
          <div className="flex items-center gap-4 p-4 border border-apple-hairline rounded-md bg-apple-parchment/60">
            {formData.logoDataUrl ? (
              <div className="relative group bg-white p-2 rounded-sm border border-apple-hairline max-w-[200px] h-20 flex items-center justify-center">
                <img
                  src={formData.logoDataUrl}
                  alt="Company Logo"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="w-32 h-20 flex flex-col items-center justify-center border-2 border-dashed border-apple-hairline rounded-sm text-apple-ink-muted text-xs">
                <Building className="w-6 h-6 mb-1 opacity-50" />
                <span>Belum ada logo</span>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<Upload className="w-3.5 h-3.5" />}
                onClick={handleLogoUpload}
              >
                Pilih Logo
              </Button>
              {formData.logoDataUrl && (
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={handleRemoveLogo}
                >
                  Hapus
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Default Seller Signature Section */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-apple-ink-muted mb-2">
            Tanda Tangan Seller Default (TTD Seller)
          </label>
          <div className="flex items-center gap-4 p-4 border border-apple-hairline rounded-md bg-apple-parchment/60">
            {formData.defaultSignature ? (
              <div className="relative group bg-white p-2 rounded-sm border border-apple-hairline max-w-[200px] h-20 flex items-center justify-center">
                <img
                  src={formData.defaultSignature}
                  alt="TTD Seller Default"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="w-32 h-20 flex flex-col items-center justify-center border-2 border-dashed border-apple-hairline rounded-sm text-apple-ink-muted text-xs">
                <PenTool className="w-6 h-6 mb-1 opacity-50" />
                <span>Belum ada TTD</span>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<Upload className="w-3.5 h-3.5" />}
                onClick={handleSignatureUpload}
              >
                Upload TTD
              </Button>
              {formData.defaultSignature && (
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={handleRemoveSignature}
                >
                  Hapus
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Company Identity */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider border-b border-apple-divider pb-1">
            Informasi Identitas
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              label="Nama Perusahaan"
              value={formData.companyName}
              onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
              placeholder="Contoh: CV. SABILA MULTI KREASINDO"
            />
            <Input
              label="Tagline / Motto"
              value={formData.tagline || ""}
              onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
              placeholder="Contoh: TRADE WITH ETHIC"
            />
          </div>

          <Input
            label="Alamat Utama"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            placeholder="Jln Soekarno Hatta No.16..."
          />

          <Input
            label="Kota / Wilayah & Kode Pos"
            value={formData.cityRegion}
            onChange={(e) => setFormData({ ...formData, cityRegion: e.target.value })}
            placeholder="Magelang, Central Java 56512 - Indonesia"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              label="Email Resmi"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="nama@perusahaan.com"
            />
            <Input
              label="Telepon / WhatsApp"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+62 8562696881"
            />
          </div>

          <Input
            label="Penandatangan Resmi (Shipper Signer)"
            value={formData.authorizedSigner}
            onChange={(e) => setFormData({ ...formData, authorizedSigner: e.target.value })}
            placeholder="Syarif Ihsanuddin"
          />
        </div>

        {/* Cloud Sync & Local-to-Cloud Migration (Supabase + Cloudinary) */}
        <div className="p-3.5 bg-blue-50/50 border border-blue-200/80 rounded-md space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-apple-blue" />
              <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider">
                Cloud Sync &amp; Migrasi (Supabase + Cloudinary)
              </h4>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold">
              <span
                className={`px-2 py-0.5 rounded-full ${
                  isSupabaseConfigured()
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                Supabase: {isSupabaseConfigured() ? "Aktif" : "Belum Diset"}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full ${
                  isCloudinaryConfigured()
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                Cloudinary: {isCloudinaryConfigured() ? "Aktif" : "Belum Diset"}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-apple-ink-muted">
            Unggah data lokal &amp; gambar base64 ke cloud agar Katalog, Profil, Riwayat Invoice, dan PO tersinkron otomatis lintas perangkat.
          </p>
          {migrationStatus && (
            <div className="text-[11px] font-medium text-apple-blue bg-white px-2.5 py-1.5 rounded border border-blue-200">
              {migrationStatus}
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="primary"
              icon={<Cloud className="w-3.5 h-3.5" />}
              onClick={handleMigrateToCloud}
              disabled={isMigrating || !isSupabaseConfigured()}
            >
              {isMigrating ? "Memproses..." : "Migrasi Data Lokal ke Cloud"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={handlePullFromCloud}
              disabled={isMigrating || !isSupabaseConfigured()}
            >
              Sinkronkan dari Cloud
            </Button>
          </div>
        </div>

        {/* Offline Database Full Backup & Restore */}
        <div className="p-3.5 bg-apple-parchment/60 border border-apple-hairline rounded-md space-y-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-apple-blue" />
            <h4 className="text-xs font-bold text-apple-ink uppercase tracking-wider">
              Backup & Restore Database Offline (.json)
            </h4>
          </div>
          <p className="text-[11px] text-apple-ink-muted">
            Simpan seluruh Katalog Barang (termasuk foto terkompresi), riwayat Invoice, Purchase Order, dan Profil Perusahaan ke satu file JSON offline.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={handleExportBackup}
            >
              Backup Lengkap (.json)
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<Upload className="w-3.5 h-3.5" />}
              onClick={() => backupInputRef.current?.click()}
            >
              Restore Backup (.json)
            </Button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreBackup}
              className="hidden"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-apple-divider">
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" onClick={handleSave}>
            Simpan Perubahan
          </Button>
        </div>
      </div>
    </Modal>
  );
};
