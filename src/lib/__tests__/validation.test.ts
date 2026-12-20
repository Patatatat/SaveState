import { describe, expect, it } from "vitest";
import {
  createGameSchema,
  createPlaythroughSchema,
  createSessionSchema,
  validateImageUpload,
} from "@/lib/validation/schemas";

const SAMPLE_UUID = "11111111-1111-4111-8111-111111111111";

describe("SaveState Validation Schemas", () => {
  it("validates a valid game payload and applies defaults", () => {
    const parsed = createGameSchema.parse({
      title: "  Baldur's Gate 3  ",
      platform: "PC",
    });

    expect(parsed.title).toBe("Baldur's Gate 3");
    expect(parsed.platform).toBe("PC");
    expect(parsed.status).toBe("backlog");
    expect(parsed.genre).toBe("");
    expect(parsed.release_year).toBeNull();
  });

  it("rejects games with missing titles or invalid release years", () => {
    expect(() =>
      createGameSchema.parse({ title: "   ", platform: "PC" })
    ).toThrow();

    expect(() =>
      createGameSchema.parse({
        title: "Elden Ring",
        platform: "PS5",
        release_year: 1950,
      })
    ).toThrow();
  });

  it("rejects playthroughs where completion date precedes start date", () => {
    const result = createPlaythroughSchema.safeParse({
      game_id: SAMPLE_UUID,
      name: "Blind First Run",
      started_at: "2026-06-10",
      completed_at: "2026-06-01",
    });

    expect(result.success).toBe(false);
  });

  it("accepts quick gaming sessions with only a brief summary or objective", () => {
    const quickSession = createSessionSchema.parse({
      playthrough_id: SAMPLE_UUID,
      session_date: "2026-12-20",
      summary: "Reached Last Light Inn and spoke with Jaheira.",
    });

    expect(quickSession.summary).toContain("Last Light Inn");
    expect(quickSession.sync_playthrough_progress).toBe(true);
    expect(quickSession.duration_minutes).toBeNull();
  });

  it("rejects completely empty gaming sessions", () => {
    const result = createSessionSchema.safeParse({
      playthrough_id: SAMPLE_UUID,
      session_date: "2026-12-20",
      summary: "   ",
      notes: "",
    });

    expect(result.success).toBe(false);
  });

  it("validates image MIME types and file size limits", () => {
    expect(
      validateImageUpload(
        { type: "image/webp", size: 200_000, name: "boss.webp" },
        "screenshot"
      )
    ).toEqual({ ok: true, extension: "webp" });

    expect(
      validateImageUpload(
        { type: "image/gif", size: 200_000, name: "anim.gif" },
        "cover"
      ).ok
    ).toBe(false);

    expect(
      validateImageUpload(
        { type: "application/pdf", size: 50_000, name: "doc.pdf" },
        "screenshot"
      ).ok
    ).toBe(false);

    expect(
      validateImageUpload(
        { type: "image/png", size: 12 * 1024 * 1024, name: "huge.png" },
        "screenshot"
      ).ok
    ).toBe(false);
  });
});
