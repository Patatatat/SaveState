import { useAuth } from "@/context/auth-context";
import { getConfigStatus } from "@/lib/env";
import { SettingsClient } from "@/components/settings/settings-client";
import type { Profile } from "@/types/database";

export function SettingsPage() {
  const { user, profile, displayName } = useAuth();

  const effectiveProfile: Profile = profile ?? {
    id: user?.id ?? "",
    display_name: displayName,
    avatar_url: null,
    preferred_platform: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <SettingsClient
      key={effectiveProfile.updated_at}
      email={user?.email ?? ""}
      profile={effectiveProfile}
      configStatus={getConfigStatus()}
    />
  );
}
