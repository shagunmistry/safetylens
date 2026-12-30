# SafetyLens

FDA recall lookup for food, drug, and medical device enforcement records from openFDA.

SafetyLens runs in the browser. It queries the public openFDA enforcement API, maps FDA recall classes to plain risk levels, and shows the reason for each recall, product details, and suggested next steps.

## Features

- Search across the food, drug, and device enforcement endpoints:
  - Food: `https://api.fda.gov/food/enforcement.json`
  - Drug: `https://api.fda.gov/drug/enforcement.json`
  - Device: `https://api.fda.gov/device/enforcement.json`
- Category filters for Food Recalls, Drug Recalls, and Medical Devices.
- Example searches: Listeria, Salmonella, Ibuprofen, Ice Cream, Insulin.
- Risk labels:
  - Class I: High Risk (Class I), serious health risk or potentially life-threatening.
  - Class II: Moderate Risk (Class II), may cause temporary or reversible health problems.
  - Class III: Low Risk (Class III), unlikely to cause adverse health consequences.
- Summary strip showing results shown (plus total matches), Class I count, and ongoing recalls.
- Recall cards with severity, status, report date, recalling firm, product summary, and reason for recall.
- Client-side sorting of the results shown: newest first (default), oldest first, highest risk first, lowest risk first, ongoing first, and recalling firm A–Z.
- Phone-friendly responsive layout with larger touch targets, a compact header, dynamic-viewport detail drawer, and safe-area padding for notched devices.
- Detail drawer with the full product description, distribution pattern, lot and code information, recall record, and a class-specific "What this means for you" section.
- Loading, empty, rate-limit, network, and server error states.
- Keyboard and screen reader support, focus return when the drawer closes, reduced-motion support, and live result announcements.
- Vercel Web Analytics page views and custom interaction events.

## Tech stack

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- Radix Dialog
- Lucide icons
- Inter + Source Serif 4 (self-hosted via Fontsource)
- Vercel Web Analytics
- Vitest + Testing Library

No API key, backend, or environment variables are required. The browser calls openFDA directly.

## Getting started

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Type-check and build for production |
| `pnpm preview` | Preview the production build |
| `pnpm test` | Run tests in watch mode |
| `pnpm test:run` | Run tests once |
| `pnpm lint` | Run Oxlint |

## Data behavior

- The initial page load requests the 15 most recent food recalls:
  `?limit=15&sort=report_date:desc`
- A keyword search sends up to 20 results using:
  `?search=(product_description:"<term>"+OR+recalling_firm:"<term>"+OR+reason_for_recall:"<term>")&limit=20&sort=report_date:desc`
- Blank category switches and cleared searches request the latest 20 records for that category.
- HTTP 404 from openFDA is treated as an empty result, not an error.
- Counts in the summary strip reflect the results currently shown. The total matches figure comes from openFDA's `meta.results.total`.
- Stale requests are cancelled with `AbortController` when a new search starts.
- Successful responses (including empty results) are cached in memory and `sessionStorage` for the browser tab, keyed by the full request URL. Results under 10 minutes old are served without a network request. Results 10 minutes to 24 hours old are shown immediately while revalidating in the background, then replaced when fresh data arrives. Entries older than 24 hours are discarded, and failed requests are never cached.
- Cached results show a "Checked" timestamp. The Refresh button and retry always bypass the cache and fetch live data. If a refresh fails while cached results are on screen, those saved results stay visible with a notice.
- Missing classifications are shown as "Not Classified" and are never counted as high risk.
- Dates are parsed without local timezone drift, and a small number of known Windows-1252 text artifacts in openFDA records are repaired for display.
- After a search, category change, or example selection, the page scrolls to the results area.
- Sorting is applied in the browser to the current result set, so changing the sort order never triggers a request or affects the cache. The chosen sort persists across searches and category switches and resets to newest first on reload. Ties fall back to newest report date and then openFDA order; blank firms and missing or invalid dates always sort last.

## Analytics

Vercel Web Analytics is mounted in `src/main.tsx` and tracks page views automatically. Custom events in `src/App.tsx` cover the main interactions:

| Event | Properties | When |
| --- | --- | --- |
| `search_submitted` | `category`, `has_query` | A search is submitted |
| `category_selected` | `category` | The active category changes |
| `example_selected` | `example`, `category` | An example search is chosen |
| `sort_changed` | `sort` | The sort order changes |
| `recall_opened` | `category`, `classification`, `status` | A recall detail drawer opens |
| `recalls_refreshed` | `trigger` (`refresh` or `retry`), `category` | Recall data is refreshed or retried |

Typed search text is never sent as an event property.

### openFDA notes

openFDA's public API is rate-limited (roughly 240 requests per minute and 1,000 per day per IP without a key). SafetyLens makes requests on page load and user actions. If the limit is reached, the app shows a retry message.

Data is sourced directly from openFDA and is for informational purposes only. It is not medical advice. Always check the official FDA recall notice or contact the manufacturer for current instructions.

## Project structure

```text
src/
  main.tsx                    Entry point; mounts App and Vercel Analytics
  App.tsx                     Page composition, custom analytics events, result-scroll behavior
  components/
    Header.tsx, Footer.tsx
    SearchSection.tsx         Search form, category pills, example searches
    KpiStrip.tsx              Three-card summary strip
    RecallFeed.tsx            Feed heading, skeletons, empty/error states
    RecallCard.tsx            Recall card
    RecallDrawer.tsx          Detail drawer
    SeverityBadge.tsx, StatusPill.tsx
  hooks/
    useRecallSearch.ts        Request state, actions, cancellation
  lib/
    openfda.ts                Endpoint URLs, query escaping, fetch + errors
    recallCache.ts            Session cache (memory + sessionStorage, TTLs, eviction)
    recalls.ts                Normalization, severity/status metadata, formatting
  types/recall.ts
  test/                       Test setup and fixtures
  App.test.tsx, lib/*.test.ts
```

## API documentation

- Food enforcement: https://open.fda.gov/apis/food/enforcement/
- Drug enforcement: https://open.fda.gov/apis/drug/enforcement/
- Device enforcement: https://open.fda.gov/apis/device/enforcement/
