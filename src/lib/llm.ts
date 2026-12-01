import { GoogleGenerativeAI, type ResponseSchema } from "@google/generative-ai";
import OpenAI from "openai";
import { config } from "./config";

/**
 * Run `gemini` and `openai` in the order set by `config.model`, falling back
 * to the other provider if the first one throws (no credit, bad key, outage).
 */
export async function withProviderFallback<T>(
  label: string,
  gemini: () => Promise<T>,
  openai: () => Promise<T>,
): Promise<T> {
  const providers = config.model.startsWith("gpt-")
    ? [{ name: "OpenAI", run: openai }, { name: "Gemini", run: gemini }]
    : [{ name: "Gemini", run: gemini }, { name: "OpenAI", run: openai }];

  try {
    return await providers[0].run();
  } catch (primaryErr) {
    console.warn(`[${label}] ${providers[0].name} failed, falling back to ${providers[1].name}:`, primaryErr);
    return await providers[1].run();
  }
}

type GenerateTextOptions = {
  /** Log prefix, e.g. "redesign-prompt". */
  label: string;
  system?: string;
  prompt: string;
  /** Ask for JSON output matching this schema. */
  schema?: ResponseSchema;
  /** Gemini only: gpt-5-mini supports only its default temperature. */
  temperature?: number;
};

let openaiClient: OpenAI | null = null;

async function viaGemini(o: GenerateTextOptions): Promise<string> {
  if (!config.env.google) throw new Error("GOOGLE_AI_API_KEY not set");
  const model = new GoogleGenerativeAI(config.env.google).getGenerativeModel({
    model: "gemini-2.5-flash",
    ...(o.system ? { systemInstruction: o.system } : {}),
    generationConfig: {
      ...(o.schema ? { responseMimeType: "application/json", responseSchema: o.schema } : {}),
      ...(o.temperature !== undefined ? { temperature: o.temperature } : {}),
    },
  });
  const result = await model.generateContent(o.prompt);
  return result.response.text().trim();
}

async function viaOpenAI(o: GenerateTextOptions): Promise<string> {
  if (!config.env.openai) throw new Error("OPENAI_API_KEY not set");
  openaiClient ??= new OpenAI({ apiKey: config.env.openai });

  const system = [
    o.system,
    o.schema ? `Respond with a single JSON object that matches this JSON schema:\n${JSON.stringify(o.schema)}` : null,
  ].filter(Boolean).join("\n\n");

  const response = await openaiClient.chat.completions.create({
    model: "gpt-5-mini",
    reasoning_effort: "low",
    messages: [
      ...(system ? [{ role: "system" as const, content: system }] : []),
      { role: "user" as const, content: o.prompt },
    ],
    ...(o.schema ? { response_format: { type: "json_object" as const } } : {}),
  });
  const text = response.choices[0]?.message?.content?.trim();
  if (!text) throw new Error("gpt-5-mini returned an empty response");
  return text;
}

/** Generate text (or JSON, when `schema` is set) with provider fallback. */
export function generateText(o: GenerateTextOptions): Promise<string> {
  return withProviderFallback(o.label, () => viaGemini(o), () => viaOpenAI(o));
}
