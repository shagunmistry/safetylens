# SafetyLens project instructions

SafetyLens is a browser-only FDA recall lookup for food, drug and medical device enforcement records from openFDA. React 19 + TypeScript + Vite + Tailwind CSS v4, no backend or API key.

## Commands

- `pnpm dev` — local dev server
- `pnpm test:run` — Vitest once
- `pnpm lint` — Oxlint
- `pnpm build` — type-check and build to `dist/`
- Before calling work done: `pnpm test:run`, `pnpm lint` and `pnpm build` must pass.
- Never commit `dist/`, `node_modules/` or secrets. Commit messages carry no Claude/AI attribution.

## Architecture

- `src/lib/openfda.ts` — endpoint URLs, query escaping, fetch, `OpenFdaError` mapping, response normalization.
- `src/lib/recalls.ts` — category, severity and status metadata; formatting; `normalizeRecall`; `sortRecalls` and `SORT_OPTIONS`.
- `src/lib/recallCache.ts` — memory + `sessionStorage` cache keyed by full openFDA URL (fresh 10 min, discard after 24 h).
- `src/hooks/useRecallSearch.ts` — request state, cache-first loading, abort handling, refresh/retry.
- `src/components/` — `Header`, `SearchSection`, `KpiStrip`, `RecallFeed` (header, sort toolbar, skeletons, empty/error states), `RecallCard`, `RecallDrawer` (Radix Dialog), `Footer`.
- `src/App.tsx` — page layout, selected recall, sort state (kept here so it survives searches/category changes), live-region announcements, Vercel custom events.
- `src/main.tsx` — mounts `App` and the Vercel `<Analytics />` component.
- Tests: pure logic in `src/lib/*.test.ts`, integration in `src/App.test.tsx` with stubbed `fetch`; fixtures in `src/test/fixtures.ts`.
- Analytics: Vercel Web Analytics for page views; custom events are `search_submitted`, `category_selected`, `example_selected`, `sort_changed`, `recall_opened`, `recalls_refreshed`. Never send typed search text. Keep the README event table current when events change.

## Conventions

- Use the brand tokens in `src/index.css` (`brand-blue`, `brand-blue-dark`, `brand-navy`, `brand-ink`, `brand-muted`, `brand-line`, `brand-line-soft`, `brand-sky`, `brand-mist`, `brand-gold`, `brand-gold-line`). Raw Tailwind colours are only for severity/status accents (red/amber/blue/emerald).
- Type: Inter Variable for UI, Source Serif 4 for page headings, card firm names and KPI numbers. Do not add fonts.
- Icons: `lucide-react` only, consistent sizes/stroke; no emoji in UI or docs.
- Cards: white, `rounded-lg`, `border-brand-line` with a 4px left accent from severity. The whole card is the button via an absolute overlay; keep an explicit focus ring and return focus from the drawer.
- Touch targets are at least 44px on phones. Drawer is full-width with `h-dvh` below `sm` and a 600px side panel above; keep safe-area padding. Check layouts at 320–390px as well as desktop.
- Copy is plain-language public-health guidance: short, literal, explains the class and what to do. Use the category/severity/status labels from `src/lib/recalls.ts`; missing fields get explicit fallback text, not blanks.
- Sorting is client-side and only reorders the results already loaded. Never send sort to openFDA or key the cache by sort. Ties go newest date first then original API order; missing firms/dates always sort last.
- Never show fake recall records. Loading, empty, error and refresh-failed states are required and already have patterns in `RecallFeed`.
- Keep the README's Features and Data behavior current when behavior changes.

## Avoiding AI / vibe-coded work here

The design is a deliberate editorial public-health tool: blue/navy/gold on white and mist, serif headings, plain-language labels. Preserve it rather than drifting toward a generic AI SaaS page.

- No purple/indigo/pink gradients, gradient text, neon or glow shadows, glassmorphism, dark hero blocks, blurred colour blobs, or 3D stock art.
- No marketing scaffolding: three-up feature cards, invented testimonials, fake logo rows, "Trusted by" claims, newsletter CTAs, FAQ filler, "coming soon" links. New sections must show real recall data or real controls.
- Don't replace the look with a UI-kit default (shadcn/ui, Bootstrap, Material, etc.) or introduce new fonts/icon sets.
- Don't add decorative uppercase eyebrow labels to new sections, numbered 01/02/03 steps, or animate every block in. Existing small field labels are functional.
- No emoji in the UI, metadata or README headings. No "AI-powered", "Seamless", "Find recalls effortlessly" or exclamation-heavy copy.
- Reuse the existing card, severity/status pill, button and toolbar patterns instead of building parallel versions with slightly different radius, shadow or colour.
- No fake data, fake counts, dead buttons, placeholder text or unrequested settings/toggles. Don't add builder badges, "Made with" credits or scaffold defaults to metadata.
- Code: comments explain why only; no speculative abstractions or one-use helpers; pure logic lives in `src/lib/` with tests; no `console.log`, unused exports or leftover mock data.
- Review the diff against this list before finishing, and look at the result at 320px and desktop widths.
