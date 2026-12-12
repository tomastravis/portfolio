# Portfolio experience checklist

The first conversation canvas is a starting point. The next iteration should feel like a responsive conversation with Tomas's AI representative: useful, attentive and grounded in verified profile information. Keep the layout simple and make the visual response specific to each question.

## Current implementation and open issues

- [x] **Production AI.** English and Spanish questions on the public Vercel site returned Cloudflare-generated answers and profile-backed views. [Hosting trial](docs/research/2026-12-03-conversation-hosting-trial.md)
- [ ] **Capacity and latency.** Measure daily usage and typical and slow reply times under real visitor traffic.
- [x] **Quota-exhaustion contact (local implementation).** When the model quota is exhausted, show a creative, friendly message in English or Spanish inviting the visitor to continue the conversation by emailing Tomas. Include a contact link addressed to the profile email with a prefilled subject and message explaining that the model quota has run out and asking Tomas to add quota or capacity. The visitor reviews and sends the email. Keep quota exhaustion distinct from other connection failures.
- [ ] **Profile accuracy.** The model has incorrectly attributed the NTT DATA internship to Universidad Loyola. Improve grounding and evaluate answers against the verified profile, including missing details and role associations.
- [ ] **Conversation quality and variation.** Evaluate the new sassy personality and repeated questions in both languages on the hosted model. Prevent exact repeats within recent history while keeping a useful retry path if generation fails.
- [x] **Generative UI research.** Compared component selection, declarative UI and custom generated artifacts. Built and tested the first career canvas. [Research and examples](docs/research/2026-12-01-generative-ui-ux.md)
- [x] **Adaptive career dashboard.** The model selects verified roles for a timeline or comparison. Visitors can filter the same view by tapping a role or asking a follow-up.
- [ ] **Next chat visualization — an interactive map of skills and work.** Give the chat the glass sculpture’s visual finish. Start with “Where did Tomás use Kubernetes?” Show Kubernetes and the NTT DATA internship as two labeled points. A brief glint travels along the line between them. Tapping the role reveals the profile entry about validating deployments. On “What about PySpark?”, update the same map to show PySpark as a listed skill with no documented role link.
  - Let the model select skill and role IDs. Draw a connection only when a profile entry supports it. Keep greetings and unrelated replies conversational.
  - Check a five-turn conversation in English and Spanish, including a manual selection followed by a filter. Preserve the selection while it applies. At phone width, all labels and evidence must be readable by touch or keyboard. With reduced motion or the visual paused, show the same relationships immediately.
- [x] **Organic glass motion.** A travelling swell and smaller surface ripples drive an original refractive loop. See the [rendering research and source](docs/research/2026-12-11-water-motion.md). Physical-phone performance remains open below.
- [ ] **Language and voice.** Check language switching and mixed-language follow-ups. Validate microphone capture and spoken replies on physical phones, including Safari.

### Comparing listed skills, 11 December 2026

The assistant redirected its own “Compare Python with PySpark” suggestion. The English and Spanish buttons now ask what Tomás’s profile says about both skills. The chat route supplies the same skill records shown in the comparison. Both tools appear in the programming list, and neither has a named role or proficiency rating in the profile. Keep this interaction in the bilingual regression suite.

### Technology follow-up after a redirect, 8 December 2026

