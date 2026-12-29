import { NextResponse } from "next/server";
import { readHistory, readSkillFocus, readSkills, resolveConversation, technologiesIn } from "../../conversation";
import { ui } from "../../i18n";

import { askCloudflare, RetryableWorkersAIError, WorkersAIError } from "./cloudflare";
import { askSpace, readDialogue, ModelBusyError, ModelQuotaError } from "./space";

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
  const reply = resolveConversation(question, history, body.language === "es" || body.language === "en" ? body.language : undefined, body.languageSelected === true);
  const encoder = new TextEncoder();
  const upstream = new AbortController();
  const abort = () => upstream.abort();
  if (request.signal.aborted) abort();
  else request.signal.addEventListener("abort", abort, { once: true });

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (value: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
      const timeout = setTimeout(abort, 48_000);
      try {
        if (reply.view.type === "conversation" && reply.view.kind === "architecture") {
          emit({ type: "done", language: reply.language, answer: reply.answer, intent: reply.intent, mode: "assistant", provider: "local", viewChoice: "none" });
          controller.close();
          return;
        }
        try {
          const dialogue = readDialogue(body.dialogue);
          const cloudflare = Boolean(process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CLOUDFLARE_API_TOKEN);
          const visibleSkill = readSkillFocus(body.visibleSkill);
          const plannedSkills = reply.view.type === "comparison" || reply.view.type === "technology"
            ? reply.view.technologies : undefined;
          const requestedSkills = plannedSkills && visibleSkill && !technologiesIn(question).length
            ? readSkills([visibleSkill.skill]) : plannedSkills;
          const generate = (answerOnly = false) => cloudflare
            ? askCloudflare(question, reply.language, dialogue, upstream.signal, body.canvas, {
              answerOnly, requestedSkills, visibleSkill,
            })
            : askSpace(question, reply.language, dialogue, upstream.signal, body.canvas, () => emit({ type: "queued" }));
          let generated = await generate().catch(error => {
            if (!(error instanceof RetryableWorkersAIError)) throw error;
            console.warn("Retrying portfolio model request", error.message);
            return null;
          });
          const previousAnswers = new Set(dialogue.map(turn => turn.answer.trim().toLocaleLowerCase()));
          if (!generated || previousAnswers.has(generated.answer.trim().toLocaleLowerCase())) {
            upstream.signal.throwIfAborted();
            generated = await generate(generated === null);
            if (previousAnswers.has(generated.answer.trim().toLocaleLowerCase())) throw new Error("Repeated answer");
          }
          emit({ type: "done", language: reply.language, answer: generated.answer, intent: reply.intent, mode: "assistant", provider: cloudflare ? "cloudflare" : "space", viewChoice: generated.viewChoice, skills: "skills" in generated ? generated.skills : undefined, skillRole: "skillRole" in generated ? generated.skillRole : undefined });
        } catch (error) {
          const code = error instanceof ModelQuotaError ? "quota" : error instanceof ModelBusyError ? "busy" : upstream.signal.aborted ? "timeout" : "unavailable";
          console.error("Portfolio model request failed", upstream.signal.aborted ? "timeout_or_cancelled" : error instanceof WorkersAIError ? error.message : code);
          emit({ type: "error", code });
        }
        controller.close();
      } catch { /* A disconnected reader must not keep an upstream request alive. */ }
      finally { clearTimeout(timeout); request.signal.removeEventListener("abort", abort); upstream.abort(); }
    },
    cancel() { upstream.abort(); },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
