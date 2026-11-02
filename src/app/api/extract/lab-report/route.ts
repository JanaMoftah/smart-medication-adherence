import { NextRequest, NextResponse } from "next/server";
import { parseLabTextFallback } from "@/lib/ai/fallback-extractor";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { reportId, rawText } = body;

    if (!rawText) {
      return NextResponse.json(
        { error: "rawText document string is required" },
        { status: 400 }
      );
    }

    const aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET || "";

    // Attempt calling Python AI Microservice if configured
    try {
      const response = await fetch(`${aiServiceUrl}/extract/lab-report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Internal-Secret": internalSecret,
        },
        body: JSON.stringify({ reportId: reportId || "rep_api", rawText }),
        signal: AbortSignal.timeout(4000), // 4 second timeout before fallback
      });

      if (response.ok) {
        const data = await response.json();
        return NextResponse.json({ ...data, engine: "PYTHON_SERVICE" });
      }
    } catch {
      // Microservice offline or unreachable: transparently fall back to native engine
    }

    // Execute native server-side fallback parser
    const fallbackResult = parseLabTextFallback(rawText, reportId || "rep_fallback");
    return NextResponse.json(fallbackResult);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal extraction error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
