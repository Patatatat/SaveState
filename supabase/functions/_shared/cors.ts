const DEFAULT_ALLOWED_ORIGINS = [
  "https://patatatat.github.io",
  "http://localhost:5173",
  "http://localhost:4173",
];

function getAllowedOrigins(): string[] {
  const extra = Deno.env.get("ALLOWED_ORIGINS") ?? "";
  const parsed = extra
    .split(",")
    .map((o) => o.trim().toLowerCase().replace(/\/+$/, ""))
    .filter(Boolean);

  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...parsed]));
}

export function buildCorsHeaders(request: Request): Record<string, string> {
  const requestOrigin = request.headers.get("origin")?.trim() ?? "";
  const normalized = requestOrigin.toLowerCase().replace(/\/+$/, "");
  const allowed = getAllowedOrigins();

  const allowOrigin =
    normalized && allowed.includes(normalized)
      ? requestOrigin
      : "https://Patatatat.github.io";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}
