import { AlertTriangle, Terminal } from "lucide-react";

interface SetupNoticeProps {
  title: string;
  description: string;
  envVars: string[];
}

export function SetupNotice({ title, description, envVars }: SetupNoticeProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4 text-sm"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div className="space-y-2">
          <p className="font-medium text-amber-200">{title}</p>
          <p className="text-muted-foreground leading-relaxed">{description}</p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
            {envVars.map((v) => (
              <code
                key={v}
                className="rounded border border-border bg-background/80 px-1.5 py-0.5 font-mono text-xs text-foreground"
              >
                {v}
              </code>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
