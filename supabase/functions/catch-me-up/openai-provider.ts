import type {
  RecapPromptInput,
  RecapProvider,
  RecapProviderResult,
} from "./provider.ts";
import {
  buildRecapUserPrompt,
  CATCH_ME_UP_SYSTEM_PROMPT,
  RECAP_PROMPT_VERSION,
} from "./prompt.ts";
import { catchMeUpRecapSchema, sanitizeRecapCitations } from "./schema.ts";

const CATCH_ME_UP_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "generalRecap",
    "lastRecordedProgress",
    "importantEventsAndDecisions",
    "unresolvedObjectives",
    "relevantEntities",
    "suggestedNextSteps",
    "missingOrUncertainInfo",
  ],
  properties: {
    generalRecap: {
      type: "object",
      additionalProperties: false,
      required: ["summary", "sessionIds"],
      properties: {
        summary: { type: "string" },
        sessionIds: { type: "array", items: { type: "string" } },
      },
    },
    lastRecordedProgress: {
      type: "object",
      additionalProperties: false,
      required: [
        "summary",
        "sessionDate",
        "location",
        "chapterOrQuest",
        "objective",
        "sessionId",
      ],
      properties: {
        summary: { type: "string" },
        sessionDate: { type: ["string", "null"] },
        location: { type: ["string", "null"] },
        chapterOrQuest: { type: ["string", "null"] },
        objective: { type: ["string", "null"] },
        sessionId: { type: ["string", "null"] },
      },
    },
    importantEventsAndDecisions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["description", "sessionIds"],
        properties: {
          description: { type: "string" },
          sessionIds: { type: "array", items: { type: "string" } },
        },
      },
    },
    unresolvedObjectives: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["objective", "context", "sessionIds"],
        properties: {
          objective: { type: "string" },
          context: { type: "string" },
          sessionIds: { type: "array", items: { type: "string" } },
        },
      },
    },
    relevantEntities: {
      type: "object",
      additionalProperties: false,
      required: ["characters", "items", "locations"],
      properties: {
        characters: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["name", "details", "sessionIds"],
            properties: {
              name: { type: "string" },
              details: { type: "string" },
              sessionIds: { type: "array", items: { type: "string" } },
            },
          },
        },
        items: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["name", "details", "sessionIds"],
            properties: {
              name: { type: "string" },
              details: { type: "string" },
              sessionIds: { type: "array", items: { type: "string" } },
            },
          },
        },
        locations: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["name", "details", "sessionIds"],
            properties: {
              name: { type: "string" },
              details: { type: "string" },
              sessionIds: { type: "array", items: { type: "string" } },
            },
          },
        },
      },
    },
    suggestedNextSteps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["recommendation", "rationale", "basedOnSessionIds"],
        properties: {
          recommendation: { type: "string" },
          rationale: { type: "string" },
          basedOnSessionIds: { type: "array", items: { type: "string" } },
        },
      },
    },
    missingOrUncertainInfo: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["topic", "explanation"],
        properties: {
          topic: { type: "string" },
          explanation: { type: "string" },
        },
      },
    },
  },
} as const;

export class OpenAIRecapProvider implements RecapProvider {
  readonly name = "openai";
  private readonly apiKey: string;
  private readonly model: string;

  constructor(options: { apiKey: string; model: string }) {
    this.apiKey = options.apiKey;
    this.model = options.model;
  }

  async generateRecap(input: RecapPromptInput): Promise<RecapProviderResult> {
    const userPrompt = buildRecapUserPrompt(input);

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        messages: [
          { role: "system", content: CATCH_ME_UP_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "savestate_catch_me_up_recap",
            strict: true,
            schema: CATCH_ME_UP_JSON_SCHEMA,
          },
        },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      console.error(
        JSON.stringify({
          level: "error",
          event: "openai.request_failed",
          status,
        })
      );
      throw new Error(
        status === 401
          ? "OpenAI API key configured in Supabase Edge Function secrets is invalid."
          : `OpenAI API request failed (HTTP ${status}).`
      );
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new Error("AI provider returned an empty recap response.");
    }

    const parsedJson = JSON.parse(content);
    const validated = catchMeUpRecapSchema.parse(parsedJson);
    const validSessionIds = new Set(input.sessions.map((s) => s.id));
    const { recap, strippedCitationCount } = sanitizeRecapCitations(
      validated,
      validSessionIds
    );

    if (strippedCitationCount > 0) {
      console.warn(
        JSON.stringify({
          level: "warn",
          event: "ai.recap_stripped_invalid_citations",
          playthroughId: input.playthrough.id,
          strippedCitationCount,
        })
      );
    }

    return {
      provider: this.name,
      model: this.model,
      promptVersion: RECAP_PROMPT_VERSION,
      recap,
    };
  }
}

export function createRecapProvider(): RecapProvider {
  const provider = (Deno.env.get("AI_PROVIDER") || "openai").toLowerCase();
  const apiKey = Deno.env.get("OPENAI_API_KEY")?.trim() ?? "";
  const model = Deno.env.get("OPENAI_MODEL")?.trim() || "gpt-4o-mini";

  if (provider !== "openai") {
    throw new Error(
      `Unsupported AI_PROVIDER "${provider}". Supported providers: openai.`
    );
  }

  if (!apiKey || apiKey.includes("sk-your-openai-api-key")) {
    throw new Error("AI_NOT_CONFIGURED");
  }

  return new OpenAIRecapProvider({ apiKey, model });
}
