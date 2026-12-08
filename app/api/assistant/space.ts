import { readCanvas, type CareerCanvas } from "../../career";
import type { Language } from "../../i18n";

export class ModelQuotaError extends Error {}

export class ModelBusyError extends Error {}

function upstreamFailure(data: unknown): Error {
  const messages = typeof data === "string" ? [data] :
    data && typeof data === "object" ? ["title", "error", "message", "detail"]
      .map(key => (data as Record<string, unknown>)[key]).filter((item): item is string => typeof item === "string") : [];
  if (messages.some(text => /quota (?:has been )?(?:exceeded|exhausted)|exceeded (?:your |the )?(?:free |daily |GPU )*quota/i.test(text))) return new ModelQuotaError();
  if (messages.some(text => /no GPU was available|queue is full|GPU queue is busy/i.test(text))) return new ModelBusyError();
  return new Error("Space unavailable");
}

export type DialogueTurn = { question: string; answer: string; canvas?: CareerCanvas };

export function readDialogue(value: unknown): DialogueTurn[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-6).filter((turn): turn is DialogueTurn =>
    typeof turn?.question === "string" && turn.question.length > 0 && turn.question.length <= 240 &&
    typeof turn.answer === "string" && turn.answer.length > 0 && turn.answer.length <= 1800,
  ).map(({ question, answer }) => ({ question, answer }));
}

export async function askSpace(question: string, language: Language, history: DialogueTurn[], signal: AbortSignal, visibleCanvas?: unknown, onAccepted?: () => void) {
  const origin = process.env.PORTFOLIO_SPACE_URL || "https://tomastravis-portfolio-assistant.hf.space";
  const endpoint = new URL("/gradio_api/call/respond", origin);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.HF_TOKEN) headers.Authorization = "Bearer " + process.env.HF_TOKEN;
  const canvas = readCanvas(visibleCanvas);
  const turns = history.map((turn, index) => index === history.length - 1 && canvas ? { ...turn, canvas } : turn);
  const submitted = await fetch(endpoint, {
    method: "POST", headers,
    body: JSON.stringify({ data: [question, language === "es" ? "Español" : "English", turns] }),
    signal, cache: "no-store",
  });
  if (!submitted.ok) throw upstreamFailure(await submitted.json().catch(() => null));
  const { event_id: eventId } = await submitted.json();
  if (typeof eventId !== "string" || !/^[\w-]{1,100}$/.test(eventId)) throw new Error("Invalid job");
  onAccepted?.();
  const result = await fetch(new URL(endpoint.pathname + "/" + eventId, origin), { signal, headers, cache: "no-store" });
  if (!result.ok) throw upstreamFailure(await result.json().catch(() => null));
  // Gradio closes this SSE response after the terminal event. Heartbeats carry no answer.
  const frames = (await result.text()).replace(/\r\n/g, "\n").split("\n\n");
  for (const frame of frames) {
    const lines = frame.split("\n");
    if (lines.includes("event: error")) {
      const data = lines.filter(line => line.startsWith("data:")).map(line => line.slice(5)).join("\n");
      let detail: unknown;
      try { detail = JSON.parse(data); } catch { detail = data; }
      throw upstreamFailure(detail);
    }
    if (!lines.includes("event: complete")) continue;
    const value = JSON.parse(lines.filter(line => line.startsWith("data:")).map(line => line.slice(5)).join("\n"));
    if (!Array.isArray(value) || typeof value[0] !== "string" || !value[0].trim() || value[0].length > 1800) break;
    return { answer: value[0].trim(), viewChoice: value[1] };
  }
  throw new Error("Space returned no answer");
}
