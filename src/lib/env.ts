export interface AppConfigStatus {
  supabaseConfigured: boolean;
  appUrl: string;
  basePath: string;
  usingHttps: boolean;
  mode: string;
}

const PLACEHOLDER_MARKERS = [
  "your-project-ref",
  "your-supabase-anon-key",
  "example.com",
];

function isRealValue(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}

export function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!isRealValue(url) || !isRealValue(anonKey)) {
    return false;
  }
  try {
    const parsed = new URL(url!);
    if (import.meta.env.PROD && parsed.protocol !== "https:") {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!isSupabaseConfigured() || !url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment."
    );
  }
  return { url, anonKey };
}

export function getBasePath(): string {
  return import.meta.env.BASE_URL || "/";
}

export function getPublicAppUrl(): string {
  const configured = import.meta.env.VITE_APP_URL?.trim();
  if (configured && isRealValue(configured)) {
    return configured.endsWith("/") ? configured : `${configured}/`;
  }
  if (typeof window !== "undefined") {
    const base = getBasePath();
    return `${window.location.origin}${base.startsWith("/") ? base : `/${base}`}`;
  }
  return "https://Patatatat.github.io/SaveState/";
}

export function getConfigStatus(): AppConfigStatus {
  const appUrl = getPublicAppUrl();
  return {
    supabaseConfigured: isSupabaseConfigured(),
    appUrl,
    basePath: getBasePath(),
    usingHttps: appUrl.startsWith("https://"),
    mode: import.meta.env.MODE || "development",
  };
}
