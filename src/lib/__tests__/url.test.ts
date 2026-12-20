import { describe, expect, it } from "vitest";
import {
  buildAuthRedirectUrl,
  normalizePagesBaseUrl,
  sanitizeNextPath,
} from "@/lib/url";

describe("GitHub Pages URL & Auth Redirect Helpers", () => {
  it("normalizes GitHub Pages base URL with lowercase host, exact path case, and trailing slash", () => {
    expect(
      normalizePagesBaseUrl("https://Patatatat.github.io/SaveState")
    ).toBe("https://patatatat.github.io/SaveState/");
    expect(
      normalizePagesBaseUrl("https://patatatat.github.io/SaveState/")
    ).toBe("https://patatatat.github.io/SaveState/");
    expect(normalizePagesBaseUrl("not-a-url")).toBeNull();
  });

  it("builds PKCE emailRedirectTo URL without hash collision for GitHub Pages", () => {
    const prodRedirect = buildAuthRedirectUrl({
      configuredAppUrl: "https://Patatatat.github.io/SaveState",
      windowOrigin: "https://patatatat.github.io",
      basePath: "/SaveState/",
    });
    expect(prodRedirect).toBe("https://patatatat.github.io/SaveState/");
    expect(prodRedirect).not.toContain("#");

    const windowFallback = buildAuthRedirectUrl({
      windowOrigin: "https://patatatat.github.io",
      basePath: "/SaveState/",
    });
    expect(windowFallback).toBe("https://patatatat.github.io/SaveState/");
  });

  it("prevents open redirects in sanitizeNextPath", () => {
    expect(sanitizeNextPath("/playthroughs/123")).toBe("/playthroughs/123");
    expect(sanitizeNextPath("https://evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath(null)).toBe("/dashboard");
  });
});
