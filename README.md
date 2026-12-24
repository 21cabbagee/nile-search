# NILE

NILE is a zero-cost, self-hostable search and extraction demo for AI agents. It combines a local BM25 and feature-hash ranker, optional DuckDuckGo HTML search, content cleaning, citation spans, extractive answers, and a small console. No paid API, model, or hosted database is required to run it.

## Website

**GitHub Pages publication is pending the owner's public-visibility choice.** Intended site URL: [NILE Search — GitHub Pages](https://21cabbagee.github.io/nile-search/). Do not assume this link is live until the deployment is verified.

The polished static experience is in `apps/pages/site`. It has responsive social-inspired navigation, instant BM25 search over ten bundled source summaries, topic filters, citation details, and saved sources in browser-local storage. It uses original NILE branding and is not affiliated with Instagram or Meta. No account, paid API, runtime database, telemetry, or live web search is connected. GitHub Pages serves this educational sample-data demo only; it cannot run the Next.js API endpoints.

```bash
pnpm pages:dev   # needs Python 3; opens on http://localhost:3000
pnpm pages:test
pnpm pages:build # copies verified static output into docs/ for Pages
```

Run the static preview and the Next.js app separately, because both use local port 3000. `docs/` also retains the engineering documentation; `.nojekyll` makes the Pages output a plain static site.

## Run locally

Use Node.js 20.11 or newer and pnpm:

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`. The search combines a seeded local corpus with public DuckDuckGo HTML results when live search is enabled. If that endpoint is unavailable, the local corpus still responds. Search, answer, decision scoring, and webset enrichment have deterministic local behavior.

## $0 architecture

- **Retrieval:** BM25 plus deterministic hashed-vector similarity and reciprocal-rank fusion. Public HTML results are scraped with Cheerio; no search API key is needed.
- **Extraction:** Cheerio cleaning, response limits, timeouts, domain/IP restrictions, redirect validation, and a token-budget packer.
- **Persistence:** SQLite is stored locally in `apps/web/data/nile.sqlite`. Vercel uses ephemeral `/tmp` storage unless a durable free database adapter is added.
- **Enrichment:** Websets use a deterministic local mapper with source citations. No paid enrichment or model API is connected.
- **Deployment:** The Next.js app is compatible with a Vercel Hobby deployment. This repository does not deploy automatically. Check current free-tier terms before deploying and do not enable paid add-ons.

## API

The API is served under `/api/v1`: `search`, `contents`, `answer`, `decisions`, `websets`, `monitors`, `usage`, and `keys`. The health route is `/api/health`. See `docs/OPENAPI.yaml` for the implemented request and response shapes.

All `/api/v1` JSON responses include the NILE request, mode, latency, cost, token, freshness, and ZDR headers. `zdr: true` skips NILE's application usage-ledger write. Hosting and network logs remain outside the app's control, so this is not an enterprise zero-retention certification. Monitor cadences are saved as configuration; manual runs create signed previews and do not send outbound webhooks.

## Checks

```bash
pnpm typecheck
pnpm build
pnpm test
pnpm harness
```

`pnpm harness` runs typecheck, production build, API smoke checks, and a 10-query local benchmark. See `docs/EXECUTION_LOG.md` and `docs/DEPLOYMENT.md` for the implementation record and free-only deployment notes.
