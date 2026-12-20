import type { RecapPromptInput } from "@/lib/ai/provider";

export const RECAP_PROMPT_VERSION = "v1.0";

export const CATCH_ME_UP_SYSTEM_PROMPT = `You are Catch Me Up, the personal gaming memory assistant inside SaveState.

Your job is to help a player returning to a single specific playthrough recall what happened in their recorded gaming journal, where they left off, and what they might consider doing next.

STRICT GROUNDING RULES (NON-NEGOTIABLE):
1. Use ONLY facts present in the supplied game metadata, playthrough metadata, and session entries below.
2. NEVER fabricate, infer, or pull from outside game lore any completed quests, characters, bosses, items, dialogue, choices, stats, or plot twists that are NOT explicitly recorded by the user.
3. Clearly distinguish recorded facts from recommendations:
   - "generalRecap", "lastRecordedProgress", "importantEventsAndDecisions", "unresolvedObjectives", and "relevantEntities" MUST contain ONLY facts grounded in the user's journal.
   - "suggestedNextSteps" is the ONLY section for recommendations; every suggestion must explain its rationale based on recorded journal entries.
4. When information is missing, unclear, or ambiguous in the journal (for example: no current location recorded, unresolved quest outcome never logged, long gap with few notes), explicitly document it in "missingOrUncertainInfo" and set unknown nullable fields in "lastRecordedProgress" to null.
5. Link EVERY factual statement, event, unresolved objective, entity mention, and suggestion rationale to the exact UUID session IDs provided in the journal (e.g. ["<session-uuid>"]). Never invent session IDs.
6. Only analyze this single playthrough. Do not speculate about other playthroughs.
7. Keep writing clear, scannable, concise, and faithful to the player's own notes.`;

export function buildRecapUserPrompt(input: RecapPromptInput): string {
  const metadataBlock = [
    `GAME METADATA (User-Provided):`,
    `- Title: ${input.game.title}`,
    `- Platform: ${input.game.platform}`,
    `- Genre: ${input.game.genre || "Unknown"}`,
    `- Developer: ${input.game.developer || "Unknown"}`,
    `- Release Year: ${input.game.release_year ?? "Unknown"}`,
    ``,
    `PLAYTHROUGH METADATA:`,
    `- Playthrough Name: ${input.playthrough.name}`,
    `- Status: ${input.playthrough.status}`,
    `- Difficulty: ${input.playthrough.difficulty || "Not specified"}`,
    `- Started: ${input.playthrough.started_at || "Not specified"}`,
    `- Completed: ${input.playthrough.completed_at || "Not completed"}`,
    `- Recorded Current Chapter: ${input.playthrough.current_chapter || "Not specified"}`,
    `- Recorded Current Location: ${input.playthrough.current_location || "Not specified"}`,
    `- Recorded Current Objective: ${input.playthrough.current_objective || "Not specified"}`,
    `- Playthrough Notes: ${input.playthrough.notes || "None"}`,
  ].join("\n");

  const sessionsBlock = input.sessions
    .map((session, index) => {
      const lines = [
        `--- SESSION ${index + 1} ---`,
        `session_id: ${session.id}`,
        `session_date: ${session.session_date}`,
        `duration_minutes: ${session.duration_minutes ?? "Unknown"}`,
        `chapter_or_quest: ${session.chapter_or_quest || "Not recorded"}`,
        `location: ${session.location || "Not recorded"}`,
        `summary: ${session.summary || "Not recorded"}`,
        `important_events_and_decisions: ${session.important_events || "Not recorded"}`,
        `current_objectives: ${session.current_objectives || "Not recorded"}`,
        `notes: ${session.notes || "Not recorded"}`,
      ];
      if (session.attachment_captions.length > 0) {
        lines.push(`screenshot_captions: ${session.attachment_captions.join(" | ")}`);
      }
      return lines.join("\n");
    })
    .join("\n\n");

  return `${metadataBlock}

CHRONOLOGICAL GAMING JOURNAL (${input.sessions.length} ${input.sessions.length === 1 ? "session" : "sessions"}, oldest to newest):

${sessionsBlock}

Generate the structured Catch Me Up JSON recap strictly adhering to the schema and grounding rules. Cite exact session_id UUIDs from the entries above.`;
}
