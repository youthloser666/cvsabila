import { createClient, SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  usernameDomain: string;
}

function readEnv(key: string): string {
  try {
    if (typeof import.meta !== "undefined" && import.meta.env) {
      const val = import.meta.env[key];
      if (typeof val === "string") return val.trim();
    }
  } catch {
    // Fallback when import.meta.env is unavailable
  }
  return "";
}

export function getSupabaseConfig(): SupabaseConfig {
  return {
    url: readEnv("VITE_SUPABASE_URL"),
    anonKey: readEnv("VITE_SUPABASE_ANON_KEY"),
    usernameDomain: readEnv("VITE_AUTH_USERNAME_DOMAIN") || "cvsabila.internal",
  };
}

export function isSupabaseConfigured(): boolean {
  const cfg = getSupabaseConfig();
  return (
    Boolean(cfg.url) &&
    Boolean(cfg.anonKey) &&
    !cfg.url.includes("YOUR_PROJECT_ID") &&
    !cfg.anonKey.includes("YOUR_SUPABASE")
  );
}

export function resolveUsernameToEmail(
  username: string,
  domainOverride?: string
): string {
  const cleaned = username.trim().toLowerCase();
  if (!cleaned) return "";
  if (cleaned.includes("@")) return cleaned;
  const domain = (domainOverride || getSupabaseConfig().usernameDomain).replace(
    /^@+/,
    ""
  );
  return `${cleaned}@${domain}`;
}

export function extractDisplayUsername(emailOrUsername?: string | null): string {
  if (!emailOrUsername) return "admin";
  const atIndex = emailOrUsername.indexOf("@");
  if (atIndex > 0) return emailOrUsername.slice(0, atIndex);
  return emailOrUsername;
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (cachedClient) return cachedClient;
  const { url, anonKey } = getSupabaseConfig();
  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return cachedClient;
}
