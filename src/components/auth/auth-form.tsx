import * as React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { getBasePath } from "@/lib/env";
import { buildAuthRedirectUrl, sanitizeNextPath } from "@/lib/url";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SetupNotice } from "@/components/shared/setup-notice";

interface AuthFormProps {
  mode: "login" | "signup";
  supabaseConfigured: boolean;
}

export function AuthForm({ mode, supabaseConfigured }: AuthFormProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const callbackError = searchParams.get("error");

  const [displayName, setDisplayName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "Email confirmation link expired or was invalid. Please try signing in again."
      : null
  );
  const [notice, setNotice] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!supabaseConfigured) {
      setError(
        "Supabase credentials are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your local .env.local or GitHub Actions variables."
      );
      return;
    }

    if (mode === "signup" && password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        navigate(sanitizeNextPath(nextPath), { replace: true });
      } else {
        const emailRedirectTo = buildAuthRedirectUrl({
          configuredAppUrl: import.meta.env.VITE_APP_URL,
          windowOrigin: window.location.origin,
          basePath: getBasePath(),
        });

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo,
            data: {
              display_name: displayName.trim() || email.trim().split("@")[0],
            },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          navigate("/dashboard", { replace: true });
        } else {
          setNotice(
            "Account created. Check your inbox for a confirmation link, then sign in."
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to complete authentication."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {!supabaseConfigured ? (
        <SetupNotice
          title="Supabase backend not configured"
          description="Authentication and private data storage require a Supabase project. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local (for local dev) or GitHub Repository Variables/Secrets (for GitHub Pages), and apply the SQL migrations in supabase/migrations/."
          envVars={["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"]}
        />
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>{notice}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" ? (
          <div className="space-y-1.5">
            <Label htmlFor="auth-display-name">Display name</Label>
            <Input
              id="auth-display-name"
              name="display_name"
              type="text"
              autoComplete="name"
              placeholder="How SaveState should address you"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={100}
              required
            />
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="auth-email">Email address</Label>
          <Input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="auth-password">Password</Label>
          <Input
            id="auth-password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={
              mode === "signup" ? "At least 8 characters" : "Enter your password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={mode === "signup" ? 8 : 1}
            required
          />
        </div>

        <Button
          id="auth-submit-button"
          type="submit"
          className="w-full"
          size="lg"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {mode === "login" ? "Signing in..." : "Creating account..."}
            </>
          ) : mode === "login" ? (
            "Sign in to SaveState"
          ) : (
            "Create SaveState account"
          )}
        </Button>
      </form>

      <div className="border-t border-border pt-4 text-center text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            New to SaveState?{" "}
            <Link
              to="/signup"
              className="font-medium text-primary hover:underline underline-offset-4"
            >
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-primary hover:underline underline-offset-4"
            >
              Sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