A visitor saw a service error after tapping “What technologies does he use?” following a successful redirect. The same exchange succeeded on replay. The API now preserves usable generated text when optional dashboard fields are inconsistent. An incomplete reply, a JSON generation failure, or a temporary gateway error gets one further attempt within the original timeout. The quota contact action still appears immediately on confirmed daily exhaustion. [Workers AI JSON mode](https://developers.cloudflare.com/workers-ai/features/json-mode/)

### Visitor reports from the public Vercel site, 3 December 2026

- [ ] **Conversational heading and education facts.** “so whats tomas like” produced a biography under “Could you give me a little more to go on?” and said Tomás was currently studying for his master's. Check that the generated introduction stands on its own and that any mention of the Data Analytics master's uses the completion date in the profile, June 2024. The preview already hides the generic clarification heading on this path. Verify both the heading and the facts in production.
- [ ] **Keep off-topic turns about the portfolio.** After “ey que pasa”, a visitor asked in Spanish for help writing a book about pentesting. The assistant offered help with data analysis and security, spoke as a data professional, and displayed the Loyola deep-learning role. Test this conversation in Spanish and English. A passing turn identifies the AI as Tomás’s guide, gives a short, model-written invitation to ask about his work or studies, and shows no unrelated profile label, research panel or timeline. A genuine question about Tomás’s security experience should still receive a grounded answer that acknowledges any missing evidence.
- [ ] **Shorten time to a useful answer.** The visitor reported a long wait for this brief redirect. Capture queue time, generation time and time to the first visible answer on cold and warm requests. Test whether clear off-topic turns can skip evidence-panel selection and use a shorter generation budget. Compare median and slow-case latency before and after the change, while checking the redirect still mentions Tomás.

### Release and evaluation criteria

- **Free hosting trial, 3 December 2026.** Compare Cloudflare Workers AI on its free plan with self-hosting the quantized Qwen3.5-2B model on an Oracle Always Free Ampere A1 VM. Keep the public Vercel URL. Cloudflare's hosted Qwen3.8-27B uses 40,909 neurons per million input tokens and 290,909 per million output tokens. At 1,000 input and 150 billed output tokens, the shared daily allocation of 10,000 neurons covers about 118 single-call replies. Measure actual tokens, latency, profile accuracy in both languages and dashboard selections across a five-turn conversation. For the VM, verify regional availability and measure CPU latency under concurrent visitors. [Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Oracle free compute](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) See the [five-turn model trial and CPU baseline](docs/research/2026-12-03-conversation-hosting-trial.md).

- The public portfolio includes the career map, overlap chart, bilingual quota contact action and rendered water loop. Cloudflare serves production chat. The Hugging Face Space remains an alternate deployment configuration.
- Repeat the NTT/Loyola comparison, AI-only filter, manual internship selection, Spanish employer question and “¿Y qué hacía allí?” on the deployed model. Check employer, dates and duties at each turn, including implied tool-to-task links. Verify a “who are you?” reply identifies the AI guide.
- Capture accepted-job wait time, final response time and outcome on both a warm and a cold Space. Keep quota exhaustion, busy GPU, application rate limit and timeout distinct. A 48-second application deadline can hide a longer upstream wait.
- Check autoplay, pause/resume, scroll out of view, reduced motion, actual dictation and spoken playback on a physical iPhone. Browser-engine emulation covers layout and controls. Battery impact needs hardware.
- Use the skill-and-work map acceptance checks above for the next canvas extension.

The sections below preserve earlier implementation checklists and research notes. Some completed checks describe the previous conversation design.

## Current focus: natural conversation

Work on one improvement at a time, validate it carefully, and finish it before moving to the next queued feature. The greeting/introduction, initial scope/personality and initial English/Spanish passes are complete. Physical-phone voice and motion-performance checks remain open.

- [x] Handle greetings and casual openings such as "hey" and "what's up" with short, natural replies, without missing-evidence disclaimers or unnecessary UI panels.
- [x] Recognise "who is Tomas?" and common introductory paraphrases, and answer from the verified profile instead of showing a generic clarification.
- [x] Vary social replies using bounded conversation history, preserve the technical subject through acknowledgements, and keep genuine source limitations for factual questions. Explicitly identify the speaker as an AI guide when asked.
- [x] Pass 17 resolver regressions and replay the reported greeting/intro sequence against the production endpoint and rendered Chromium UI at 320px, 390px and 1440px, including transitions back to technical questions. Inspect the phone/desktop screenshots; physical Safari and microphone checks remain outstanding.

Research and design rationale: [natural-conversation notes](docs/research/2026-11-01-natural-conversation.md).

## Completed: initial scope and personality

- [x] Route code delegation, unrelated tasks and common role-change requests to a short portfolio boundary before technology/topic matching. Keep legitimate questions about Tomas's coding background in scope.
- [x] Use friendly, lightly sassy variations for harmless off-topic requests and offer two ways back to Tomas. Repeated insistence does not broaden scope or escalate into insults.
- [x] Provide a separate respectful reply for detected distress/serious personal concerns, with no jokes or promotional follow-up buttons. This is not clinical assessment or a general support service.
- [x] Remove raw visitor questions/history from optional AI narration; only application-owned profile facts and the resolved grounded answer are sent. Blocked task history does not become the subject of later technical follow-ups.
- [x] Pass all 25 resolver tests, lint, TypeScript and the webpack production build. Verify the production boundary, variation, legitimate recovery, role-change and respectful-support flows in Chromium at 320px, 390px and 1440px, plus direct endpoint smoke tests. Inspect phone/desktop screenshots.

Research and limits: [scope/personality notes](docs/research/2026-11-01-scope-and-personality.md). The English pattern-based routing is an initial product boundary, not an exhaustive semantic classifier or proof against all prompt-injection attempts.

## Completed: initial Spanish and English support

- [x] Add English/Español selection, recognised question-language cues, explicit chat switches and per-answer language tags. Preserve the conversation and follow-up subject across switches.
- [x] Localise answers, greetings, uncertainty, playful redirects, follow-ups, evidence labels/highlights/dates, loading/errors and accessibility labels. Preserve original technology, institution, qualification and role names and the underlying facts.
- [x] Cover common Spanish/English phrasing, accents, casual openings, mixed-language follow-ups and explicit language requests. Distinguish questions about Tomas's language proficiency from commands to change language.
- [x] Wire dictation to `en-US` / `es-ES` and synthesis to the answer language with matching available voices and localised fallbacks. Verify transcript editing, language tags, voice selection, absent-voice and permission states using browser simulations.
- [ ] Validate real microphone capture, playback and browser voice availability on physical phones, including mobile Safari. Simulated API tests do not establish audio quality or service availability.
- [x] Pass all 33 resolver/dictionary regressions, lint, TypeScript and the webpack production build. Verify Spanish/English UI, source evidence, context-preserving switches, scope redirects, localised network errors and stream/validation responses in the production browser/API checks; inspect 320px, 390px and desktop layouts.

Sources, approach and access limits: [Spanish/English research](docs/research/2026-11-01-spanish-english.md). This first pass uses authored translations and a bounded bilingual routing vocabulary, not a universal translator. The public discussion feed was denied; no current community-consensus claim is made.

## Next: conversational intelligence

- [x] Run a real open-weight model for English and Spanish conversation with bounded conversation history and verified profile evidence. Cold and warm latency measurements remain open above. See the [hosting and generative UI research](docs/research/2026-11-27-open-model-and-generative-ui.md).
- [ ] Verify the language selector applies to future turns and test it with typos, mixed-language follow-ups, and language changes mid-conversation. The short Spanish greeting `hol` has a local regression test.
- [x] Recognise named technologies and aliases, including Spark/PySpark. Replaced the broad-keyword-only route and inconsistent model-routing path with profile-derived matching and optional narration.
- [x] Cover "is he good with spark?" with a regression case. Surface PySpark, explain missing proficiency evidence, and avoid inventing a linked role or achievement.
- [x] Resolve contextual follow-ups from the last six completed questions, including "where did he use it?", "show me more" and "what about Python?". Only recorded profile data supplies facts.
- [x] Show a concise conversational answer before supporting UI, identifying the assistant as Tomas's AI representative.
- [x] Replace the generic topic-menu dead end with a specific clarification and actionable examples. Distinguish missing facts from service failures.
- [x] Offer contextual follow-up actions instead of repeating the opening prompts.

## Generative UI and reactive behaviour

- [x] Compose question-specific technology details, side-by-side comparisons, focused research, timelines, expandable role evidence and contact actions.
- [x] Assemble each turn from a constrained component vocabulary. The initial implementation chooses views from resolved questions and profile evidence; it does not execute arbitrary model-generated UI.
- [x] Let the hosted model choose a career timeline or comparison, validate its role identifiers and update one dashboard through filters and follow-ups.
- [x] Define a versioned typed contract for answers, evidence, supported views and follow-ups. Validate optional model narration separately; rebuild UI from trusted profile data.
- [x] Use role dates for the overlap chart. Never invent metrics, skill percentages, achievements or project details to populate visuals.
- [x] Acknowledge questions immediately, progressively deliver profile-backed evidence and optional narration, and support cancellation/retry without duplicate turns.
- [ ] Add token-by-token model narration where appropriate. The current stream acknowledges an accepted job and sends the generated reply when inference completes.
- [x] Remove the content-covering sticky input, compact the conversation header, and avoid scrolling again when evidence or narration arrives.
- [ ] Keep voice and text in the same conversation, with visible listening/speaking states, editable transcripts, interruption controls and graceful browser fallbacks.

## Liquid visual refinement

- [x] Replace the opening silver sideways-S with the liquid glass sculpture.
- [x] Replace the image warp with a loop rendered from moving 3D water geometry. Deliver a smaller encode on phones and a matching still when motion is disabled.
- [ ] Make visual reactions meaningful to listening, preparing an answer and speaking, without claiming the animation measures real microphone levels unless it actually does.
- [ ] Keep content calm and readable. Preserve the simple conversation layout rather than surrounding it with decorative panels or a dashboard.
- [ ] Evaluate the effect on physical phones, including Safari, touch input and battery/GPU cost. Keep offscreen pausing, a manual pause control, reduced-motion support and a lightweight fallback.

## Acceptance checks for the next iteration

- [x] Add automated grounding/context tests for Spark, unsupported proficiency, pronoun follow-ups, topic changes, comparisons, unknown topics, dated research, malformed history and narration validation.
- [x] Verify the production API and UI in Chromium at 320px, 390px and 1440px: Spark, follow-ups, comparison, explicit work evidence, unknown topics, failed requests, retry without duplicates, cancellation, compact viewport, reduced motion and no horizontal overflow/browser errors.
- [ ] Confirm every displayed fact and chart value has a supporting profile source; distinguish missing evidence from a negative assessment of Tomas.
- [ ] Inspect rendered desktop and mobile layouts, including an open phone keyboard, long conversations, streaming content, focus handling and screen-reader announcements.
- [ ] Test real microphone capture and spoken playback on a physical phone; mocked browser API tests alone do not establish voice readiness.
- [x] Pass lint, 10 grounding/context tests, TypeScript and the webpack production build, plus production browser/API regression checks for this conversational iteration. Turbopack's local worker-socket restriction remains an environment limitation; no build configuration was changed.
