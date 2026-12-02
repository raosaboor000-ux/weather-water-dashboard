import { NextResponse } from "next/server";
import { localHydroSenseAnswer } from "@/lib/ai/assistant-context";
import {
  handleHydroSenseChat,
  type ChatRequestBody,
} from "@/lib/ai/groq-chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: ChatRequestBody = {};
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { status, body: payload } = await handleHydroSenseChat(body, process.env);
  if (status === 200 && (payload.answer || payload.text || payload.ready)) {
    return NextResponse.json(payload, { status });
  }

  // Groq unavailable / misconfigured — still answer from dashboard context.
  const prompt = String(body.prompt ?? "").trim();
  if (prompt) {
    const answer = localHydroSenseAnswer(prompt, {
      llmBlock:
        typeof body.context?.llmBlock === "string"
          ? body.context.llmBlock
          : "",
      stationName:
        typeof body.context?.stationName === "string"
          ? body.context.stationName
          : undefined,
      weatherOnline:
        typeof body.context?.weatherOnline === "boolean"
          ? body.context.weatherOnline
          : undefined,
      damCount:
        typeof body.context?.damCount === "number"
          ? body.context.damCount
          : undefined,
      latestDamDate:
        typeof body.context?.latestDamDate === "string"
          ? body.context.latestDamDate
          : undefined,
    });
    return NextResponse.json(
      {
        answer,
        text: answer,
        sources: [
          "HydroSense AI",
          "Station weather",
          "Weather history",
          "Dam levels",
        ],
        fallback: true,
      },
      { status: 200 }
    );
  }

  return NextResponse.json(payload, { status });
}
