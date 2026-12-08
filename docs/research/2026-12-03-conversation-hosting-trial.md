# Conversation and dashboard hosting trial

The priority is the strongest bilingual portfolio conversation and meaningful dashboard updates over sustained free usage. Vercel can continue serving the website with either inference host.

## Trial design

Run `node tests/hosting-trial.mjs local` on Node 24 with the local llama.cpp model server on port 3274. Run `node tests/hosting-trial.mjs cloudflare` with the account ID and a server-side Workers AI token. Each run makes five sequential calls, with the verified education, work and skills records from the portfolio. Each generation must return both a conversational answer and a small JSON description of the dashboard. The test carries forward the actual generated state and simulates a visitor selecting the internship before a Spanish follow-up. UI controls can apply a manual selection without an inference call.

Review the generated prose even when the automatic layout and name checks pass. Check language, role-to-employer attribution, invented claims, tone, whether the assistant redirects to Tomás, final response time and billed tokens. This is a raw one-call model comparison. Production has additional grounding and validation code.

## Baseline on 3 December

A quantized Qwen3.5-2B running locally took 4.93–12.12 seconds per complete turn. It passed the narrow automated checks on two of five turns. It correctly dated the master's but opened an unnecessary comparison. It retained the junior engineer role when asked to show only AI work and kept a career panel on the unrelated book request. Both Spanish questions got English answers. One comparison attributed leadership of the Loyola research to Tomás without source support.

The five calls reported 4,136 input and 433 output tokens in total. At the published Cloudflare Qwen3.8-27B rates, the same billed token counts would imply about 169 turns per daily free allocation. This is an illustration of the accounting only. The larger model's tokenizer, reasoning tokens, response lengths and longer visitor histories can change the result. The hosted measurements from 8 December follow below.

## Hosting decision

Test managed Qwen3.8-27B first and measure its outputs against the same prompts. A larger self-hosted model remains an option if suitable always-on hardware becomes available. Ollama or llama.cpp supplies the runtime. Inference speed, available memory, electricity and uptime depend on the machine. A free-tier CPU running the existing small model addresses GPU-minute limits while retaining the quality limitations observed here.

For the Cloudflare trial, use the Workers AI dashboard's **Use REST API** flow to obtain the account ID and scoped token. Configure `CLOUDFLARE_ACCOUNT_ID` and secret `CLOUDFLARE_API_TOKEN` in the trial environment. The script calls Cloudflare directly with a low reasoning effort and reports usage. Measure multiple sessions before choosing a production provider or estimating concurrent capacity. [Model capabilities](https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/) · [Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Account and API setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/)

## Hosted results on 8 December

The account successfully ran the five-turn trial against Cloudflare Qwen3.8-27B. In the managed Cloud environment Node 24 needed its configured network proxy. The working command was `node --use-env-proxy tests/hosting-trial.mjs cloudflare`.

| Visitor turn | Time to complete | Workers AI neurons | Observed behavior |
| --- | ---: | ---: | --- |
| Introduction and master's | 5.39 s | 88.88 | Correct June 2024 completion date, no panel. Inferred a calm temperament without evidence. |
| Compare NTT DATA and Loyola | 22.01 s | 125.46 | Selected all three roles. Described the finished research role in the present tense and exceeded the requested length. |
| Filter to AI work | 7.47 s | 135.87 | Kept just the internship and research in the comparison. Added unsupported detail about open-water operation. |
| Spanish question after selecting internship | 3.72 s | 90.59 | Kept the internship selected and answered in Spanish with the right employer and dates. |
| Off-topic book request | 2.71 s | 78.00 | Redirected to Tomás in Spanish and cleared the panel. |

Cloudflare passed five of five automated checks. The local 2B baseline passed two. Median full-turn latency was 5.39 seconds hosted and 8.68 seconds locally. The slowest hosted turn took 22.01 seconds compared with 12.12 seconds locally. These are single five-turn runs on different dates, without a concurrency or first-token test.

Workers AI reported 4,369 input tokens, 1,169 completion tokens and 518.80 neurons across the conversation. At 10,000 free neurons per day shared across the account, similar traffic projects to roughly 96 replies or 19 complete conversations per day. Longer histories and retries can lower that estimate. Use Cloudflare for the next preview. Before a production switch, test concise replies against the selected role records and check the slow comparison turn across multiple sessions.

## Website integration on 8 December

The Next.js chat route now calls the same Workers AI model with the live profile and a constrained panel selection. Daily allocation error 3036 opens the quota contact action. Temporary capacity gets a retry. The two providers are selected by deployment configuration so a failed generation does not trigger a second provider call. [Workers AI compatible API](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) · [Workers AI errors](https://developers.cloudflare.com/workers-ai/platform/errors/)

A browser session at 390 px compared Loyola and NTT DATA in 6.7 seconds, selected the internship manually, received a Spanish answer naming NTT DATA in 3.4 seconds, then received a Spanish redirect to Tomás in 3.3 seconds. The redirect cleared the canvas. An earlier run left the internship on screen, which prompted a separate redirect classification in the generated response. The final comparison included the December 2025 research end date, but its wording still implied some ongoing research. Keep fact review and latency sampling open. These timings describe one session on the managed computer.
