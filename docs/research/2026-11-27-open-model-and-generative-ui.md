# Open models and generative UI for the portfolio

Reviewed 27 November 2026. The goal is a real bilingual conversation grounded in the public profile and an interactive view that can respond to follow-up questions.

## Free inference options

- A Hugging Face Docker Space can serve a quantized open-weight model on its free CPU Basic tier with 2 vCPUs and 16 GB of RAM. The Space sleeps after 48 hours of inactivity and restarts on a visit. Measure startup, warm latency, and queueing on the actual Space before connecting it to production. [Spaces hardware](https://huggingface.co/docs/hub/spaces-overview) · [Sleep behavior](https://huggingface.co/docs/hub/spaces-gpus) · [Docker Spaces](https://huggingface.co/docs/hub/spaces-sdks-docker)
- Cloudflare Workers AI provides managed inference with a free daily allocation of 10,000 Neurons. Model eligibility and usage vary. [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- WebLLM runs inference in visitors' browsers through WebGPU. It trades server compute for a model download and browser hardware requirements. Benchmark startup and memory on phones before considering it for the default chat. [WebLLM](https://github.com/mlc-ai/web-llm)

Qwen3.5 2B is a small Apache-licensed candidate with a GGUF quantization for `llama.cpp`. A Docker Space can expose its streaming API behind a credential held exclusively by the portfolio server. The Space still needs request limits and a saved-profile fallback for startup or overload. [Qwen model card](https://huggingface.co/Qwen/Qwen3.5-2B) · [GGUF weights](https://huggingface.co/unsloth/Qwen3.5-2B-GGUF) · [llama.cpp server](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md)

## Local inference check

The 1.28 GB Q4_K_M model ran with `llama.cpp` b12816 using two CPU threads, a 2,048-token context, one concurrent request, and reasoning disabled. In the initial four warm samples, the first visible token took 1.73 to 2.12 seconds and the full responses took 3.84 to 4.70 seconds. These are measurements from the Codex workspace. Hugging Face cold starts, throughput and availability still need on-host measurement.

The model answered an English question about Kubernetes and correctly reported missing PySpark usage evidence in a Spanish follow-up. It selected the expected NTT DATA and Loyola records in a schema-constrained JSON response. The first reply to `hol` skipped the greeting and started listing facts. Short greetings and relevance need explicit evaluation before using this model as the public default.

A second prompt explicitly asked the model to greet back and to use profile facts only when relevant. It replied naturally to `hol`, answered the Kubernetes question directly, and kept the missing PySpark evidence explicit. It also changed the comparison to a timeline containing only Loyola after “Ahora solo enséñame su trabajo de IA.” That run took 1.98 to 3.24 seconds to first visible output across five samples. The two dashboard results were validated against the expected record IDs. These examples establish feasibility and leave language quality, grounding and concurrency open for a broader evaluation.

## Interactive evidence

Vercel AI SDK demonstrates streaming text and tool results to React components. A2UI separates declarative component structure from the data that feeds it. AG-UI illustrates a shared canvas whose state is available to both the visitor and the agent. The portfolio already has timeline and comparison components, so these patterns can be tried with its current UI and typed response contract. [AI SDK tool use](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage) · [A2UI data binding](https://a2ui.org/concepts/data-binding/) · [AG-UI shared state](https://docs.copilotkit.ai/ag2/shared-state)

One interaction to evaluate is “Compare his work at NTT DATA and his research at Loyola,” followed by “Only show me the AI work.” The initial response can create a comparison and timeline. The next response can filter the same view, using the same source records. The model can select a view and record IDs, and the server can validate those IDs and resolve them to the public profile. Charts require genuine numerical evidence.

## Glass motion backlog

Try a rendered loop and a procedural prototype that deforms the glass surface. Compare startup size, frame rate on mobile and the visual continuity when the chat changes state. Preserve the pause control and reduced-motion behavior, and pause work offscreen or in a background tab. [React Three Fiber performance notes](https://r3f.docs.pmnd.rs/advanced/scaling-performance) · [Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)

## Provisioned Space

The owner's Space reports Gradio 6.32.0, Python 3.12 and requested ZeroGPU. The app loads the text-only Qwen3.5-2B weights using Transformers and PyTorch, puts the model on CUDA at startup, and requests GPU time only for generation. The public Gradio queue has a daily GPU allowance and can reject or delay requests. The website uses the saved profile when this happens. Production latency and available quota still need verification on the Space. [ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu) · [Transformers Qwen3.5](https://huggingface.co/docs/transformers/model_doc/qwen3_5) · [Gradio queue API](https://www.gradio.app/guides/querying-gradio-apps-with-curl)

## Availability investigation

The public Gradio endpoint returned an explicit ZeroGPU quota exceeded error during an anonymous call. Hugging Face documents a two-minute daily allowance for unauthenticated users and five minutes for free accounts. An optional server-only Hugging Face token allows the portfolio to make authenticated calls, subject to that account's quota. The website recognizes quota errors separately from other failures. A small model can still attach facts to the wrong role, so model output needs further grounding evaluation before it can be treated as verified profile evidence. [ZeroGPU usage tiers](https://huggingface.co/docs/hub/spaces-zerogpu)

## Conversational generation

Transformers documents sampling as a way to produce varied text. The hosted model had greedy generation and dropped history on greetings, so the proposed Space change uses sampling and keeps history. The website sends every question to the model and presents an error with a retry if inference fails. It checks the last six answers for exact duplicates and retries once. The small model can still produce inaccurate profile claims and semantically repetitive text. [Transformers generation strategies](https://huggingface.co/docs/transformers/main/en/generation_strategies)
