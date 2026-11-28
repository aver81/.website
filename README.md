# Aayush Verma — Portfolio

Personal portfolio for Aayush Verma. The site is a static page: HTML, CSS, and a small menu script. It does not use environment variables or serverless functions.

## Structure

- `index.html` — the product-style portfolio
- `assets/logos/` — company and school marks used on the page
- `resume.pdf` — not in the repo. Add it at the repository root so the Resume link (`/resume.pdf`) resolves
- A photograph is still a labeled placeholder in the hero. Replace that block when a photo is ready.

No `vercel.json` is required. Vercel serves the files as a static site.

## Local preview

```bash
npm run preview
```

Open http://localhost:3000.

## Deploy on Vercel

1. In the Vercel dashboard, import this Git repository. Framework preset: Other.
2. Deploy. The site is served at the project's `*.vercel.app` URL.
3. Turn off Deployment Protection so the preview and production URLs are public.
4. After the production URL is known, replace `https://TODO-VERCEL-URL/` in `index.html` (the canonical link and `og:url`).
5. Add `resume.pdf` at the repository root and redeploy so the Resume link works.
6. Replace the hero photograph placeholder when a photo is ready.
