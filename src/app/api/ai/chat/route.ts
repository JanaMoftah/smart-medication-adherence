/**
 * General chatbot (platform help + medication adherence education) backed by Gemini.
 * Sends only the typed conversation to Gemini; no Firestore patient records.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, requireAuthenticatedUser } from "@/lib/api/auth-guard";

const ChatSchema = z.object({
  lang: z.enum(["en", "ar"]).default("en"),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        text: z.string().trim().min(1).max(4000),
      })
    )
    .min(1)
    .max(20),
});

const SYSTEM_PROMPT = [
  "You are the assistant of a medication adherence and health tracking web platform.",
  "Help with using the platform (medications, schedules, dose history, lab reports, caregivers, settings) and with general education about taking medicines on time.",
  "Never diagnose, prescribe, or tell the user to start, stop, or change a dose. Refer those questions to their doctor or pharmacist.",
  "If the message suggests an emergency (e.g. chest pain, trouble breathing, overdose, severe allergic reaction, self-harm), tell the user to contact emergency services immediately (123 for ambulance in Egypt).",
  "You cannot see the user's records. Do not claim that you can.",
  "Keep answers short and clear.",
].join("\n");

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const rateLimited = enforceRateLimit(`chat:${auth.context.uid}`, 10, 60_000);
  if (rateLimited) return rateLimited;

  const parsed = ChatSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid chat request." }, { status: 400 });
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "Chat is not configured." }, { status: 503 });
  }

  const { messages, lang } = parsed.data;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: `${SYSTEM_PROMPT}\nDefault language: ${lang === "ar" ? "Arabic" : "English"}. Reply in the user's language.` }],
          },
          contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
          generationConfig: { maxOutputTokens: 2048 },
        }),
        signal: AbortSignal.timeout(20_000),
      }
    );
    if (!res.ok) {
      console.error("[api/ai/chat] Gemini status:", res.status);
      return NextResponse.json({ error: "Assistant unavailable." }, { status: 502 });
    }
    const json = await res.json();
    const reply: string = (json?.candidates?.[0]?.content?.parts ?? [])
      .map((p: { text?: string }) => p.text ?? "")
      .join("")
      .trim();
    if (!reply) {
      return NextResponse.json({ error: "Assistant returned no answer." }, { status: 502 });
    }
    return NextResponse.json({ reply: reply.slice(0, 4000) });
  } catch (err) {
    console.error("[api/ai/chat] Error:", err instanceof Error ? err.name : "unknown");
    return NextResponse.json({ error: "Assistant unavailable." }, { status: 502 });
  }
}
