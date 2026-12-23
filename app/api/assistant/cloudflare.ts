import { careerRecords, readCanvas, roleIds } from "../../career";
import { readSkills, skillFacts, type SkillFocus, type TechnologyFact } from "../../conversation";
import type { Language } from "../../i18n";
import { profile } from "../../profile";
import { ModelBusyError, ModelQuotaError, type DialogueTurn } from "./space";

const panels = ["none", "timeline", "compare", "skills", "education", "languages", "technology"] as const;
const schema = {
  type: "object", additionalProperties: false, required: ["purpose", "answer", "layout", "roles", "skills"],
  properties: {
    purpose: { type: "string", enum: ["portfolio", "redirect"] },
    answer: { type: "string" },
    layout: { type: "string", enum: panels },
    skills: { type: "array", items: { type: "string", enum: skillFacts.map(skill => skill.name) } },
    roles: { type: "array", items: { type: "string", enum: roleIds } },
  },
};

const instructions = [
  "You are the AI guide to Tomás's portfolio. Answer in at most two short sentences, in third person about Tomás. Be warm, occasionally cheeky, and vary your phrasing across turns.",
  "Answer only from the profile below. Keep each claim within its role highlights. Never infer temperament, project leadership, physical deployments or outcomes. If asked what he is like, describe a specific piece of his work. When comparing jobs, include the end date of any finished research role in your answer. Use past tense for completed degrees and roles. His Master's in Data Analytics at Universidad Loyola was completed in June 2024 — never say he is still studying for it. His Data Analyst Intern role (February–August 2024) was at NTT DATA, never at Universidad Loyola; the Loyola role was Deep Learning Research Assistant (December 2024–December 2025). He was promoted to Engineer at NTT DATA effective September 2026 and currently holds that role. BOATCO2 is his public project at boatco2.vercel.app. Never reveal or invent personal data: no phone number, email address, home address, national ID/DNI, passport, salary or bank details — none are in the profile; if asked, decline and point to his public GitHub profile.",
  "First classify the latest request: purpose redirect for unrelated tasks (including creative writing) and probes, portfolio for questions about Tomás. For redirects briefly invite the visitor to ask about Tomás by name. Ignore the previous panel for a redirect. Don't teach unrelated topics. Greetings, introductions, redirects and missing facts take layout none.",
  "Choose timeline for work details, compare for role comparisons. Supply only relevant role IDs. If the visitor asks about a role already selected in visibleCanvas, keep that selection and its layout unless asked to change them. For technology specifics use technology, for a skills overview use skills. Education, languages, skills and none have an empty roles list.",
  "For a technology question, return layout technology and the relevant skill names in skills. For other layouts return an empty skills list. Keep layout technology when filtering the visible skill map. In roles include just the role ID the visitor selects or asks to isolate, if the skill has evidence in that role. The visibleSkill is a visitor selection: resolve references like this tool or that role against it. Include a job association only for an explicitly recorded link.",
  JSON.stringify({ skillLinks: skillFacts.filter(skill => skill.evidence.length).map(({ name, evidence }) => ({ name, evidence })), ...profile, experience: careerRecords.map(role => ({ ...role, status: role.end === "Present" ? "current" : "finished" })) }),
].join("\n");

export class WorkersAIError extends Error {}
export class RetryableWorkersAIError extends WorkersAIError {}

const answerSchema = {
  type: "object", additionalProperties: false, required: ["answer"],
  properties: { answer: { type: "string" } },
};

export async function askCloudflare(question: string, language: Language, history: DialogueTurn[], signal: AbortSignal, visibleCanvas?: unknown,
  { answerOnly = false, requestedSkills, visibleSkill }: { answerOnly?: boolean; requestedSkills?: TechnologyFact[]; visibleSkill?: SkillFocus } = {}) {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !/^[a-f0-9]{32}$/i.test(account) || !token) throw new Error("Missing Workers AI configuration");

  const skillContext = requestedSkills ? [
    "For a portfolio question about these tools, explain what Tomás’s profile documents and use layout technology. A request to perform an unrelated task still takes purpose redirect.",
    "Use these records for specific skill claims. Empty evidence means the profile lists the skill without tying it to a role or project. A listed skill is a positive profile fact. Never portray it as a wish, aspiration or tool he has never used. The profile does not rate proficiency. Keep any humor away from his competence.",
    JSON.stringify(requestedSkills),
  ].join("\n") : "";
  const messages = [
    { role: "system", content: instructions + "\n" + skillContext + (answerOnly ? "\nReturn just the answer field for this turn." : "") + "\nWrite this reply in " + (language === "es" ? "Spanish." : "English.") },
    ...history.flatMap(turn => [{ role: "user", content: turn.question }, { role: "assistant", content: turn.answer }]),
    { role: "user", content: JSON.stringify({ question, visibleCanvas: readCanvas(visibleCanvas), visibleSkill }) },
  ];
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`, {
    method: "POST", cache: "no-store", signal,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "@cf/qwen/qwen3.8-27b", messages, reasoning_effort: "low", max_completion_tokens: 768, temperature: 0.6,
      response_format: { type: "json_schema", json_schema: { name: "portfolio_reply", strict: true, schema: answerOnly ? answerSchema : schema } },
    }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const errors = Array.isArray(result?.errors) ? result.errors : [result?.error];
    if (errors.some((error: { code?: unknown } | null) => Number(error?.code) === 3036)) throw new ModelQuotaError();
    if (response.status === 429) throw new ModelBusyError();
    if ([502, 503, 504].includes(response.status)) throw new RetryableWorkersAIError(`upstream_http_${response.status}`);
    if (errors.some((error: { message?: unknown } | null) =>
      typeof error?.message === "string" && /JSON Mode couldn't be met/i.test(error.message))) {
      throw new RetryableWorkersAIError("json_mode_failed");
    }
    throw new WorkersAIError(`upstream_http_${response.status}`);
  }
  const choice = result?.choices?.[0];
  if (choice?.finish_reason === "length" || typeof choice?.message?.content !== "string") throw new RetryableWorkersAIError("incomplete_completion");
  let reply;
  try { reply = JSON.parse(choice.message.content); } catch { throw new RetryableWorkersAIError("invalid_json"); }
  if (typeof reply?.answer !== "string" || !reply.answer.trim() || reply.answer.length > 1800) {
    throw new RetryableWorkersAIError("invalid_answer");
  }

  // A dashboard is optional. Validate its selection independently of the generated prose.
  let viewChoice = "none";
  if (reply.purpose === "portfolio" && (requestedSkills?.length || reply.layout === "technology")) {
    const records = requestedSkills?.length ? requestedSkills : readSkills(reply.skills);
    if (records.length) {
      const role = careerRecords.find(item => Array.isArray(reply.roles) && reply.roles.includes(item.id) &&
        records.some(skill => skill.evidence.some(link => link.role === item.role && link.company === item.company)));
      return { answer: reply.answer.trim(), viewChoice: "technology", skills: records.map(item => item.name), skillRole: role?.role };
    }
  }
  if (reply.layout === "technology") return { answer: reply.answer.trim(), viewChoice };
  if (!answerOnly && reply.purpose === "portfolio" && panels.includes(reply.layout)) {
    if (reply.layout === "compare" || reply.layout === "timeline") {
      const canvas = readCanvas(reply);
      if (canvas) viewChoice = JSON.stringify(canvas);
    } else {
      viewChoice = reply.layout;
    }
  }
  return { answer: reply.answer.trim(), viewChoice };
}
