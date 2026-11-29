import { NextResponse, type NextRequest } from "next/server";
import { BILL_PROMPT, jsonOf, parseBillReply } from "@/lib/bill-read";
import { geminiConfigured, generateWithGemini } from "@/lib/gemini";

const TIME_LIMIT_MS = 30000; // The caller's fallback is better than a long wait
const MAX_BASE64 = 4_000_000; // About 3 MB of file, under Vercel's request limit

// Reads the units, billing period and charges from a bill photo or PDF. The file isn't stored. The
// caller asks the user to type the units on any error.
export async function POST(request: NextRequest) {
  if (!geminiConfigured()) return NextResponse.json({ error: "AI not configured" }, { status: 503 });

  const body = await request.json().catch(() => null);
  const image = typeof body?.image === "string" ? body.image : "";
  const mime = typeof body?.mime === "string" && (body.mime.startsWith("image/") || body.mime === "application/pdf") ? body.mime : null;
  if (!image || !mime || image.length > MAX_BASE64) {
    return NextResponse.json({ error: "Invalid image" }, { status: 400 });
  }

  try {
    const response = await generateWithGemini(
      {
        contents: [{ parts: [{ text: BILL_PROMPT }, { inlineData: { mimeType: mime, data: image } }] }],
        generationConfig: { responseMimeType: "application/json" },
      },
      TIME_LIMIT_MS,
    );
    if (!response.ok) throw new Error(`Gemini returned ${response.status}`);

    const data = await response.json();
    const read = parseBillReply(jsonOf(data.candidates?.[0]?.content?.parts?.[0]?.text ?? ""));
    if (!read) return NextResponse.json({ error: "Couldn't read the bill" }, { status: 422 });
    return NextResponse.json(read);
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Couldn't read the bill" }, { status: 422 });
    console.error("Gemini bill failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "AI unavailable" }, { status: 503 });
  }
}
