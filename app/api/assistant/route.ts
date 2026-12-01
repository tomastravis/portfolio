import { NextResponse } from "next/server";
import { readHistory, resolveConversation } from "@/app/conversation";
import { ui } from "@/app/i18n";

import { askSpace, readDialogue, SpaceQuotaError } from "./space";

export const maxDuration = 60;

const requests = new Map<string, { count: number; start: number }>();

export async function POST(request: Request) {
  const now = Date.now();
  for (const [key, entry] of requests) if (now - entry.start > 60_000) requests.delete(key);
  const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const entry = requests.get(key) ?? { count: 0, start: now };
  const requestLanguage = request.headers.get("accept-language")?.startsWith("es") ? "es" : "en";
  if (entry.count >= 20) return NextResponse.json({ error: ui[requestLanguage].rateLimit }, { status: 429 });
  entry.count++; requests.set(key, entry);
  const body = await request.json().catch(() => null);
  if (!body || typeof body.question !== "string" || !body.question.trim() || body.question.length > 240) {
    return NextResponse.json({ error: ui[body?.language === "es" ? "es" : requestLanguage].inputError }, { status: 400 });
  }
  const question = body.question.trim();
  const history = readHistory(body.history);
  const reply = resolveConversation(question, history, body.language === "es" || body.language === "en" ? body.language : undefined);
  const encoder = new TextEncoder();
  const upstream = new AbortController();
  const abort = () => upstream.abort();
  request.signal.addEventListener("abort", abort, { once: true });

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (value: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
      const timeout = setTimeout(abort, 48_000);
      try {
        try {
          const dialogue = readDialogue(body.dialogue);
          let generated = await askSpace(question, reply.language, dialogue, upstream.signal);
          const previousAnswers = new Set(dialogue.map(turn => turn.answer.trim().toLocaleLowerCase()));
          if (previousAnswers.has(generated.answer.trim().toLocaleLowerCase())) {
            generated = await askSpace(question, reply.language, dialogue, upstream.signal);
            if (previousAnswers.has(generated.answer.trim().toLocaleLowerCase())) throw new Error("Repeated answer");
          }
          emit({ type: "done", language: reply.language, answer: generated.answer, intent: reply.intent, mode: "assistant", viewChoice: generated.viewChoice });
        } catch (error) {
          const quota = error instanceof SpaceQuotaError;
          console.error("Portfolio model request failed", quota ? "quota" : upstream.signal.aborted ? "timeout_or_cancelled" : "upstream_error");
          emit({ type: "error", code: quota ? "quota" : "unavailable" });
        }
        controller.close();
      } catch { /* A disconnected reader must not keep an upstream request alive. */ }
      finally { clearTimeout(timeout); request.signal.removeEventListener("abort", abort); upstream.abort(); }
    },
    cancel() { upstream.abort(); },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
