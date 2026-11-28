# Aayush Verma — Portfolio

Personal portfolio for Aayush Verma, a Data Scientist and ML Engineer. The site is a single static page plus a chatbot that answers questions about his background.

The chatbot only works when this repo is deployed somewhere that can run `api/chat.js` (Vercel). On GitHub Pages, `/api/chat` 404s and the widget explains that chat is unavailable.

## Structure

- `index.html` — the product-style portfolio (markup, styles, chat widget)
- `assets/logos/` — company and school marks used on the page
- `api/chat.js` — Vercel serverless function. It calls OpenAI with `process.env.OPENAI_API_KEY` and a system prompt that matches the page
- `resume.pdf` — not in the repo. Add it at the repository root so the Resume link (`/resume.pdf`) resolves
- A photograph is still a labeled placeholder in the hero. Drop an image in and point the placeholder at it when you have one.

No `vercel.json` is required. Vercel serves `index.html` as a static file and deploys `api/*.js` as serverless functions.

## Local preview

Static preview (the chat widget will report that chat is unavailable, because this server does not run the function):

```bash
npm run preview
```

Open http://localhost:3000.

To run the page and `/api/chat` together, use the Vercel CLI with the key in your environment (a gitignored `.env` file works). Do not commit the key.

```bash
npx vercel dev
```

## Deploy on Vercel

1. In the Vercel dashboard, import this Git repository. Framework preset: Other.
2. Add an environment variable named `OPENAI_API_KEY` and set it to an OpenAI API key. Do not put the key in the repo.
3. Deploy. The site is served at the project's `*.vercel.app` URL, and `POST /api/chat` serves the chatbot.
4. After that URL is known, replace `https://TODO-VERCEL-URL/` in `index.html` (the canonical link and `og:url`).
5. Add `resume.pdf` at the repository root and redeploy so the Resume link works.
6. Replace the hero photograph placeholder when a photo is ready.
