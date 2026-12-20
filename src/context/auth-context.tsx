import * as React from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  displayName: string;
  loading: boolean;
  supabaseConfigured: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();
  const [session, setSession] = React.useState<Session | null>(null);
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [loading, setLoading] = React.useState(supabaseConfigured);

  const loadProfile = React.useCallback(async (currentUser: User | null) => {
    if (!currentUser || !isSupabaseConfigured()) {
      setProfile(null);
      return;
    }
    const supabase = getSupabaseClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", currentUser.id)
      .maybeSingle();

    setProfile((data as Profile | null) ?? null);
  }, []);

  React.useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }

    let mounted = true;
    const supabase = getSupabaseClient();

    async function initAuth() {
      try {
        // Handle PKCE `?code=...` return from Supabase email verification on GitHub Pages
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
          url.searchParams.delete("code");
          const cleanHash = url.hash || "#/dashboard";
          window.history.replaceState(
            {},
            document.title,
            `${url.pathname}${url.search}${cleanHash}`
          );
        }

        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        await loadProfile(currentSession?.user ?? null);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      void loadProfile(nextSession?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabaseConfigured, loadProfile]);

  const refreshProfile = React.useCallback(async () => {
    await loadProfile(user);
  }, [loadProfile, user]);

  const signOut = React.useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const displayName =
    profile?.display_name ||
    (typeof user?.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : "") ||
    user?.email?.split("@")[0] ||
    "Player";

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      displayName,
      loading,
      supabaseConfigured,
      refreshProfile,
      signOut,
    }),
    [
      user,
      session,
      profile,
      displayName,
      loading,
      supabaseConfigured,
      refreshProfile,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
