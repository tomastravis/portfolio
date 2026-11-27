# Portfolio experience checklist

The first conversation canvas is a starting point. The next iteration should feel like a responsive conversation with Tomas's AI representative: useful, attentive and grounded in verified profile information. Keep the layout simple and make the visual response specific to each question.

## Current focus: natural conversation

Work on one improvement at a time, validate it carefully, and finish it before moving to the next queued feature. The greeting/introduction, initial scope/personality and initial English/Spanish passes are complete. Physical-phone voice validation and the liquid visual remain follow-up tasks.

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

- [ ] Run a real open-weight model for English and Spanish conversation. Send a bounded conversation history and verified profile evidence, and compare warm replies with a cold start on the chosen host. See the [hosting and generative UI research](docs/research/2026-11-27-open-model-and-generative-ui.md).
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
- [ ] Let the model request a timeline, evidence list or side-by-side comparison. Resolve the selected records from the profile and keep one dashboard available for filters and conversational follow-ups.
- [x] Define a versioned typed contract for answers, evidence, supported views and follow-ups. Validate optional model narration separately; rebuild UI from trusted profile data.
- [ ] Use charts only when verified numerical data supports them. Never invent metrics, skill percentages, achievements or project details to populate visuals.
- [x] Acknowledge questions immediately, progressively deliver profile-backed evidence and optional narration, and support cancellation/retry without duplicate turns.
- [ ] Add token-by-token model narration where appropriate. The current stream sends a complete grounded reply first and an optional complete refined answer afterward.
- [x] Remove the content-covering sticky input, compact the conversation header, and avoid scrolling again when evidence or narration arrives.
- [ ] Keep voice and text in the same conversation, with visible listening/speaking states, editable transcripts, interruption controls and graceful browser fallbacks.

## Liquid visual refinement

- [x] Replace the opening silver sideways-S with the liquid glass sculpture.
- [ ] Make the glass itself bend, twist and swirl, including on touch devices. Prototype a short rendered loop and a lightweight procedural deformation. Compare their mobile performance before choosing one.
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
