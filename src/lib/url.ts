/**
 * Normalizes a GitHub Pages or custom static app base URL so it always ends with `/`.
 */
export function normalizePagesBaseUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const normalizedPath = parsed.pathname.endsWith("/")
    ? parsed.pathname
    : `${parsed.pathname}/`;

  return `${parsed.origin}${normalizedPath}`;
}

/**
 * Builds the PKCE email confirmation redirect URL for GitHub Pages + HashRouter.
 * Uses the repository base URL (e.g. https://Patatatat.github.io/SaveState/)
 * without a `#` hash so Supabase appends `?code=...` cleanly without colliding
 * with React Router's HashRouter fragment.
 */
export function buildAuthRedirectUrl(options: {
  configuredAppUrl?: string;
  windowOrigin?: string;
  basePath?: string;
}): string {
  const fromConfig = normalizePagesBaseUrl(options.configuredAppUrl);
  if (fromConfig) {
    return fromConfig;
  }

  if (options.windowOrigin) {
    const base = options.basePath || "/";
    const normalizedBase = base.startsWith("/") ? base : `/${base}`;
    const withTrailing = normalizedBase.endsWith("/")
      ? normalizedBase
      : `${normalizedBase}/`;
    return `${options.windowOrigin}${withTrailing}`;
  }

  return "https://Patatatat.github.io/SaveState/";
}

/**
 * Sanitizes relative post-auth router paths to prevent open redirects.
 */
export function sanitizeNextPath(next: string | null | undefined): string {
  if (!next) return "/dashboard";
  if (
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\")
  ) {
    return next;
  }
  return "/dashboard";
}
