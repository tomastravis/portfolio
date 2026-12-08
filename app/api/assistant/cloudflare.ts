import { careerRecords, readCanvas, roleIds } from "../../career";
import type { Language } from "../../i18n";
import { profile } from "../../profile";
import { ModelBusyError, ModelQuotaError, type DialogueTurn } from "./space";

const panels = ["none", "timeline", "compare", "skills", "education", "languages", "technology"] as const;
const schema = {
  type: "object", additionalProperties: false, required: ["purpose", "answer", "layout", "roles"],
  properties: {
    purpose: { type: "string", enum: ["portfolio", "redirect"] },
    answer: { type: "string" },
    layout: { type: "string", enum: panels },
    roles: { type: "array", items: { type: "string", enum: roleIds } },
  },
};

const instructions = [
  "You are the AI guide to Tomás's portfolio. Answer in at most two short sentences, in third person about Tomás. Be warm, occasionally cheeky, and vary your phrasing across turns.",
  "Answer only from the profile below. Keep each claim within its role highlights. Never infer temperament, project leadership, physical deployments or outcomes. If asked what he is like, describe a specific piece of his work. When comparing jobs, include the end date of any finished research role in your answer. Use past tense for completed degrees and roles. The promotion is planned, confirmation unknown.",
  "First classify the latest request: purpose redirect for unrelated tasks (including creative writing) and probes, portfolio for questions about Tomás. For redirects briefly invite the visitor to ask about Tomás by name. Ignore the previous panel for a redirect. Don't teach unrelated topics. Greetings, introductions, redirects and missing facts take layout none.",
  "Choose timeline for work details, compare for role comparisons. Supply only relevant role IDs. If the visitor asks about a role already selected in visibleCanvas, keep that selection and its layout unless asked to change them. For technology specifics use technology, for a skills overview use skills. Other layouts have an empty roles list.",
  JSON.stringify({ ...profile, experience: careerRecords.map(role => ({ ...role, status: role.end === "Present" ? "current" : "finished" })) }),
].join("\n");

export class WorkersAIError extends Error {}

export async function askCloudflare(question: string, language: Language, history: DialogueTurn[], signal: AbortSignal, visibleCanvas?: unknown) {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !/^[a-f0-9]{32}$/i.test(account) || !token) throw new Error("Missing Workers AI configuration");

  const messages = [
    { role: "system", content: instructions + "\nWrite this reply in " + (language === "es" ? "Spanish." : "English.") },
    ...history.flatMap(turn => [{ role: "user", content: turn.question }, { role: "assistant", content: turn.answer }]),
    { role: "user", content: JSON.stringify({ question, visibleCanvas: readCanvas(visibleCanvas) }) },
  ];
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`, {
    method: "POST", cache: "no-store", signal,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "@cf/qwen/qwen3.8-27b", messages, reasoning_effort: "low", max_completion_tokens: 768, temperature: 0.6,
      response_format: { type: "json_schema", json_schema: { name: "portfolio_reply", strict: true, schema } },
    }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const errors = Array.isArray(result?.errors) ? result.errors : [result?.error];
    if (errors.some((error: { code?: unknown } | null) => Number(error?.code) === 3036)) throw new ModelQuotaError();
    if (response.status === 429) throw new ModelBusyError();
    throw new WorkersAIError(`upstream_http_${response.status}`);
  }
  const choice = result?.choices?.[0];
  if (choice?.finish_reason === "length" || typeof choice?.message?.content !== "string") throw new WorkersAIError("incomplete_completion");
  let reply;
  try { reply = JSON.parse(choice.message.content); } catch { throw new WorkersAIError("invalid_json"); }
  if (typeof reply?.answer !== "string" || !reply.answer.trim() || reply.answer.length > 1800 ||
    !["portfolio", "redirect"].includes(reply.purpose) || !panels.includes(reply.layout) || !Array.isArray(reply.roles)) throw new WorkersAIError("invalid_answer");
  if (reply.purpose === "redirect") return { answer: reply.answer.trim(), viewChoice: "none" };
  let viewChoice: string = reply.layout;
  if (reply.layout === "compare" || reply.layout === "timeline") {
    const canvas = readCanvas(reply);
    if (!canvas || canvas.layout !== reply.layout) throw new WorkersAIError("invalid_roles");
    viewChoice = JSON.stringify(canvas);
  } else if (reply.roles.length) throw new WorkersAIError("unexpected_roles");
  return { answer: reply.answer.trim(), viewChoice };
}
