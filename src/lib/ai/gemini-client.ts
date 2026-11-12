/**
 * Core Gemini API Client
 * Configured for Google Gemini 3.5 Flash (gemini-3.5-flash)
 * Supports multimodal inputs (images, PDFs, clinical text), structured JSON output,
 * and clinical safety boundaries aligned with Project Report FR-10, FR-11, FR-15.
 */

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";
export const FALLBACK_GEMINI_MODEL = "gemini-2.5-flash";

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
}

export interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string; // Base64 encoded string
  };
}

export interface GeminiContent {
  role?: "user" | "model" | "system";
  parts: GeminiPart[];
}

export interface GeminiGenerationConfig {
  temperature?: number;
  topP?: number;
  maxOutputTokens?: number;
  responseMimeType?: "text/plain" | "application/json";
  responseSchema?: Record<string, unknown>;
}

export interface GeminiCallParams {
  systemInstruction?: string;
  contents: GeminiContent[];
  generationConfig?: GeminiGenerationConfig;
  timeoutMs?: number;
  model?: string;
}

export interface GeminiCallResult<T = string> {
  success: boolean;
  model: string;
  text?: string;
  data?: T;
  error?: string;
}

/**
 * Invokes the Gemini API with structured or freeform output.
 * If the primary model fails or times out, safely tries a fallback model before failing gracefully.
 */
export async function callGeminiApi<T = string>(
  params: GeminiCallParams
): Promise<GeminiCallResult<T>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      success: false,
      model: params.model || DEFAULT_GEMINI_MODEL,
      error: "GEMINI_API_KEY environment variable is not configured.",
    };
  }

  const primaryModel = params.model || DEFAULT_GEMINI_MODEL;
  const timeoutMs = params.timeoutMs || 12000;

  // 1. Attempt with Primary Model (gemini-3.5-flash)
  const primaryResult = await executeGeminiRequest<T>(primaryModel, apiKey, params, timeoutMs);
  if (primaryResult.success) {
    return primaryResult;
  }

  console.warn(
    `[gemini-client] Primary model ${primaryModel} failed: ${primaryResult.error}. Attempting fallback model ${FALLBACK_GEMINI_MODEL}.`
  );

  // 2. Attempt with Fallback Model (gemini-2.5-flash)
  const fallbackResult = await executeGeminiRequest<T>(
    FALLBACK_GEMINI_MODEL,
    apiKey,
    params,
    timeoutMs
  );
  return fallbackResult;
}

async function executeGeminiRequest<T>(
  model: string,
  apiKey: string,
  params: GeminiCallParams,
  timeoutMs: number
): Promise<GeminiCallResult<T>> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const bodyPayload: Record<string, unknown> = {
    contents: params.contents,
  };

  if (params.systemInstruction) {
    bodyPayload.systemInstruction = {
      parts: [{ text: params.systemInstruction }],
    };
  }

  if (params.generationConfig) {
    bodyPayload.generationConfig = params.generationConfig;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      return {
        success: false,
        model,
        error: `HTTP ${response.status}: ${errText.slice(0, 300)}`,
      };
    }

    const json = await response.json();
    const candidate = json?.candidates?.[0];
    const textPart = candidate?.content?.parts?.[0]?.text;

    if (typeof textPart !== "string") {
      return {
        success: false,
        model,
        error: "No candidate text part returned by Gemini.",
      };
    }

    if (params.generationConfig?.responseMimeType === "application/json") {
      try {
        const cleanJsonStr = cleanJsonOutput(textPart);
        const parsed = JSON.parse(cleanJsonStr) as T;
        return {
          success: true,
          model,
          text: textPart,
          data: parsed,
        };
      } catch (parseErr) {
        return {
          success: false,
          model,
          text: textPart,
          error: `Failed to parse JSON response: ${(parseErr as Error).message}`,
        };
      }
    }

    return {
      success: true,
      model,
      text: textPart,
      data: textPart as unknown as T,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    const isAbort = (err as { name?: string })?.name === "AbortError";
    return {
      success: false,
      model,
      error: isAbort ? `Request timed out after ${timeoutMs}ms` : (err as Error).message,
    };
  }
}

function cleanJsonOutput(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```json")) {
    return trimmed.replace(/^```json\s*/i, "").replace(/\s*```$/, "");
  }
  if (trimmed.startsWith("```")) {
    return trimmed.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }
  return trimmed;
}
