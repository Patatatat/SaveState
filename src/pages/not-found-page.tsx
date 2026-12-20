import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="surface-card max-w-md w-full rounded-2xl p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-secondary text-primary">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold text-foreground">
          Entry not found
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This game, playthrough, or page does not exist or belongs to another account.
        </p>
        <div className="pt-2 flex items-center justify-center gap-2">
          <Button asChild>
            <Link to="/dashboard">Return to Dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
