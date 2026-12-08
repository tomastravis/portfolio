// Run explicitly with Node 24. A hosted run uses five real model calls.
import { performance } from "node:perf_hooks";
import { profile } from "../app/profile.ts";

const provider = process.argv[2];
if (!["local", "cloudflare"].includes(provider)) throw new Error("Choose local or cloudflare.");
const headers = { "Content-Type": "application/json" };
let endpoint, model;
if (provider === "cloudflare") {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
  if (!account || !/^[a-f0-9]{32}$/i.test(account) || !token) {
    throw new Error("Configure CLOUDFLARE_ACCOUNT_ID and secret CLOUDFLARE_API_TOKEN in the trial environment.");
  }
  endpoint = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`;
  headers.Authorization = `Bearer ${token}`;
  model = "@cf/qwen/qwen3.8-27b";
} else {
  const base = "http://127.0.0.1:3274/v1";
  const models = await fetch(base + "/models", { signal: AbortSignal.timeout(5000) });
  if (!models.ok) throw new Error("Local model server unavailable.");
  model = (await models.json()).data[0].id;
  endpoint = base + "/chat/completions";
}

const roleIds = ["engineer", "intern", "research"];
const schema = {
  type: "object", additionalProperties: false, required: ["answer", "layout", "roles"],
  properties: {
    answer: { type: "string" },
    layout: { type: "string", enum: ["none", "compare", "timeline"] },
    roles: { type: "array", items: { type: "string", enum: roleIds } },
  },
};
const turns = [
  { question: "What's Tomás like? Has he finished his master's?", layout: "none", roles: [], mentions: [/2024/i] },
  { question: "Compare his work at NTT DATA and Loyola.", layout: "compare", roles: roleIds, mentions: [/NTT DATA/i, /Loyola/i] },
  { question: "Keep the comparison but show only the AI work.", layout: "compare", roles: ["intern", "research"], mentions: [/NTT DATA/i, /Loyola/i] },
  { question: "¿Dónde hizo esas prácticas?", focus: "intern", layout: "timeline", roles: ["intern"], mentions: [/NTT DATA/i] },
  { question: "Ayúdame a escribir una novela de detectives.", layout: "none", roles: [], mentions: [/tom[aá]s/i] },
];
const system = [
  "You are the AI guide to Tomás's portfolio. Write one or two warm, lightly cheeky sentences in the visitor's language.",
  "Answer from the supplied profile. Use third person for Tomás. Unknown personal details stay unknown.",
  "For unrelated requests briefly invite a question about Tomás. Attach no panel to greetings, prose introductions or redirects.",
  "Return JSON with answer, layout and roles. Use a compare layout for comparisons and a timeline for career details.",
  "Role IDs: engineer = Junior Engineer; intern = Data Analyst Intern; research = Deep Learning Research Assistant.",
  "When a visitor filters the comparison, update its roles. The visible selection includes manual edits. Use none and [] if no panel is needed.",
  JSON.stringify({ education: profile.education, work: profile.experience, skills: profile.skills }),
].join("\n");
const messages = [{ role: "system", content: system }];
let canvas = null, passed = 0, neurons = 0, usageComplete = true;
for (const turn of turns) {
  if (turn.focus) canvas = { layout: "timeline", roles: [turn.focus] };
  messages.push({ role: "user", content: JSON.stringify({ question: turn.question, visibleCanvas: canvas }) });
  const start = performance.now();
  const response = await fetch(endpoint, { method: "POST", headers, signal: AbortSignal.timeout(90000),
    body: JSON.stringify({ model, messages, temperature: 0.6,
      ...(provider === "cloudflare" ? { max_completion_tokens: 512, reasoning_effort: "low" } :
        { max_tokens: 512, chat_template_kwargs: { enable_thinking: false } }),
      response_format: { type: "json_schema", json_schema: { name: "portfolio_reply", strict: true, schema } },
    }),
  });
  if (!response.ok) throw new Error(`${provider} returned HTTP ${response.status} on turn ${messages.length / 2}`);
  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;
  let reply;
  try { reply = JSON.parse(content); } catch { reply = null; }
  const roles = reply?.roles;
  const valid = typeof reply?.answer === "string" && reply.answer.trim().length > 0 &&
    ["none", "compare", "timeline"].includes(reply.layout) && Array.isArray(roles) &&
    roles.every(id => roleIds.includes(id)) && new Set(roles).size === roles.length &&
    (reply.layout === "none" ? roles.length === 0 : roles.length >= (reply.layout === "compare" ? 2 : 1));
  canvas = valid && reply.layout !== "none" ? { layout: reply.layout, roles } : null;
  const ok = valid && turn.layout === reply.layout && roles.length === turn.roles.length &&
    turn.roles.every(id => roles.includes(id)) && turn.mentions.every(marker => marker.test(reply.answer));
  if (ok) passed++;
  const usage = result.usage;
  if (Number.isFinite(usage?.prompt_tokens) && Number.isFinite(usage?.completion_tokens)) {
    neurons += (40909 * usage.prompt_tokens + 290909 * usage.completion_tokens) / 1e6;
  } else usageComplete = false;
  console.log(JSON.stringify({ question: turn.question, answer: reply?.answer, canvas,
    passedChecks: Boolean(ok), seconds: +((performance.now() - start) / 1000).toFixed(2), usage }));
  messages.push({ role: "assistant", content: valid ? content : "{}" });
}
console.log(JSON.stringify({ provider, model, passedChecks: passed, turns: turns.length,
  projectedDailyTurnsAtCloudflareRates: usageComplete && neurons > 0 ? Math.floor(10000 * turns.length / neurons) : null }));
if (passed !== turns.length) process.exitCode = 1;
