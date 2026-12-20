import { describe, expect, it } from "vitest";
import {
  catchMeUpRecapSchema,
  sanitizeRecapCitations,
  type CatchMeUpRecap,
} from "@/lib/ai/schema";
import { buildRecapUserPrompt } from "@/lib/ai/prompt";
import type { RecapPromptInput } from "@/lib/ai/provider";

const SESSION_1 = "11111111-1111-4111-8111-111111111111";
const SESSION_2 = "22222222-2222-4222-8222-222222222222";
const FOREIGN_SESSION = "99999999-9999-4999-8999-999999999999";

const SAMPLE_INPUT: RecapPromptInput = {
  game: {
    title: "Hollow Knight",
    platform: "Nintendo Switch",
    genre: "Metroidvania",
    developer: "Team Cherry",
    release_year: 2017,
  },
  playthrough: {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    name: "First Blind Run",
    difficulty: "Normal",
    status: "active",
    started_at: "2026-10-01",
    completed_at: null,
    current_chapter: "City of Tears",
    current_location: "King's Station Bench",
    current_objective: "Find the entrance to the Royal Waterways",
    notes: "Trying to avoid guides.",
  },
  sessions: [
    {
      id: SESSION_1,
      session_date: "2026-10-01",
      duration_minutes: 75,
      location: "Greenpath",
      chapter_or_quest: "Hornet Encounter",
      summary: "Defeated Hornet and unlocked Mothwing Cloak dash.",
      important_events: "Unlocked dash ability.",
      current_objectives: "Head downward toward Fungal Wastes.",
      notes: "Need to revisit locked door near Stag Station.",
      attachment_captions: ["Map screenshot before Hornet arena"],
    },
    {
      id: SESSION_2,
      session_date: "2026-10-14",
      duration_minutes: 90,
      location: "City of Tears",
      chapter_or_quest: "Soul Sanctum",
      summary: "Upgraded Nail once at the Nailsmith and rested at King's Station.",
      important_events: "Bought Simple Key from Sly.",
      current_objectives: "Use Simple Key to explore below City of Tears.",
      notes: "",
      attachment_captions: [],
    },
  ],
};

const SAMPLE_RECAP: CatchMeUpRecap = {
  generalRecap: {
    summary:
      "You defeated Hornet in Greenpath to gain the Mothwing Cloak, later reached City of Tears, upgraded your Nail, and bought a Simple Key from Sly.",
    sessionIds: [SESSION_1, SESSION_2, FOREIGN_SESSION],
  },
  lastRecordedProgress: {
    summary: "Rested at King's Station after upgrading the Nail.",
    sessionDate: "2026-10-14",
    location: "City of Tears",
    chapterOrQuest: "Soul Sanctum",
    objective: "Use Simple Key to explore below City of Tears.",
    sessionId: SESSION_2,
  },
  importantEventsAndDecisions: [
    {
      description: "Defeated Hornet and unlocked Mothwing Cloak.",
      sessionIds: [SESSION_1],
    },
    {
      description: "Purchased a Simple Key from Sly and upgraded the Nail.",
      sessionIds: [SESSION_2, FOREIGN_SESSION],
    },
  ],
  unresolvedObjectives: [
    {
      objective: "Use Simple Key below City of Tears",
      context: "Recorded at the end of session 2.",
      sessionIds: [SESSION_2],
    },
  ],
  relevantEntities: {
    characters: [
      {
        name: "Hornet",
        details: "Defeated in Greenpath.",
        sessionIds: [SESSION_1],
      },
      {
        name: "Sly",
        details: "Sold a Simple Key.",
        sessionIds: [SESSION_2],
      },
    ],
    items: [
      {
        name: "Simple Key",
        details: "Bought from Sly.",
        sessionIds: [SESSION_2],
      },
    ],
    locations: [
      {
        name: "City of Tears",
        details: "Latest recorded location.",
        sessionIds: [SESSION_2],
      },
    ],
  },
  suggestedNextSteps: [
    {
      recommendation: "Look for the locked hatch beneath City of Tears.",
      rationale: "You noted wanting to use the Simple Key below City of Tears.",
      basedOnSessionIds: [SESSION_2],
    },
  ],
  missingOrUncertainInfo: [
    {
      topic: "Soul Sanctum boss outcome",
      explanation:
        "You tagged Soul Sanctum as the chapter/quest, but did not record whether you cleared its boss.",
    },
  ],
};

describe("Catch Me Up AI Schema, Prompt, and Citation Verification", () => {
  it("serializes only the single playthrough's metadata and chronological sessions into the prompt", () => {
    const prompt = buildRecapUserPrompt(SAMPLE_INPUT);

    expect(prompt).toContain("Hollow Knight");
    expect(prompt).toContain("First Blind Run");
    expect(prompt).toContain(`session_id: ${SESSION_1}`);
    expect(prompt).toContain(`session_id: ${SESSION_2}`);
    expect(prompt).toContain("Map screenshot before Hornet arena");
    expect(prompt.indexOf(SESSION_1)).toBeLessThan(prompt.indexOf(SESSION_2));
  });

  it("validates structured JSON recap against catchMeUpRecapSchema", () => {
    const parsed = catchMeUpRecapSchema.parse(SAMPLE_RECAP);
    expect(parsed.relevantEntities.characters).toHaveLength(2);
    expect(parsed.missingOrUncertainInfo).toHaveLength(1);
  });

  it("strips hallucinated or foreign session IDs deterministically", () => {
    const validIds = new Set([SESSION_1, SESSION_2]);
    const { recap, strippedCitationCount } = sanitizeRecapCitations(
      SAMPLE_RECAP,
      validIds
    );

    expect(strippedCitationCount).toBe(2);
    expect(recap.generalRecap.sessionIds).toEqual([SESSION_1, SESSION_2]);
    expect(recap.importantEventsAndDecisions[1].sessionIds).toEqual([
      SESSION_2,
    ]);
    expect(recap.lastRecordedProgress.sessionId).toBe(SESSION_2);
  });

  it("nullifies lastRecordedProgress.sessionId if it is invalid", () => {
    const { recap, strippedCitationCount } = sanitizeRecapCitations(
      {
        ...SAMPLE_RECAP,
        lastRecordedProgress: {
          ...SAMPLE_RECAP.lastRecordedProgress,
          sessionId: FOREIGN_SESSION,
        },
      },
      new Set([SESSION_1, SESSION_2])
    );

    expect(recap.lastRecordedProgress.sessionId).toBeNull();
    expect(strippedCitationCount).toBeGreaterThanOrEqual(1);
  });
});
