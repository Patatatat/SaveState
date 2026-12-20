import * as React from "react";
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Compass,
  HelpCircle,
  History,
  Lightbulb,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { AiRecapRecord, GamingSession } from "@/types/database";
import { generateCatchMeUpRecap } from "@/services/recaps";
import { formatDate, shortSessionCode } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CatchMeUpPanelProps {
  playthroughId: string;
  sessions: GamingSession[];
  initialRecaps: AiRecapRecord[];
  onJumpToSession: (sessionId: string) => void;
}

export function CatchMeUpPanel({
  playthroughId,
  sessions,
  initialRecaps,
  onJumpToSession,
}: CatchMeUpPanelProps) {
  const [recaps, setRecaps] = React.useState<AiRecapRecord[]>(initialRecaps);
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [generating, setGenerating] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const sessionMap = React.useMemo(() => {
    const map = new Map<string, GamingSession>();
    for (const s of sessions) {
      map.set(s.id, s);
    }
    return map;
  }, [sessions]);

  const activeRecap = recaps[selectedIndex] ?? null;
  const newSessionsSinceRecap = activeRecap
    ? Math.max(0, sessions.length - activeRecap.session_count)
    : 0;

  async function handleGenerate() {
    setErrorMessage(null);
    setGenerating(true);
    try {
      const recap = await generateCatchMeUpRecap(playthroughId);
      setRecaps((prev) => [recap, ...prev]);
      setSelectedIndex(0);
      toast.success("Catch Me Up recap generated from your journal.");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to generate Catch Me Up recap.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  }

  function renderCitations(ids: string[]) {
    if (!ids || ids.length === 0) return null;
    return (
      <span className="inline-flex flex-wrap items-center gap-1 ml-1.5 align-middle">
        {ids.map((id) => {
          const s = sessionMap.get(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onJumpToSession(id)}
              title={
                s
                  ? `Jump to session from ${formatDate(s.session_date)}`
                  : `Jump to session ${shortSessionCode(id)}`
              }
              className="inline-flex items-center rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary hover:bg-primary/20 transition-colors cursor-pointer"
            >
              {shortSessionCode(id)}
              {s ? ` · ${formatDate(s.session_date)}` : ""}
            </button>
          );
        })}
      </span>
    );
  }

  return (
    <section
      className="surface-elevated rounded-2xl p-5 sm:p-6 space-y-5"
      aria-labelledby="catch-me-up-heading"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2
              id="catch-me-up-heading"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              Catch Me Up
            </h2>
            <Badge variant="muted" className="font-mono text-[10px]">
              Supabase Edge Function AI
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Analyzes only this playthrough&apos;s recorded journal via a secure Supabase Edge Function. Facts cite exact session IDs and stay separated from recommendations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recaps.length > 1 ? (
            <div className="inline-flex items-center gap-1.5">
              <History className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                value={selectedIndex}
                onChange={(e) => setSelectedIndex(Number(e.target.value))}
                aria-label="Select recap version"
                className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
              >
                {recaps.map((r, idx) => (
                  <option key={r.id} value={idx}>
                    {idx === 0 ? "Latest" : `Version ${recaps.length - idx}`} ·{" "}
                    {formatDate(r.created_at)} ({r.session_count} sessions)
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <Button
            id="catch-me-up-generate-btn"
            onClick={handleGenerate}
            disabled={generating || sessions.length === 0}
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing {sessions.length}{" "}
                {sessions.length === 1 ? "session" : "sessions"}...
              </>
            ) : activeRecap ? (
              <>
                <RefreshCw className="h-4 w-4" />
                Refresh Catch Me Up
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Catch Me Up
              </>
            )}
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-background/40 p-6 text-center">
          <p className="text-sm font-medium text-foreground">
            Record at least one gaming session first
          </p>
          <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
            Catch Me Up only synthesizes facts from your own journal entries so it never invents game progress or lore.
          </p>
        </div>
      ) : !activeRecap ? (
        <div className="rounded-xl border border-border/80 bg-background/40 p-6 text-center">
          <p className="text-sm font-medium text-foreground">
            Ready to summarize {sessions.length} recorded{" "}
            {sessions.length === 1 ? "session" : "sessions"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground max-w-lg mx-auto">
            Click <strong className="text-foreground">Catch Me Up</strong> to invoke the secure Supabase Edge Function and generate a structured recap of your progress, key choices, unresolved objectives, characters/items/locations, and suggested next steps.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {newSessionsSinceRecap > 0 && selectedIndex === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.07] px-3.5 py-2.5 text-xs text-amber-200">
              <span>
                {newSessionsSinceRecap} new{" "}
                {newSessionsSinceRecap === 1 ? "session has" : "sessions have"}{" "}
                been logged since this recap was generated.
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={handleGenerate}
                disabled={generating}
                className="h-7 text-xs"
              >
                Update recap
              </Button>
            </div>
          ) : null}

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                Recorded Journal Facts
              </span>
            </div>

            <div className="rounded-xl border border-border/80 bg-background/50 p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Playthrough Recap
              </h3>
              <p className="text-sm text-foreground/95 leading-relaxed">
                {activeRecap.recap_json.generalRecap.summary}
                {renderCitations(activeRecap.recap_json.generalRecap.sessionIds)}
              </p>
            </div>

            <div className="rounded-xl border border-border/80 bg-background/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  2. Last Recorded Progress
                </h3>
                {activeRecap.recap_json.lastRecordedProgress.sessionId
                  ? renderCitations([
                      activeRecap.recap_json.lastRecordedProgress.sessionId,
                    ])
                  : null}
              </div>
              <p className="text-sm text-foreground/95 leading-relaxed">
                {activeRecap.recap_json.lastRecordedProgress.summary}
              </p>
              <div className="grid gap-2 sm:grid-cols-3 pt-1">
                <div className="rounded-lg border border-border/60 bg-card/70 px-3 py-2">
                  <p className="text-[11px] text-muted-foreground">Chapter / Quest</p>
                  <p className="mt-0.5 text-xs font-medium text-foreground">
                    {activeRecap.recap_json.lastRecordedProgress.chapterOrQuest ||
                      "Unknown (not recorded)"}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 bg-card/70 px-3 py-2">
                  <p className="text-[11px] text-muted-foreground">Location</p>
                  <p className="mt-0.5 text-xs font-medium text-foreground">
                    {activeRecap.recap_json.lastRecordedProgress.location ||
                      "Unknown (not recorded)"}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 bg-card/70 px-3 py-2">
                  <p className="text-[11px] text-muted-foreground">Objective</p>
                  <p className="mt-0.5 text-xs font-medium text-foreground">
                    {activeRecap.recap_json.lastRecordedProgress.objective ||
                      "Unknown (not recorded)"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-border/80 bg-background/50 p-4 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <BookMarked className="h-3.5 w-3.5 text-primary" />
                  3. Important Events &amp; Decisions
                </h3>
                {activeRecap.recap_json.importantEventsAndDecisions.length ===
                0 ? (
                  <p className="text-xs text-muted-foreground">
                    No major events or decisions were explicitly recorded.
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm text-secondary-foreground">
                    {activeRecap.recap_json.importantEventsAndDecisions.map(
                      (item, i) => (
                        <li key={i} className="leading-relaxed">
                          <span className="text-primary mr-1.5">&bull;</span>
                          {item.description}
                          {renderCitations(item.sessionIds)}
                        </li>
                      )
                    )}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-border/80 bg-background/50 p-4 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Compass className="h-3.5 w-3.5 text-emerald-400" />
                  4. Unresolved Objectives
                </h3>
                {activeRecap.recap_json.unresolvedObjectives.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No open objectives found in your recorded entries.
                  </p>
                ) : (
                  <ul className="space-y-2.5 text-sm">
                    {activeRecap.recap_json.unresolvedObjectives.map((obj, i) => (
                      <li key={i} className="leading-relaxed">
                        <p className="font-medium text-foreground">
                          {obj.objective}
                          {renderCitations(obj.sessionIds)}
                        </p>
                        {obj.context ? (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {obj.context}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-background/50 p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                5. Mentioned Characters, Items &amp; Locations
              </h3>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-primary" />
                    Characters
                  </p>
                  {activeRecap.recap_json.relevantEntities.characters.length ===
                  0 ? (
                    <p className="text-xs text-muted-foreground">None mentioned</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {activeRecap.recap_json.relevantEntities.characters.map(
                        (c, i) => (
                          <li key={i} className="text-secondary-foreground">
                            <span className="font-medium text-foreground">
                              {c.name}
                            </span>
                            {c.details ? ` — ${c.details}` : ""}
                            {renderCitations(c.sessionIds)}
                          </li>
                        )
                      )}
                    </ul>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-primary" />
                    Items
                  </p>
                  {activeRecap.recap_json.relevantEntities.items.length === 0 ? (
                    <p className="text-xs text-muted-foreground">None mentioned</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {activeRecap.recap_json.relevantEntities.items.map(
                        (item, i) => (
                          <li key={i} className="text-secondary-foreground">
                            <span className="font-medium text-foreground">
                              {item.name}
                            </span>
                            {item.details ? ` — ${item.details}` : ""}
                            {renderCitations(item.sessionIds)}
                          </li>
                        )
                      )}
                    </ul>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    Locations
                  </p>
                  {activeRecap.recap_json.relevantEntities.locations.length ===
                  0 ? (
                    <p className="text-xs text-muted-foreground">None mentioned</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {activeRecap.recap_json.relevantEntities.locations.map(
                        (loc, i) => (
                          <li key={i} className="text-secondary-foreground">
                            <span className="font-medium text-foreground">
                              {loc.name}
                            </span>
                            {loc.details ? ` — ${loc.details}` : ""}
                            {renderCitations(loc.sessionIds)}
                          </li>
                        )
                      )}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 pt-1">
            <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5" />
                  6. Suggested Next Steps
                </h3>
                <Badge variant="default" className="text-[10px]">
                  AI Recommendation
                </Badge>
              </div>
              {activeRecap.recap_json.suggestedNextSteps.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Not enough context recorded to suggest next steps yet.
                </p>
              ) : (
                <ol className="space-y-2.5 text-sm">
                  {activeRecap.recap_json.suggestedNextSteps.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      <p className="font-medium text-foreground">
                        {i + 1}. {step.recommendation}
                        {renderCitations(step.basedOnSessionIds)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Why: {step.rationale}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="rounded-xl border border-border/80 bg-muted/40 p-4 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5" />
                7. Missing or Uncertain Information
              </h3>
              {activeRecap.recap_json.missingOrUncertainInfo.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No major gaps flagged in your recent entries.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {activeRecap.recap_json.missingOrUncertainInfo.map((m, i) => (
                    <li key={i} className="leading-relaxed">
                      <span className="font-medium text-foreground">
                        {m.topic}:
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {m.explanation}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <p className="font-mono text-[11px] text-muted-foreground/80">
            Generated {formatDate(activeRecap.created_at)} via{" "}
            {activeRecap.provider}/{activeRecap.model} ({activeRecap.session_count}{" "}
            {activeRecap.session_count === 1 ? "session" : "sessions"} analyzed)
          </p>
        </div>
      )}
    </section>
  );
}
