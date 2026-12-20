import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Globe,
  Loader2,
  LogOut,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { COMMON_PLATFORMS, type Profile } from "@/types/database";
import type { AppConfigStatus } from "@/lib/env";
import { updateUserProfile } from "@/services/profile";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SettingsClientProps {
  email: string;
  profile: Profile;
  configStatus: AppConfigStatus;
}

export function SettingsClient({
  email,
  profile,
  configStatus,
}: SettingsClientProps) {
  const navigate = useNavigate();
  const { refreshProfile, signOut } = useAuth();
  const [displayName, setDisplayName] = React.useState(
    profile.display_name || ""
  );
  const [preferredPlatform, setPreferredPlatform] = React.useState(
    profile.preferred_platform || "none"
  );
  const [saving, setSaving] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error("Display name cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile({
        display_name: displayName.trim(),
        preferred_platform:
          preferredPlatform === "none" ? null : preferredPlatform,
      });
      await refreshProfile();
      toast.success("Profile settings saved.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update settings."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your SaveState profile, account session, and hosting/backend status.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            Personalize your display name and default gaming platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="settings-email">Account email</Label>
              <Input
                id="settings-email"
                value={email}
                disabled
                className="opacity-75"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-display-name">Display name</Label>
              <Input
                id="settings-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={100}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-platform">Primary platform</Label>
              <Select
                value={preferredPlatform}
                onValueChange={setPreferredPlatform}
              >
                <SelectTrigger id="settings-platform">
                  <SelectValue placeholder="Choose a primary platform" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No default platform</SelectItem>
                  {COMMON_PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" disabled={saving} id="settings-save-btn">
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save profile
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hosting &amp; Security Architecture</CardTitle>
          <CardDescription>
            Static frontend on GitHub Pages paired with Supabase Auth, RLS, Private Storage, and Edge Functions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-lg border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 text-primary" />
              <div>
                <p className="font-medium text-foreground">
                  Frontend Origin ({configStatus.mode})
                </p>
                <p className="text-xs text-muted-foreground font-mono">
                  {configStatus.appUrl}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {configStatus.usingHttps ? "HTTPS" : "Local Dev"}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <div>
                <p className="font-medium text-foreground">
                  Supabase Auth, PostgreSQL &amp; Private Storage
                </p>
                <p className="text-xs text-muted-foreground">
                  Row Level Security isolates all games, sessions, and screenshots to your account.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Connected
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-primary" />
              <div>
                <p className="font-medium text-foreground">
                  Catch Me Up AI (Supabase Edge Function)
                </p>
                <p className="text-xs text-muted-foreground">
                  OpenAI credentials are stored exclusively as Supabase Edge Function secrets — never in the frontend bundle.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-secondary-foreground">
              Edge Function
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Session</CardTitle>
          <CardDescription>
            Sign out of SaveState on this browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            onClick={handleSignOut}
            disabled={signingOut}
            id="settings-signout-btn"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
