# The Little Universe
`npm install && npm run dev` · `npm run build` (output in `dist/`)

## Make it yours
- **Names, messages, button text:** `src/config/websiteConfig.ts`
- **Photos & videos:** drop files in `public/assets/photos|videos|thumbnails`, then list them in `src/config/memories.ts` (one line each). Remove a line to remove a memory. Nothing is invented: with an empty list the globe shows only the couple.
- Use small thumbnails (~600px wide, .jpg/.webp) for `thumb` and a `poster` image for videos so the globe stays fast. Full-size files only load when opened.
- Optional music file: put it in `public/assets/audio/` and set `musicSrc`. With none set, a soft synthesized ambient loop is used.

## Privacy
No analytics, no external requests (fonts are bundled). `robots.txt` + `noindex` are set, but that is not access control: deploy behind real protection (Cloudflare Access, Vercel/Netlify password protection, or a private link host), not a frontend-only password.
