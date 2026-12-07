import { env } from "../../config/env";

/**
 * Minimal Google Gemini `generateContent` call with function calling (plain fetch: no SDK in the
 * serverless bundle). The assistant service runs the tool loop; this file only talks HTTP.
 */
export type GeminiPart =
  | { text: string; thoughtSignature?: string }
  | {
      functionCall: { name: string; args?: Record<string, unknown> };
      thoughtSignature?: string;
    }
  | { functionResponse: { name: string; response: Record<string, unknown> } };
export type GeminiContent = { role: "user" | "model"; parts: GeminiPart[] };

export type GeminiSchema = {
  type: "OBJECT" | "STRING" | "INTEGER" | "NUMBER" | "BOOLEAN" | "ARRAY";
  description?: string;
  enum?: string[];
  properties?: Record<string, GeminiSchema>;
  required?: string[];
  items?: GeminiSchema;
};
export type GeminiFunction = {
  name: string;
  description: string;
  parameters?: GeminiSchema;
};

export class GeminiUnavailableError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

const DEFAULT_MODEL = "gemini-2.5-flash";
const TIMEOUT_MS = 25_000;

export async function generate(opts: {
  system: string;
  contents: GeminiContent[];
  tools: GeminiFunction[];
}): Promise<GeminiContent> {
  if (!env.GEMINI_API_KEY)
    throw new GeminiUnavailableError("GEMINI_API_KEY is not set");
  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: opts.system }] },
          contents: opts.contents,
          ...(opts.tools.length
            ? { tools: [{ functionDeclarations: opts.tools }] }
            : {}),
          generationConfig: { temperature: 0.3, maxOutputTokens: 1200 },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
  } catch {
    throw new GeminiUnavailableError("Gemini network error or timeout", 0);
  }
  if (!res.ok) {
    // The body may describe the account (billing, quota); log the status only, never echo it to users.
    throw new GeminiUnavailableError(`Gemini API ${res.status}`, res.status);
  }
  const body = (await res.json().catch(() => ({}))) as {
    candidates?: { content?: GeminiContent }[];
  };
  const content = body.candidates?.[0]?.content;
  if (!content?.parts?.length)
    throw new GeminiUnavailableError("Gemini returned no content");
  return { role: "model", parts: content.parts };
}
