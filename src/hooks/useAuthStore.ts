import { create } from "zustand";
import {
  extractDisplayUsername,
  getSupabaseClient,
  isSupabaseConfigured,
  resolveUsernameToEmail,
} from "../services/supabaseClient";

export type AuthStep =
  | "checking"
  | "credentials"
  | "pin_setup"
  | "pin_verify"
  | "unlocked"
  | "local_bypass";

export type CloudSyncStatus = "local" | "syncing" | "synced" | "error";

const PIN_SESSION_PREFIX = "cvsabila_pin_verified_";

function isPinVerifiedInSession(userId: string): boolean {
  try {
    if (typeof sessionStorage === "undefined") return false;
    return sessionStorage.getItem(`${PIN_SESSION_PREFIX}${userId}`) === "true";
  } catch {
    return false;
  }
}

function setPinVerifiedInSession(userId: string, verified: boolean): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    if (verified) {
      sessionStorage.setItem(`${PIN_SESSION_PREFIX}${userId}`, "true");
    } else {
      sessionStorage.removeItem(`${PIN_SESSION_PREFIX}${userId}`);
    }
  } catch {
    // Ignore sessionStorage restriction errors
  }
}

interface AuthStoreState {
  step: AuthStep;
  userId: string | null;
  username: string | null;
  error: string | null;
  isSubmitting: boolean;
  cloudSyncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;

  initializeAuth: () => Promise<void>;
  signInWithUsername: (
    username: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  setupPin: (
    pin: string,
    confirmPin: string
  ) => Promise<{ ok: boolean; error?: string }>;
  verifyPin: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  lockWorkspace: () => void;
  signOut: () => Promise<void>;
  setCloudSyncStatus: (status: CloudSyncStatus, timestamp?: string) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  step: "checking",
  userId: null,
  username: null,
  error: null,
  isSubmitting: false,
  cloudSyncStatus: isSupabaseConfigured() ? "syncing" : "local",
  lastSyncedAt: null,

  clearError: () => set({ error: null }),

  setCloudSyncStatus: (cloudSyncStatus, timestamp) =>
    set((state) => ({
      cloudSyncStatus,
      lastSyncedAt: timestamp ?? state.lastSyncedAt,
    })),

  initializeAuth: async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({
        step: "local_bypass",
        userId: null,
        username: null,
        error: null,
        cloudSyncStatus: "local",
      });
      return;
    }

    set({ step: "checking", error: null });
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session?.user) {
        set({ step: "credentials", userId: null, username: null });
        return;
      }

      const user = data.session.user;
      const displayUser = extractDisplayUsername(user.email);

      if (isPinVerifiedInSession(user.id)) {
        set({
          step: "unlocked",
          userId: user.id,
          username: displayUser,
          error: null,
        });
        return;
      }

      const { data: hasPin, error: rpcError } = await supabase.rpc("has_user_pin");
      if (rpcError) {
        // Fallback to pin_verify if RPC unavailable momentarily; still never bypass PIN
        set({
          step: "pin_verify",
          userId: user.id,
          username: displayUser,
          error: null,
        });
        return;
      }

      set({
        step: hasPin ? "pin_verify" : "pin_setup",
        userId: user.id,
        username: displayUser,
        error: null,
      });
    } catch (err) {
      set({
        step: "credentials",
        userId: null,
        username: null,
        error: (err as Error).message || "Gagal memeriksa sesi login.",
      });
    }
  },

  signInWithUsername: async (rawUsername, password) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ step: "local_bypass", cloudSyncStatus: "local" });
      return { ok: true };
    }

    const cleanUser = rawUsername.trim();
    if (!cleanUser || !password) {
      const msg = "Username dan password wajib diisi.";
      set({ error: msg });
      return { ok: false, error: msg };
    }

    set({ isSubmitting: true, error: null });
    try {
      const email = resolveUsernameToEmail(cleanUser);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        const msg = "Username atau password salah.";
        set({ isSubmitting: false, error: msg });
        return { ok: false, error: msg };
      }

      // Always require Step 2 PIN after fresh credentials sign-in
      setPinVerifiedInSession(data.user.id, false);
      const { data: hasPin } = await supabase.rpc("has_user_pin");

      set({
        isSubmitting: false,
        userId: data.user.id,
        username: extractDisplayUsername(cleanUser),
        step: hasPin ? "pin_verify" : "pin_setup",
        error: null,
      });
      return { ok: true };
    } catch (err) {
      const msg = (err as Error).message || "Gagal masuk ke akun.";
      set({ isSubmitting: false, error: msg });
      return { ok: false, error: msg };
    }
  },

  setupPin: async (pin, confirmPin) => {
    const supabase = getSupabaseClient();
    const { userId, username } = get();
    if (!supabase || !userId) {
      return { ok: false, error: "Sesi akun tidak ditemukan." };
    }

    const cleanPin = pin.trim();
    if (!/^\d{4,8}$/.test(cleanPin)) {
      const msg = "PIN harus terdiri dari 4 sampai 8 digit angka.";
      set({ error: msg });
      return { ok: false, error: msg };
    }

    if (cleanPin !== confirmPin.trim()) {
      const msg = "Konfirmasi PIN tidak cocok.";
      set({ error: msg });
      return { ok: false, error: msg };
    }

    set({ isSubmitting: true, error: null });
    try {
      const { data, error } = await supabase.rpc("set_user_pin", {
        p_username: username || "admin",
        p_pin: cleanPin,
      });

      if (error || !data) {
        const msg = error?.message || "Gagal menyimpan PIN keamanan.";
        set({ isSubmitting: false, error: msg });
        return { ok: false, error: msg };
      }

      setPinVerifiedInSession(userId, true);
      set({ isSubmitting: false, step: "unlocked", error: null });
      return { ok: true };
    } catch (err) {
      const msg = (err as Error).message || "Gagal menyimpan PIN.";
      set({ isSubmitting: false, error: msg });
      return { ok: false, error: msg };
    }
  },

  verifyPin: async (pin) => {
    const supabase = getSupabaseClient();
    const { userId } = get();
    if (!supabase || !userId) {
      return { ok: false, error: "Sesi akun tidak ditemukan." };
    }

    const cleanPin = pin.trim();
    if (!cleanPin) {
      const msg = "Masukkan PIN keamanan Anda.";
      set({ error: msg });
      return { ok: false, error: msg };
    }

    set({ isSubmitting: true, error: null });
    try {
      const { data: valid, error } = await supabase.rpc("verify_user_pin", {
        p_pin: cleanPin,
      });

      if (error || !valid) {
        const msg = "PIN tidak valid. Silakan coba lagi.";
        set({ isSubmitting: false, error: msg });
        return { ok: false, error: msg };
      }

      setPinVerifiedInSession(userId, true);
      set({ isSubmitting: false, step: "unlocked", error: null });
      return { ok: true };
    } catch (err) {
      const msg = (err as Error).message || "Gagal memverifikasi PIN.";
      set({ isSubmitting: false, error: msg });
      return { ok: false, error: msg };
    }
  },

  lockWorkspace: () => {
    const { userId } = get();
    if (userId) setPinVerifiedInSession(userId, false);
    set({ step: "pin_verify", error: null });
  },

  signOut: async () => {
    const { userId } = get();
    if (userId) setPinVerifiedInSession(userId, false);
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    set({
      step: isSupabaseConfigured() ? "credentials" : "local_bypass",
      userId: null,
      username: null,
      error: null,
    });
  },
}));
