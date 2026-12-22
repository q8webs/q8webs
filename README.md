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

## Q8 Webs assistant and dashboard

The private dashboard is at `/dash`. Run `npm run dash:setup` once to generate a password and save its scrypt hash and a session signing secret to the ignored `.env.local` file. Save the password shown once and restart the server. The dashboard has no public navigation link and is marked noindex.

Use **مساعد الموقع** to edit bilingual service descriptions, starting prices in KWD, expiring offers and WhatsApp details. The preview uses the current unsaved values. **نشر التغييرات** publishes them. A blank price routes the visitor to WhatsApp for pricing. The assistant only uses configured business information for its replies.

Local and single-server installs store settings in `.q8-data/assistant.json` by default. Set `Q8_SETTINGS_FILE` to a path on a persistent writable volume for a self-hosted deployment. On Vercel, set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for shared persistent settings and rate limits. Set the generated `Q8_DASH_PASSWORD_HASH` and `Q8_DASH_SESSION_SECRET` in the host's private environment, and set `Q8_SITE_ORIGIN` to the canonical HTTPS origin if the proxy reports a different origin to Next.js. Configure secrets outside Git.

For model-generated conversation, create a key on the [Groq API keys page](https://console.groq.com/keys) and set `GROQ_API_KEY` in the server environment. On Hostinger use Environment variables and redeploy. The default model is `qwen/qwen3.8-27b`, a preview model on the [Groq Free plan](https://console.groq.com/docs/rate-limits). Set `GROQ_MODEL` to a replacement chat model supporting JSON Object Mode if needed. The dashboard shows which source answered the latest preview. Recent messages and service descriptions are sent to Groq. The server adds the configured prices, active offers and WhatsApp link. An exhausted quota or failed request uses built-in replies. An existing `OPENAI_API_KEY` and `OPENAI_MODEL` configuration still supports intent classification when Groq isn’t configured.

The headset avatar at `public/images/editorial/support-avatar.webp` was made with the built-in ImageGen tool using this prompt:

> Square 1:1 tight portrait for a circular support chat avatar on a premium Kuwaiti web design studio website. Friendly professional Kuwaiti male customer support agent in his late twenties, neatly groomed dark hair and subtle stubble, wearing a simple charcoal shirt and a clearly visible dark over-ear headset with boom mic, warm confident expression looking directly into camera. Editorial studio portrait on deep charcoal backdrop, subtle muted brick red side lighting, warm natural skin, realistic photograph, head and shoulders centered within middle 75%, clear silhouette and face at very small icon size. No text, no graphics or frame.

## Next.js resources

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
