import React, { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuthStore } from "../../hooks/useAuthStore";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

interface AuthGateProps {
  children: React.ReactNode;
}

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const {
    step,
    username: activeUsername,
    error,
    isSubmitting,
    initializeAuth,
    signInWithUsername,
    setupPin,
    verifyPin,
    signOut,
    clearError,
  } = useAuthStore();

  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (step === "unlocked" || step === "local_bypass") {
    return <>{children}</>;
  }

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await signInWithUsername(usernameInput, passwordInput);
    if (res.ok) {
      setPasswordInput("");
      setPinInput("");
      setConfirmPinInput("");
    }
  };

  const handlePinVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await verifyPin(pinInput);
    if (res.ok) {
      setPinInput("");
    }
  };

  const handlePinSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await setupPin(pinInput, confirmPinInput);
    if (res.ok) {
      setPinInput("");
      setConfirmPinInput("");
    }
  };

  return (
    <div className="min-h-screen w-screen bg-apple-parchment flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-apple-hairline rounded-xl shadow-lg p-6 sm:p-8 space-y-6">
        {/* Header Brand */}
        <div className="flex items-center gap-3 border-b border-apple-divider pb-4">
          <div className="w-10 h-10 rounded-lg bg-apple-blue flex items-center justify-center text-white shadow-sm shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-apple-ink tracking-tight">
              CV. Sabila Multi Kreasindo
            </h1>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-apple-blue">
              Akses Workspace Terproteksi
            </p>
          </div>
        </div>

        {step === "checking" && (
          <div className="py-10 text-center space-y-2">
            <div className="w-8 h-8 border-2 border-apple-blue border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-medium text-apple-ink-muted">
              Memeriksa sesi keamanan...
            </p>
          </div>
        )}

        {step === "credentials" && (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-apple-ink-muted bg-apple-parchment/70 px-3 py-2 rounded-md border border-apple-hairline">
              <User className="w-4 h-4 text-apple-blue shrink-0" />
              <span>Tahap 1 dari 2: Masuk dengan Username &amp; Password</span>
            </div>

            <Input
              label="Username"
              type="text"
              autoComplete="username"
              value={usernameInput}
              onChange={(e) => {
                clearError();
                setUsernameInput(e.target.value);
              }}
              placeholder="Contoh: admin"
              required
            />

            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              value={passwordInput}
              onChange={(e) => {
                clearError();
                setPasswordInput(e.target.value);
              }}
              placeholder="Masukkan password akun"
              required
            />

            {error && (
              <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md">
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full py-2.5"
              disabled={isSubmitting}
              icon={<Lock className="w-4 h-4" />}
            >
              {isSubmitting ? "Memverifikasi..." : "Lanjut ke Verifikasi PIN"}
            </Button>
          </form>
        )}

        {step === "pin_verify" && (
          <form onSubmit={handlePinVerifySubmit} className="space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-apple-ink-muted bg-apple-parchment/70 px-3 py-2 rounded-md border border-apple-hairline">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-apple-blue shrink-0" />
                <span>Tahap 2 dari 2: Verifikasi PIN Keamanan</span>
              </div>
              <span className="text-[11px] font-bold text-apple-ink">
                @{activeUsername}
              </span>
            </div>

            <Input
              label="Masukkan PIN (4–8 digit)"
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={8}
              value={pinInput}
              onChange={(e) => {
                clearError();
                setPinInput(e.target.value.replace(/\D/g, ""));
              }}
              placeholder="••••••"
              required
            />

            {error && (
              <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Button
                type="submit"
                variant="primary"
                className="w-full py-2.5"
                disabled={isSubmitting}
                icon={<ShieldCheck className="w-4 h-4" />}
              >
                {isSubmitting ? "Memeriksa PIN..." : "Buka Workspace"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={signOut}
                icon={<LogOut className="w-3.5 h-3.5" />}
              >
                Ganti Akun / Keluar
              </Button>
            </div>
          </form>
        )}

        {step === "pin_setup" && (
          <form onSubmit={handlePinSetupSubmit} className="space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-apple-ink-muted bg-blue-50/70 px-3 py-2 rounded-md border border-blue-200">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-apple-blue shrink-0" />
                <span>Tahap 2 dari 2: Atur PIN Keamanan Pertama Kali</span>
              </div>
              <span className="text-[11px] font-bold text-apple-ink">
                @{activeUsername}
              </span>
            </div>

            <Input
              label="Buat PIN Baru (4–8 digit angka)"
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={8}
              value={pinInput}
              onChange={(e) => {
                clearError();
                setPinInput(e.target.value.replace(/\D/g, ""));
              }}
              placeholder="Minimal 4 digit angka"
              required
            />

            <Input
              label="Konfirmasi PIN"
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={confirmPinInput}
              onChange={(e) => {
                clearError();
                setConfirmPinInput(e.target.value.replace(/\D/g, ""));
              }}
              placeholder="Ulangi PIN baru"
              required
            />

            {error && (
              <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Button
                type="submit"
                variant="primary"
                className="w-full py-2.5"
                disabled={isSubmitting}
                icon={<ShieldCheck className="w-4 h-4" />}
              >
                {isSubmitting ? "Menyimpan PIN..." : "Simpan PIN & Buka Aplikasi"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={signOut}
                icon={<LogOut className="w-3.5 h-3.5" />}
              >
                Keluar Akun
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
