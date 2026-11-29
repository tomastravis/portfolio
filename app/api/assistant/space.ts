import type { Language } from "../../i18n";

export class SpaceQuotaError extends Error {}

export type DialogueTurn = { question: string; answer: string };

export function readDialogue(value: unknown): DialogueTurn[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-6).filter((turn): turn is DialogueTurn =>
    typeof turn?.question === "string" && turn.question.length > 0 && turn.question.length <= 240 &&
    typeof turn.answer === "string" && turn.answer.length > 0 && turn.answer.length <= 1800,
  ).map(({ question, answer }) => ({ question, answer }));
}

export async function askSpace(question: string, language: Language, history: DialogueTurn[], signal: AbortSignal) {
  const origin = process.env.PORTFOLIO_SPACE_URL || "https://tomastravis-portfolio-assistant.hf.space";
  const endpoint = new URL("/gradio_api/call/respond", origin);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.HF_TOKEN) headers.Authorization = "Bearer " + process.env.HF_TOKEN;
  const submitted = await fetch(endpoint, {
    method: "POST", headers,
    body: JSON.stringify({ data: [question, language === "es" ? "Español" : "English", history] }),
    signal, cache: "no-store",
  });
  if (!submitted.ok) throw new Error("Space unavailable");
  const { event_id: eventId } = await submitted.json();
  if (typeof eventId !== "string" || !/^[\w-]{1,100}$/.test(eventId)) throw new Error("Invalid job");
  const result = await fetch(new URL(endpoint.pathname + "/" + eventId, origin), { signal, headers, cache: "no-store" });
  if (!result.ok) throw new Error("Space queue unavailable");
  // Gradio closes this SSE response after the terminal event. Heartbeats carry no answer.
  const frames = (await result.text()).replace(/\r\n/g, "\n").split("\n\n");
  for (const frame of frames) {
    const lines = frame.split("\n");
    if (lines.includes("event: error")) {
      const data = lines.filter(line => line.startsWith("data:")).map(line => line.slice(5)).join("\n");
      try {
        const error = JSON.parse(data);
        if (typeof error?.title === "string" && /quota exceeded/i.test(error.title)) throw new SpaceQuotaError("Space quota exceeded");
      } catch (error) {
        if (error instanceof SpaceQuotaError) throw error;
      }
      throw new Error("Space generation failed");
    }
    if (!lines.includes("event: complete")) continue;
    const value = JSON.parse(lines.filter(line => line.startsWith("data:")).map(line => line.slice(5)).join("\n"));
    if (!Array.isArray(value) || typeof value[0] !== "string" || !value[0].trim() || value[0].length > 1800) break;
    return { answer: value[0].trim(), viewChoice: value[1] };
  }
  throw new Error("Space returned no answer");
}
