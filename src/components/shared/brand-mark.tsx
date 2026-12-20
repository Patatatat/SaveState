import { BookmarkCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({
  size = "default",
  className,
}: {
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const iconBox =
    size === "lg"
      ? "h-10 w-10 rounded-xl"
      : size === "sm"
        ? "h-7 w-7 rounded-lg"
        : "h-8 w-8 rounded-lg";
  const iconSize = size === "lg" ? "h-5 w-5" : size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const textClass =
    size === "lg"
      ? "text-xl font-semibold tracking-tight"
      : size === "sm"
        ? "text-sm font-semibold tracking-tight"
        : "text-base font-semibold tracking-tight";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "flex items-center justify-center border border-primary/35 bg-primary/15 text-primary shadow-xs",
          iconBox
        )}
      >
        <BookmarkCheck className={iconSize} />
      </div>
      <span className={cn("text-foreground", textClass)}>SaveState</span>
    </div>
  );
}
