import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Gamepad2,
  GitBranch,
  ImageIcon,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { BrandMark } from "@/components/shared/brand-mark";
import { Button } from "@/components/ui/button";
import { SetupNotice } from "@/components/shared/setup-notice";

export function LandingPage() {
  const { user, loading, supabaseConfigured } = useAuth();

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/80 bg-background/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link to="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-24">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Personal Gaming Memory
            </p>
            <h1 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-tight text-foreground leading-[1.12]">
              Return to any game months later and know exactly where you left off.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
              SaveState combines a cross-platform game library, playthrough tracking,
              and a structured gaming journal with{" "}
              <span className="text-foreground font-medium">Catch Me Up</span> — an AI
              memory assistant grounded strictly in your own recorded sessions.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild id="landing-cta-signup">
                <Link to="/signup">
                  Start your journal
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild id="landing-cta-login">
                <Link to="/login">Sign in</Link>
              </Button>
            </div>
          </div>

          {!supabaseConfigured ? (
            <div className="mt-10 max-w-3xl">
              <SetupNotice
                title="Supabase connection required"
                description="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local (local dev) or GitHub Repository Variables/Secrets (GitHub Pages), apply the SQL migrations in supabase/migrations/, and deploy the catch-me-up Edge Function with OPENAI_API_KEY set as a Supabase secret."
                envVars={["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"]}
              />
            </div>
          ) : null}

          <div className="mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <article className="surface-card rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
                  <Gamepad2 className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-foreground">
                  Cross-Platform Library
                </h2>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Register games across PC, PlayStation, Xbox, Switch, Steam Deck, or
                  retro hardware with custom cover art and status tracking.
                </p>
              </div>
            </article>

            <article className="surface-card rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
                  <GitBranch className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-foreground">
                  Isolated Playthroughs
                </h2>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Track multiple runs of the same game separately — difficulty, active
                  chapter, location, and current objective stay cleanly separated.
                </p>
              </div>
            </article>

            <article className="surface-card rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
                  <BookOpen className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-foreground">
                  Frictionless Journal &amp; Screenshots
                </h2>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Log quick sessions with decisions, quests, free-form notes, and
                  private captioned screenshots in seconds.
                </p>
              </div>
            </article>

            <article className="surface-card rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-foreground">
                  Grounded Catch Me Up AI
                </h2>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Generate structured recaps via Supabase Edge Functions citing exact
                  session IDs, separating facts from suggestions, and flagging unknowns.
                </p>
              </div>
            </article>
          </div>
        </section>

        <section className="border-t border-border/80 bg-card/30">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-start gap-3.5 max-w-2xl">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Private by architecture
                </h2>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                  Backed by Supabase PostgreSQL Row Level Security, private storage
                  buckets, and JWT-verified Edge Functions. Every journal entry,
                  screenshot, and AI context stays strictly scoped to your account.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" /> Private Buckets
              </span>
              <span>&middot;</span>
              <span>Zero Exposed AI Keys</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
