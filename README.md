# Aayush Verma — Portfolio

Personal site for Aayush Verma. Static HTML, CSS, and a small scroll script. No environment variables, APIs, or chatbot.

The homepage is a Graphite 3D scroll fly-through. Reduce motion (or `prefers-reduced-motion`) falls back to a stacked layout. Native scrollbar.

Live domain: https://www.aayush-verma.com/

## Structure

- `index.html` — homepage (fly-through)
- `site.css`, `site.js` — Graphite look and camera motion
- `assets/logos/` — company and school marks
- `prototype/` — redirects to `/` so the old side page is not a second site
- `resume.pdf` — not in the repo. Add it at the repository root so the Resume link (`resume.pdf`) resolves

## Local preview

```bash
npm run preview
```

Open http://localhost:3000.

## Deploy

Vercel serves the files as a static site. Merging to `main` updates production at www.aayush-verma.com. `/prototype` redirects to `/`.
