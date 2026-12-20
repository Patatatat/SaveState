import { z } from "zod";

export const citedFactSchema = z.object({
  description: z.string().min(1),
  sessionIds: z.array(z.string()),
});

export const unresolvedObjectiveSchema = z.object({
  objective: z.string().min(1),
  context: z.string(),
  sessionIds: z.array(z.string()),
});

export const entityMentionSchema = z.object({
  name: z.string().min(1),
  details: z.string(),
  sessionIds: z.array(z.string()),
});

export const suggestedNextStepSchema = z.object({
  recommendation: z.string().min(1),
  rationale: z.string().min(1),
  basedOnSessionIds: z.array(z.string()),
});

export const missingInfoSchema = z.object({
  topic: z.string().min(1),
  explanation: z.string().min(1),
});

export const catchMeUpRecapSchema = z.object({
  generalRecap: z.object({
    summary: z.string().min(1),
    sessionIds: z.array(z.string()),
  }),
  lastRecordedProgress: z.object({
    summary: z.string().min(1),
    sessionDate: z.string().nullable(),
    location: z.string().nullable(),
    chapterOrQuest: z.string().nullable(),
    objective: z.string().nullable(),
    sessionId: z.string().nullable(),
  }),
  importantEventsAndDecisions: z.array(citedFactSchema),
  unresolvedObjectives: z.array(unresolvedObjectiveSchema),
  relevantEntities: z.object({
    characters: z.array(entityMentionSchema),
    items: z.array(entityMentionSchema),
    locations: z.array(entityMentionSchema),
  }),
  suggestedNextSteps: z.array(suggestedNextStepSchema),
  missingOrUncertainInfo: z.array(missingInfoSchema),
});

export type CatchMeUpRecap = z.infer<typeof catchMeUpRecapSchema>;

/**
 * Deterministically verifies that every sessionId referenced in an AI recap
 * actually belongs to the exact playthrough sessions provided as context.
 * Removes any unrecognized or fabricated session IDs.
 */
export function sanitizeRecapCitations(
  recap: CatchMeUpRecap,
  validSessionIds: ReadonlySet<string>
): { recap: CatchMeUpRecap; strippedCitationCount: number } {
  let strippedCitationCount = 0;

  const filterIds = (ids: string[]): string[] => {
    const unique: string[] = [];
    for (const id of ids) {
      if (validSessionIds.has(id)) {
        if (!unique.includes(id)) unique.push(id);
      } else {
        strippedCitationCount += 1;
      }
    }
    return unique;
  };

  let lastSessionId = recap.lastRecordedProgress.sessionId;
  if (lastSessionId && !validSessionIds.has(lastSessionId)) {
    strippedCitationCount += 1;
    lastSessionId = null;
  }

  const sanitized: CatchMeUpRecap = {
    generalRecap: {
      summary: recap.generalRecap.summary,
      sessionIds: filterIds(recap.generalRecap.sessionIds),
    },
    lastRecordedProgress: {
      ...recap.lastRecordedProgress,
      sessionId: lastSessionId,
    },
    importantEventsAndDecisions: recap.importantEventsAndDecisions.map((item) => ({
      ...item,
      sessionIds: filterIds(item.sessionIds),
    })),
    unresolvedObjectives: recap.unresolvedObjectives.map((item) => ({
      ...item,
      sessionIds: filterIds(item.sessionIds),
    })),
    relevantEntities: {
      characters: recap.relevantEntities.characters.map((e) => ({
        ...e,
        sessionIds: filterIds(e.sessionIds),
      })),
      items: recap.relevantEntities.items.map((e) => ({
        ...e,
        sessionIds: filterIds(e.sessionIds),
      })),
      locations: recap.relevantEntities.locations.map((e) => ({
        ...e,
        sessionIds: filterIds(e.sessionIds),
      })),
    },
    suggestedNextSteps: recap.suggestedNextSteps.map((step) => ({
      ...step,
      basedOnSessionIds: filterIds(step.basedOnSessionIds),
    })),
    missingOrUncertainInfo: recap.missingOrUncertainInfo,
  };

  return { recap: sanitized, strippedCitationCount };
}
