This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Conversation checks

Run the profile-grounding and follow-up regression cases with the installed TypeScript compiler and Node's test runner:

```bash
node --test --test-isolation=none tests/conversation.test.mjs
```

The server uses Cloudflare Workers AI with Qwen3.8-27B when you set **both** server-side environment variables, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Use a Workers AI token scoped to the account. In Vercel, add both to the deployment environment and redeploy. Keep the token Sensitive. The browser only calls `/api/assistant`.

The model receives the public profile, the requested language, up to six recent exchanges and the validated career-map selection. It generates an answer and chooses a view in one request. The client renders the selected evidence from local records. The API returns newline-delimited JSON with a terminal `done` or `error` event. A confirmed daily allocation error offers an editable email to Tomás. Temporary capacity and connection failures offer a retry.

Deployments with neither Cloudflare variable configured use the existing Hugging Face Space. Set `PORTFOLIO_SPACE_URL` to change the Space endpoint. The Space sends a `queued` event when it accepts the job. A partially configured Cloudflare connection returns a service error.

English and Spanish are available from the header selector or an explicit chat request such as `en español` / `in English please`. Until the visitor chooses a language, question-language cues guide each reply. A manual selection persists across subsequent questions. An explicit language request in chat can change it. Switching languages preserves the transcript and follow-up subject; each answer retains its own language tag. The model writes the answer in the requested language. Evidence panels preserve original institution, role, qualification and technology names. Routing is a bounded bilingual vocabulary, not general-purpose translation.

Dictation uses the selected language (`en-US` / `es-ES`), and spoken replies use the answer's language and a matching available device voice. Missing voice/recognition support falls back to localised text. Browser simulations verify wiring; real capture/playback on mobile Safari still needs a physical-phone check. See the [bilingual research notes](docs/research/2026-11-01-spanish-english.md) for implementation choices, sources and limitations.

See [ROADMAP.md](ROADMAP.md) for completed work and remaining visual, streaming and device-validation tasks.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
