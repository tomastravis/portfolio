# Tomas Travis — conversational AI portfolio

A bilingual (English/Spanish) portfolio where visitors chat, by text or voice, with an AI guide grounded only in a verified profile (`app/profile.ts`): NTT DATA engineering, Universidad Loyola research and studies, skills, languages, and the BOATCO2 project (https://boatco2.vercel.app). Answers render adaptive evidence panels — career canvas, skill map and timeline.

Built with Next.js 16, React 19, TypeScript and Tailwind CSS 4. The chat API (`app/api/assistant`) uses Cloudflare Workers AI (Qwen) when configured, with a Hugging Face Space fallback; the browser only calls `/api/assistant`. No personal contact details are published — contact is via GitHub.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Conversation checks

Run the profile-grounding and follow-up regression cases with the installed TypeScript compiler and Node's test runner:

```bash
node --test --test-isolation=none tests/conversation.test.mjs
```

The server uses Cloudflare Workers AI with Qwen3.8-27B when you set **both** server-side environment variables, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Use a Workers AI token scoped to the account. In Vercel, add both to the deployment environment and redeploy. Keep the token Sensitive. The browser only calls `/api/assistant`.

The model receives the public profile, the requested language, up to six recent exchanges and the validated career-map selection. It generates an answer and chooses a view in one request. The client renders the selected evidence from local records. The API returns newline-delimited JSON with a terminal `done` or `error` event. A confirmed daily allocation error offers a link to Tomás’s public GitHub profile. Temporary capacity and connection failures offer a retry.

Deployments with neither Cloudflare variable configured use the existing Hugging Face Space. Set `PORTFOLIO_SPACE_URL` to change the Space endpoint. The Space sends a `queued` event when it accepts the job. A partially configured Cloudflare connection returns a service error.

English and Spanish are available from the header selector or an explicit chat request such as `en español` / `in English please`. Until the visitor chooses a language, question-language cues guide each reply. A manual selection persists across subsequent questions. An explicit language request in chat can change it. Switching languages preserves the transcript and follow-up subject; each answer retains its own language tag. The model writes the answer in the requested language. Evidence panels preserve original institution, role, qualification and technology names. Routing is a bounded bilingual vocabulary, not general-purpose translation.

Dictation uses the selected language (`en-US` / `es-ES`), and spoken replies use the answer's language and a matching available device voice. Missing voice/recognition support falls back to localised text. Browser simulations verify wiring; real capture/playback on mobile Safari still needs a physical-phone check. See the [bilingual research notes](docs/research/2026-11-01-spanish-english.md) for implementation choices, sources and limitations.

See [ROADMAP.md](ROADMAP.md) for completed work and remaining visual, streaming and device-validation tasks.
