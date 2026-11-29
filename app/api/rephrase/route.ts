import { NextResponse, type NextRequest } from "next/server";
import { geminiConfigured, generateWithGemini } from "@/lib/gemini";
import { REPHRASE_INSTRUCTIONS, safeRephrase, validLines } from "@/lib/rephrase";

const TIME_LIMIT_MS = 8000; // The computed lines are already on screen, so this must be quick

// Rewords lines EDITH has already worked out. Any line whose numbers change comes back as it was.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const lines = body?.lines;
  if (!validLines(lines)) return NextResponse.json({ error: "Invalid lines" }, { status: 400 });
  if (!geminiConfigured()) return NextResponse.json({ lines });

  try {
    const response = await generateWithGemini(
      {
        systemInstruction: { parts: [{ text: REPHRASE_INSTRUCTIONS }] },
        contents: [{ parts: [{ text: JSON.stringify({ lines }) }] }],
        generationConfig: { responseMimeType: "application/json" },
      },
      TIME_LIMIT_MS,
    );
    if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
    const data = await response.json();
    const reply = JSON.parse(data.candidates[0].content.parts[0].text) as { lines?: unknown };
    return NextResponse.json({ lines: safeRephrase(lines, reply.lines) });
  } catch (error) {
    console.error("Gemini rephrase failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ lines });
  }
}
