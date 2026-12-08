# Generative UI and UX research

Researched 1 December 2026 for Tomas's conversational portfolio. This note concerns interfaces that adapt during a visitor's session, including their visual design and interactions.

## What people are building

- **An agent chooses a visual response.** Vercel's working weather example combines a conversational answer with custom React components for multiple cities. It demonstrates tool data becoming interactive UI and a subsequent natural-language synthesis. [Vercel Academy](https://vercel.com/academy/ai-sdk/multi-step-and-generative-ui)
- **The agent composes a view from a design system.** Google released A2UI 1.0, a protocol for agents to describe interactive screens. The client renders the components and can preserve its own visual language. Google's examples include a restaurant booking flow and an interactive chart with a map. [A2UI 1.0](https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/) · [A2UI introduction](https://developers.googleblog.com/en/introducing-a2ui-an-open-project-for-agent-driven-interfaces/)
- **The UI evolves across turns.** A2UI supports data models and client-to-server interaction. CopilotKit's playground compares controlled components, declarative interfaces and open-ended generation, with runnable examples. These examples show different ways for an agent to adjust the visual workspace as a person continues talking. [A2UI concepts](https://a2ui.org/concepts/overview/) · [CopilotKit examples](https://github.com/CopilotKit/generative-ui)
- **The agent creates custom visual artifacts.** CopilotKit's open-ended example generates HTML and SVG inside a sandboxed iframe. This offers broader compositions and adds work to preserve state, accessibility and consistency. [Open Generative UI examples](https://github.com/CopilotKit/generative-ui)
- **Interfaces can be learning tools.** A 2026 research paper demonstrates interfaces such as an interactive neural network and a piano practice tool in response to a question. The authors report preference gains in their evaluated tasks. Those findings do not establish that every portfolio visitor will prefer generated UI. [Generative Interfaces for Language Models](https://aclanthology.org/2026.findings-acl.74/)

## A direction for Tomas's portfolio

Create a conversational canvas that grows from the visitor's question. Keep the existing dark green and glass identity, but let the content's shape respond to intent. A brief conversational response can introduce or explain an interactive scene.

1. **A living career map.** “Compare NTT DATA and Loyola” brings two connected paths onto the canvas. Each expands into the recorded work, dates and technologies. “Only the AI work” updates that same view and retains the visitor's selected detail where possible.
2. **A technology-to-evidence explorer.** Asking about Kubernetes reveals the exact internship evidence. Selecting a technology or asking “where did he use it?” updates the existing explorer. A skill with no role evidence is shown as a listed skill with its missing context clear.
3. **A study-to-work story.** A question about Tomas's education assembles a path through his recorded studies and experience. Links between entries need explicit evidence and should not be inferred simply from chronology.
4. **Conversation-driven compositions.** The model chooses which parts of the canvas to show, group or focus, and whether to use a comparison, timeline or compact text. Animated transitions can show changes in context while preserving the pause control and reduced-motion preference.
5. **Graceful waiting and quota states.** Show progress honestly and let the visitor stop or retry. When quota is exhausted, use the requested friendly email invitation with a prefilled message, pending the separate backlog item.

Visual direction is a design proposal for this project. Prototype the same interaction on a small phone and a desktop before selecting the final composition. Avoid filling a view with charts unless the profile supplies real numerical data.

## Approaches and tradeoffs

| Approach | Experience | Fit and tradeoff |
| --- | --- | --- |
| Agent-selected React components | The model chooses a view and data, and existing components render it. | Best first experiment for the existing portfolio. It can reuse the timeline, technology detail and comparison UI. It needs a richer validated selection than today's single view choice. |
| Declarative UI with A2UI | The agent assembles screens from a component catalog and updates them across turns. | Worth prototyping when the first canvas needs richer compositions or multiple clients. A2UI 1.0 is a current open protocol. Verify package versions, renderer support and React 19/Next.js 16 compatibility before adopting. |
| Generated code in an isolated runtime | The agent can create highly specific interactions beyond a fixed component set. | Explore separately after measuring latency, accessibility, runtime isolation and how edits survive follow-ups. A small public portfolio does not yet demonstrate the need for this complexity. |

The project currently uses Next.js 16.3.3, React 19.2.8 and Motion 13.1.1. Its existing chat can select broad evidence views, and it has timeline and technology components. It does not yet maintain one model-controlled shared dashboard with record-level selection and filters. No new UI framework was installed for this research.

For an initial prototype, have the model return a bounded description containing view type, profile record identifiers and requested filter. Validate it and resolve facts from the existing profile. Store the visible selection and user actions in conversation state so a follow-up can update the same canvas. Test the actual Qwen 2B model's ability to produce valid, relevant multi-turn selections before promising this experience. If it is inadequate, compare another model or approach with actual latency and free-tier limits.

## Evaluation

- Use real profile facts and verify names, dates, role-to-employer relationships and technology evidence. The model has previously attached an NTT DATA internship to Loyola.
- Test five-turn conversations, including filtering, changing subject, asking to undo a filter, selecting an item manually and changing languages. Verify that controls, visible data and the assistant's explanation stay in sync.
- Test empty and uncertain answers, model timeout, GPU queue and quota exhaustion. Keep failures and retry actions understandable.
- Check keyboard navigation, focus preservation, screen-reader announcements, touch targets, narrow layouts and reduced motion. Do not rely on animation alone to communicate state.
- Measure time to first useful content, total response time, payload size and mobile performance with the actual host. ZeroGPU availability has already caused failures in this project.
- Treat generated layouts as variable. Inspect multiple questions and repeated runs rather than only a single attractive screenshot.

An EMNLP 2026 benchmark tested 150 five-turn tasks and found that the strongest of eight evaluated models completed 37.3% of full five-turn episodes. Its tasks and models differ from this portfolio, but the result motivates checking state across a conversation. [EvoGenUI-Bench](https://aclanthology.org/2026.emnlp-main.1158/)

## Research limits

The linked examples are documentation, demonstrations and research prototypes. Their visual and interaction patterns are evidence of approaches people are building, not proof of adoption or user preference for this portfolio. No framework compatibility, GPU latency or hosted Qwen structured-output reliability was measured in this research pass.

## Implementation and evidence from the local iteration

The career map is a single React surface. The Space ranks a bounded set of view choices using Qwen. Explicit requests for a particular role, pair or filter constrain that choice. The response carries a layout and stable role identifiers. The browser validates the selection, resolves the records from the portfolio and plots their recorded calendar months. A visitor can focus a role, undo a change or reopen a previous answer’s selection. The next question includes the currently visible selection, including manual edits. This borrows the component-catalog approach without adding a renderer dependency. [A2UI overview](https://a2ui.org/concepts/overview/)

**Grounding experiment.** On 1 December, an authenticated call to the existing public Space returned a Spanish answer in 5.0 seconds. It put the internship at NTT DATA but assigned junior engineer responsibilities to it. A public website call answered in 5.1 seconds and introduced the assistant as Tomás. The revised writer receives only the selected employment records for career questions. Location-only internship questions receive role and employer. Earlier generated prose is excluded from that factual prompt. Identity questions get the AI’s role explicitly. These controls narrow opportunities for error. The small model can still connect two separately recorded activities by implication.

**Five-turn evaluation.** A local quantized Qwen run compared the two institutions, filtered to AI work, focused the internship, switched to Spanish for its employer and continued with “¿Y qué hacía allí?”. The earlier prompt carried an unsupported employment duration across multiple turns. The revised evidence selection retained NTT DATA and removed the false duration in this run. The raw classifier alone missed several filters. The shipped-in-source design combines its semantic choice with explicit filter handling. Local CPU inference, the Gradio transport and the Next.js production build were exercised together. The public Space uses a different runtime and precision. Repeat this evaluation after deployment.

**Waiting and quota.** Once Gradio accepts a job the website acknowledges the wait. Explicit exhaustion shows the bilingual, visitor-editable email action. A queue rejection, connection failure or portfolio rate limit gets its own recovery state. ZeroGPU allocates shared capacity dynamically. A successful response or a running Space does not establish continued availability. The existing 48-second server deadline can expire before a longer queue resolves. Verify the Vercel project's compute mode before choosing a longer function lifetime. [ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu) · [Vercel duration limits](https://vercel.com/docs/functions/limitations) · [Mail draft URI standard](https://www.rfc-editor.org/rfc/rfc6068)

**Glass motion.** The current art is deformed by smooth, radius-dependent rotation and a transverse wave over an eight-second loop. The prototype uses an 800 × 600, 20 fps, silent H.264 file of 383,569 bytes. A video decoder can replay it without a per-frame JavaScript renderer. The still is shown on first paint and when autoplay is unavailable. The film waits for visibility, pauses offscreen or in a hidden tab and honours the manual control. Reduced motion and a reported data-saver preference skip the initial video fetch. Physical iPhone battery and Safari playback remain device checks. [WebKit inline video](https://webkit.org/blog/6784/new-video-policies-for-ios/) · [Intersection Observer](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)

**Browser findings.** Inspection caught the compact video drawing over the desktop map. WebKit also ordered roles differently when the implementation used nonstandard month-name date parsing. The compact sculpture now contains the video, and the chart uses calendar month indices across engines. Coverage includes 320, 390 and 1440 CSS pixels, bilingual quota drafts, retry without duplicating a turn, selected language persistence, previous selections, manual focus and undo.

### Release check on 3 December

The first end-to-end pass exposed a repeated Spanish greeting that reached the error state. The revised writer recognises repeat greetings, removes stale biographical prose from social prompts and retries an exact duplicate with a different phrasing instruction. A separate check caught an unsupported claim that Tomás led the Loyola research. The verified leadership record is limited to the AMS initiative. The role chart continues to show recorded employment dates independently of generated prose. The public release still needs a hosted smoke test, including whether the assistant implies a career transition between overlapping roles.
