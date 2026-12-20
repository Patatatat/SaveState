import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/context/auth-context";
import { BrandMark } from "@/components/shared/brand-mark";
import { AuthForm } from "@/components/auth/auth-form";

export function SignupPage() {
  const { user, loading, supabaseConfigured } = useAuth();

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background px-4 py-10">
      <div className="mx-auto w-full max-w-md flex-1 flex flex-col justify-center">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link to="/" className="mb-6">
            <BrandMark size="lg" />
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Create your SaveState archive
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Your games, playthrough journals, screenshots, and AI recaps stay completely private.
          </p>
        </div>

        <div className="surface-card rounded-2xl p-6 sm:p-7">
          <AuthForm mode="signup" supabaseConfigured={supabaseConfigured} />
        </div>
      </div>

      <footer className="mt-10 text-center text-xs text-muted-foreground">
        Works across PC, console, handheld, and retro platforms
      </footer>
    </div>
  );
}
