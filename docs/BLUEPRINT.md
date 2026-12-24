# `NILE` — Autonomous Master Engineering & Execution Blueprint

**Product Name:** `NILE` **Category:** AI-Native Hybrid Search, Extraction & Agentic Data Infrastructure **Target Valuation Trajectory:** \$1B+ Core Infrastructure (VC / YC / Tier-1 Institutional Ready) **Execution Mode:** Full Autonomous Permissions Granted — Unlimited Multi-Agent Swarm + Deterministic Self-Healing Harness Loop **Primary Orchestrator:** Manus (Principal Architect, Lead Systems Engineer, QA Lead & DevOps) **Version:** `1.0.0-MASTER`

---

## 0. MANDATORY MANUS LINE-BY-LINE EXECUTION PROTOCOL

> **STRICT OPERATIONAL DIRECTIVE — READ BEFORE ANY ACTION:** You are executing **`NILE`**. Treat this document as your single source of truth.
>
> 1. **Line-by-Line Execution:** Read Sections 0 through 18 sequentially before creating or modifying any file.
> 2. **Mandatory Re-Read Checkpoints:** Before starting each Phase (`PHASE-0` to `PHASE-6`), after every harness failure, and before final deployment, re-read:
>    * **Section 3** (`NILE` vs. Exa SLA & Pain-Point Matrix)
>    * **Section 6** (Strict OpenAPI / Header / Error Contracts)
>    * **Section 15** (Deterministic Harness Verification Gates)
> 3. **Zero Dead Code / Zero Fake Stubs:** Every route, UI control, SDK method, and CLI command must execute real logic and return strict, validated JSON. When external GPU/vector cluster credentials are missing locally, `NILE` automatically runs in **Hybrid Live-Fetch + Local Vector/BM25 Fallback Mode** so every endpoint works end-to-end immediately.
> 4. **Full Autonomous Permissions:** You have unrestricted terminal, filesystem, dependency, test, and deployment permissions. Never stop to ask permission for routine engineering decisions.
> 5. **Audit Log:** Maintain `docs/EXECUTION_LOG.md`. Append `[TIMESTAMP] | [SQUAD] | [TASK-ID] | [FILES] | [HARNESS-STATUS]` after every completed task (`T-01` through `T-72`).

---

## 1. EXECUTIVE SUMMARY & STRATEGIC THESIS

### 1.1 What `NILE` Is

`NILE` is an AI-native search, clean content extraction, and structured web intelligence API built specifically for **AI agents, coding copilots, RAG pipelines, voice assistants, and GTM enrichment platforms** (including `[qwerty]`). Unlike legacy keyword search engines built for humans clicking blue links, `NILE` returns **semantic nearest-neighbor + BM25 hybrid results**, **token-budgeted Markdown highlights**, **claim-level span provenance**, and **probability-scored `Decisions`** in a single API call.

### 1.2 The Market Opportunity

1. **Agents outnumber human searchers:** Modern autonomous agents issue 20–100x more web queries per task than humans.
2. **Legacy search fails on long semantic prompts:** Keyword APIs return SEO spam, boilerplate HTML, and zero semantic matching for paragraph-length agent queries.
3. **First-gen neural APIs have systemic production pain points:** Cold-index staleness, unbounded latency spikes, bloated page extractions that burn LLM tokens, opaque scoring without verifiable offsets, surprise billing overages, and weak enterprise Zero-Data-Retention (ZDR) controls.

### 1.3 Target ICPs

| Segment | Core Need | Primary `NILE` Endpoints |
| :--- | :--- | :--- |
| **Coding Agents & IDEs** | Ultra-fresh docs, API specs, GitHub examples | `/v1/search` (`auto`, `maxAgeHours: 12`), `/v1/contents` |
| **RAG & Voice AI Platforms** | Low-latency retrieval + minimal token footprint | `/v1/search` (`budgetMs: 250–600`), `/v1/answer` |
| **GTM & Enrichment Apps** | Plain-English entity lists + batch scoring | `/v1/websets`, `/v1/decisions` |
| **Enterprise Fintech / Legal AI** | Auditable citations + zero query retention | `/v1/search` (`zdr: true`), `/v1/answer` |

---

## 2. EXA'S 4-YEAR TRAJECTORY COMPRESSED INTO `NILE`

| Stage | Exa Milestone | `NILE` Production Implementation |
| :--- | :--- | :--- |
| **Stage 1** | Custom crawler + dense vector index | Async polite crawler, SimHash dedup, dense + BM25 Reciprocal Rank Fusion |
| **Stage 2** | Semantic search + content in one call | `/v1/search` with inline `highlights` and token-budgeted Markdown |
| **Stage 3** | Category filters + Contents + Answer APIs | `/v1/contents`, `/v1/answer` with exact `spanStart`/`spanEnd` provenance |
| **Stage 4** | Deep Search, Monitors, Websets, Decisions | `/v1/search` (`deep`), `/v1/monitors` (HMAC webhooks), `/v1/websets`, `/v1/decisions` |

---

## 3. THE 6 EXA PAIN POINTS & `NILE`'S UNFAIR ADVANTAGE

| \# | Customer Pain Point (Exa) | `NILE` Architectural Fix | Hard Target SLA |
| :--- | :--- | :--- | :--- |
| **1** | Cold-index gaps & stale niche docs | **Hybrid Freshness Guarantee:** Auto-triggers live fetch when `maxAgeHours` is exceeded or index confidence `< 0.72` | `< 1%` stale rate on dev queries |
| **2** | Unpredictable latency spikes | **Deterministic `budgetMs` Router:** Clients pass `budgetMs`; router dynamically degrades strategy before timeout | P95 `<= budgetMs * 1.15` |
| **3** | Bloated extractions burning LLM tokens | **Token-Budgeted Context Packer:** Strips nav/footer/ads + reranks semantic chunks inside `maxTokens` | **40–60%** fewer output tokens |
| **4** | Opaque scores & hallucinated citations | **Claim-Level Provenance:** Every claim returns `sourceUrl`, `fetchedAt`, `spanStart`, `spanEnd`, `confidence` | `100%` verifiable span coverage |
| **5** | Surprise bills & runaway agent loops | **Real-Time Cost Headers & Spend Guards:** `X-Nyle-Cost-USD` + hard monthly/daily caps returning HTTP `402` | `0` surprise overages |
| **6** | Weak enterprise compliance | **Per-Request ZDR (`zdr: true`):** Zero bytes of query/content persisted in logs or telemetry | `0` bytes retained in ZDR mode |

---

## 4. MULTI-AGENT SWARM TOPOLOGY (8 PARALLEL SQUADS)

| Squad ID | Role | Owned Paths | Core Output |
| :--- | :--- | :--- | :--- |
| **`SQUAD-01`** | Retrieval & Ranking Engine | `packages/engine/` | Embedder, BM25, RRF fusion, `budgetMs` router, index store |
| **`SQUAD-02`** | Crawler & Token Packer | `packages/crawler/` | Polite fetcher, `robots.txt` cache, SimHash, DOM cleaner, chunker |
| **`SQUAD-03`** | API Gateway & Security | `apps/api/` | Hono OpenAPI 3.1 server, SHA-256 API keys, QPS limiter, Spend Guard, ZDR |
| **`SQUAD-04`** | Agentic Workflows | `apps/api/src/routes/` | `/deep`, `/answer`, `/decisions`, `/websets`, `/monitors` (HMAC webhooks) |
| **`SQUAD-05`** | Cloud Console UI | `apps/web/` | Next.js 15 Playground (`/`), `/console`, `/websets`, `/monitors` |
| **`SQUAD-06`** | SDKs & Developer Docs | `packages/sdk-*` | `@nile/sdk` (TS), `nile-py` (Python), OpenAPI spec, examples |
| **`SQUAD-07`** | Benchmarks & Harness QA | `bench/`, `scripts/` | 50-query eval suite, latency/token benchmarks, self-healing CI loop |
| **`SQUAD-08`** | VC / YC Pitch Kit | `pitch/` | `YC_MEMO.md`, `DECK_OUTLINE.md`, unit economics model |

---

## 5. COMPLETE MONOREPO ARCHITECTURE

```text
nile/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── docker-compose.yml
├── .env.example
├── docs/
│   ├── EXECUTION_LOG.md
│   └── OPENAPI.yaml
├── apps/
│   ├── api/                        # Port 4000 (Hono + Node 22 / TypeScript)
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── server.ts
│   │       ├── config.ts
│   │       ├── middleware/
│   │       │   ├── auth.ts
│   │       │   ├── rateLimit.ts
│   │       │   ├── spendGuard.ts
│   │       │   ├── zdr.ts
│   │       │   └── telemetry.ts
│   │       ├── routes/
│   │       │   ├── health.ts
│   │       │   ├── search.ts
│   │       │   ├── contents.ts
│   │       │   ├── answer.ts
│   │       │   ├── decisions.ts
│   │       │   ├── websets.ts
│   │       │   ├── monitors.ts
│   │       │   └── usage.ts
│   │       └── db/
│   │           ├── schema.sql
│   │           └── client.ts
│   └── web/                        # Port 3000 (Next.js 15 App Router)
│       ├── package.json
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx            # Instant No-Login Live Playground
│       │   ├── console/page.tsx    # Keys, Spend Caps, ZDR, Usage Ledger
│       │   ├── websets/page.tsx    # Entity Dataset Builder
│       │   └── monitors/page.tsx   # Scheduled Webhook Watchers
│       └── components/
│           ├── TopNav.tsx
│           ├── Playground.tsx
│           ├── ProvenanceDrawer.tsx
│           └── CostBadge.tsx
├── packages/
│   ├── shared/src/types.ts         # Shared Zod schemas + strict TS types
│   ├── engine/src/
│   │   ├── embedder.ts             # OpenAI/local deterministic embedding generator
│   │   ├── bm25.ts                 # Lexical BM25 scorer
│   │   ├── rrf.ts                  # Reciprocal Rank Fusion
│   │   ├── router.ts               # Deterministic budgetMs router
│   │   └── indexStore.ts           # Dual-mode pgvector + in-memory HNSW-lite store
│   ├── crawler/src/
│   │   ├── robots.ts               # 24h TTL robots.txt cache
│   │   ├── fetcher.ts              # Timeout-budgeted HTTP fetcher
│   │   ├── simhash.ts              # 64-bit near-duplicate detector
│   │   ├── cleaner.ts              # Boilerplate-stripping HTML -> Markdown
│   │   └── chunker.ts              # Token-budgeted semantic chunk packer
│   ├── sdk-ts/src/index.ts         # @nile/sdk
│   └── sdk-py/nile/client.py       # nile-py
├── bench/
│   ├── eval_queries.json           # 50 real-world evaluation queries
│   ├── run_bench.mjs               # Latency, citation & token-savings benchmark
│   └── REPORT.md
├── pitch/
│   ├── YC_MEMO.md
│   └── DECK_OUTLINE.md
└── scripts/
    ├── harness-check.sh
    └── smoke-test.mjs
```

---

## 6. STRICT SHARED TYPES & API CONTRACTS (`packages/shared/src/types.ts`)

```ts
import { z } from 'zod';

export const SearchModeSchema = z.enum(['lite', 'auto', 'deep', 'reasoning']);
export type SearchMode = z.infer<typeof SearchModeSchema>;

export const CategorySchema = z.enum([
  'general',
  'company',
  'people',
  'research_paper',
  'github',
  'news',
  'financial_report',
  'legal',
]);
export type SearchCategory = z.infer<typeof CategorySchema>;

export const SearchRequestSchema = z.object({
  query: z.string().min(1).max(2000),
  mode: SearchModeSchema.default('auto'),
  budgetMs: z.number().int().min(100).max(60000).default(800),
  numResults: z.number().int().min(1).max(50).default(10),
  category: CategorySchema.default('general'),
  maxAgeHours: z.number().int().min(1).max(8760).optional(),
  includeDomains: z.array(z.string()).default([]),
  excludeDomains: z.array(z.string()).default([]),
  contents: z
    .object({
      highlights: z.boolean().default(true),
      text: z.boolean().default(false),
      maxTokens: z.number().int().min(100).max(16000).default(1200),
    })
    .default({ highlights: true, text: false, maxTokens: 1200 }),
  decisions: z.array(z.string().min(1).max(300)).max(100).default([]),
  zdr: z.boolean().default(false),
});

export type SearchRequest = z.infer<typeof SearchRequestSchema>;

export interface HighlightSpan {
  text: string;
  spanStart: number;
  spanEnd: number;
  confidence: number;
}

export interface DecisionResult {
  question: string;
  probability: number;
  verdict: boolean;
  evidenceSpan?: { start: number; end: number };
}

export interface SearchResultItem {
  id: string;
  url: string;
  title: string;
  category: SearchCategory;
  publishedAt: string | null;
  fetchedAt: string;
  score: number;
  source: 'index' | 'live' | 'hybrid';
  highlights: HighlightSpan[];
  text?: string;
  decisions?: DecisionResult[];
}

export interface SearchResponse {
  requestId: string;
  modeUsed: SearchMode;
  latencyMs: number;
  costUsd: number;
  tokensSaved: number;
  freshnessHit: 'index' | 'live' | 'hybrid';
  zdr: boolean;
  results: SearchResultItem[];
}
```

### Mandatory HTTP Headers (Injected on EVERY `/v1/*` Response)

```http
X-Nile-Request-Id: nile_req_<uuid>
X-Nile-Mode-Used: lite | auto | deep | reasoning
X-Nile-Latency-Ms: <integer>
X-Nile-Cost-USD: <float>
X-Nile-Tokens-Saved: <integer>
X-Nile-Freshness-Hit: index | live | hybrid
X-Nile-ZDR: true | false
```

### Standard Error Envelope

```json
{
  "error": {
    "code": "SPEND_CAP_EXCEEDED | RATE_LIMITED | INVALID_REQUEST | UNAUTHORIZED | UPSTREAM_TIMEOUT",
    "message": "Human-readable remediation message.",
    "requestId": "nile_req_..."
  }
}
```

---

## 7. DATABASE SCHEMA (`apps/api/src/db/schema.sql`)

```sql
create extension if not exists vector;

create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  monthly_cap_usd numeric(10,4) not null default 50.0000,
  spent_this_month_usd numeric(10,6) not null default 0.000000,
  zdr_default boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists api_keys (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  key_hash text not null unique,
  key_prefix text not null,
  qps_limit integer not null default 10,
  revoked boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  domain text not null,
  title text not null,
  category text not null default 'general',
  clean_markdown text not null,
  raw_token_count integer not null default 0,
  clean_token_count integer not null default 0,
  simhash text not null,
  embedding vector(1536),
  published_at timestamptz,
  fetched_at timestamptz default now()
);

create index if not exists idx_docs_domain on documents(domain);
create index if not exists idx_docs_category on documents(category);
create index if not exists idx_docs_fts on documents using gin(to_tsvector('english', title || ' ' || clean_markdown));

create table if not exists websets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  criteria text not null,
  status text not null default 'running' check (status in ('queued','running','completed','failed')),
  schema_json jsonb not null default '[]'::jsonb,
  results_json jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists monitors (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  query text not null,
  cron_expr text not null default '0 */6 * * *',
  webhook_url text not null,
  webhook_secret text not null,
  last_seen_urls jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists usage_ledger (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  request_id text not null,
  endpoint text not null,
  mode text not null,
  latency_ms integer not null,
  cost_usd numeric(10,6) not null,
  tokens_saved integer not null default 0,
  zdr boolean not null default false,
  created_at timestamptz default now()
);
```

---

## 8. HYBRID SEARCH & `budgetMs` ROUTER (`packages/engine/`)

### 8.1 Reciprocal Rank Fusion (`packages/engine/src/rrf.ts`)

$$
RRF(d) = \sum_{r \in \{\text{dense}, \text{bm25}\}} \frac{1}{k + \text{rank}_r(d)}
$$

```ts
export interface RankedItem {
  id: string;
  score: number;
}

export function reciprocalRankFusion(
  dense: RankedItem[],
  bm25: RankedItem[],
  k = 60
): RankedItem[] {
  const scores = new Map<string, number>();

  dense.forEach((item, idx) => {
    scores.set(item.id, (scores.get(item.id) ?? 0) + 1 / (k + idx + 1));
  });

  bm25.forEach((item, idx) => {
    scores.set(item.id, (scores.get(item.id) ?? 0) + 1 / (k + idx + 1));
  });

  return Array.from(scores.entries())
    .map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score);
}
```

### 8.2 Deterministic `budgetMs` Router (`packages/engine/src/router.ts`)

```ts
import { SearchMode } from '@nile/shared';

export interface RoutePlan {
  effectiveMode: SearchMode;
  allowLiveFetch: boolean;
  liveFetchTimeoutMs: number;
  maxSubQueries: number;
}

export function computeRoutePlan(requestedMode: SearchMode, budgetMs: number): RoutePlan {
  if (budgetMs <= 250 || requestedMode === 'lite') {
    return {
      effectiveMode: 'lite',
      allowLiveFetch: false,
      liveFetchTimeoutMs: 0,
      maxSubQueries: 1,
    };
  }

  if (budgetMs <= 1000 || requestedMode === 'auto') {
    return {
      effectiveMode: 'auto',
      allowLiveFetch: true,
      liveFetchTimeoutMs: Math.min(450, Math.floor(budgetMs * 0.45)),
      maxSubQueries: 1,
    };
  }

  return {
    effectiveMode: requestedMode,
    allowLiveFetch: true,
    liveFetchTimeoutMs: Math.min(2500, Math.floor(budgetMs * 0.5)),
    maxSubQueries: requestedMode === 'reasoning' ? 5 : 3,
  };
}
```

---

## 9. CRAWLER, SIMHASH DEDUP & TOKEN PACKER (`packages/crawler/`)

### 9.1 HTML Cleaner & Token-Budgeted Chunker (`packages/crawler/src/chunker.ts`)

```ts
export interface PackedContext {
  markdown: string;
  rawTokenEstimate: number;
  cleanTokenEstimate: number;
  tokensSaved: number;
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export function stripBoilerplate(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function packToTokenBudget(rawHtml: string, maxTokens: number): PackedContext {
  const rawTokenEstimate = estimateTokens(rawHtml);
  const cleaned = stripBoilerplate(rawHtml);
  const maxChars = maxTokens * 4;
  const markdown = cleaned.length > maxChars ? cleaned.slice(0, maxChars).trimEnd() + ' ...' : cleaned;
  const cleanTokenEstimate = estimateTokens(markdown);
  return {
    markdown,
    rawTokenEstimate,
    cleanTokenEstimate,
    tokensSaved: Math.max(0, rawTokenEstimate - cleanTokenEstimate),
  };
}
```

---

## 10. PRICING, COST GUARD & UNIT ECONOMICS

| Endpoint / Mode | Target Latency | Price / 1k Req | Gross Margin Target | Key Advantage |
| :--- | :--- | :--- | :--- | :--- |
| `/v1/search` (`lite`) | `< 150ms` | **\$3.00** | `> 85%` | 25% cheaper than Exa + `budgetMs` SLA |
| `/v1/search` (`auto`) | `< 700ms` | **\$5.50** | `> 75%` | Hybrid freshness + token packing |
| `/v1/search` (`deep`) | `2–10s` | **\$10.00** | `> 68%` | Verifiable span-offset citations |
| `/v1/contents` | `< 400ms` | **\$0.80** | `> 88%` | Cuts LLM input tokens 40–60% |
| `/v1/answer` | `< 1.5s` | **\$4.50** | `> 72%` | Per-request ZDR compliance |
| `/v1/decisions` | Inline | **\$0.00** | Wedge | Calibrated probabilities + spans |
| `/v1/monitors` | Async | **\$12.00** | `> 80%` | HMAC-signed diff webhooks |
| `/v1/websets` | Async | Usage-based | `> 70%` | Direct export to `[qwerty]` |

---

## 11. OFFICIAL SDKs (`packages/sdk-ts` & `packages/sdk-py`)

### TypeScript (`@nile/sdk`)

```ts
import { NileClient } from '@nile/sdk';

const nile = new NileClient({ apiKey: process.env.NILE_API_KEY });

const res = await nile.search('Open-source AI agent tracers with OTel support 2026', {
  mode: 'auto',
  budgetMs: 800,
  contents: { highlights: true, maxTokens: 1000 },
  decisions: ['Supports OpenTelemetry?'],
  zdr: true,
});

console.log(res.results[0].highlights, res.tokensSaved, res.costUsd);
```

### Python (`nile-py`)

```python
from nile import NileClient

client = NileClient(api_key="nile_live_...")
res = client.search(
    "Series B fintech startups in Bengaluru 2026",
    mode="deep",
    max_age_hours=48,
    decisions=["Did they raise > $20M?"],
)
print(res.results[0].url, res.cost_usd)
```

---

## 12. CLOUD CONSOLE UI (`apps/web/`)

1. **`/` (No-Login Live Playground):** Instant search bar, `lite`/`auto`/`deep` selector, `budgetMs` slider, `Decisions` chip builder, ZDR toggle, and live JSON/rendered results with `X-Nile-Latency-Ms`, `X-Nile-Cost-USD`, and `X-Nile-Tokens-Saved` pills.
2. **`/console` (Keys, Spend Caps & ZDR):** Create/revoke SHA-256 hashed API keys, set monthly hard cap (`$50`, `$250`, custom), toggle workspace ZDR default, inspect `usage_ledger`.
3. **`/websets` (Plain-English Dataset Builder):** Describe entities -> live table with per-field citations -> 1-click **Export CSV** or **Send to `[qwerty]`**.
4. **`/monitors` (Webhook Watchers):** Recurring search queries, cron interval, webhook URL + HMAC secret, delivery history log.

---

## 13. 6-PHASE EXECUTION PLAN (`T-01` THROUGH `T-72`)

* **PHASE-0 (`T-01..T-10`) — Scaffold & Shared Contracts:** pnpm workspace, `turbo.json`, `docker-compose.yml`, `.env.example`, `packages/shared`, `docs/EXECUTION_LOG.md`.
* **PHASE-1 (`T-11..T-24`) — Engine & Crawler:** `packages/engine` (embedder, BM25, RRF, `budgetMs` router, indexStore) & `packages/crawler` (robots, fetcher, SimHash, cleaner, chunker).
* **PHASE-2 (`T-25..T-40`) — API Gateway & Core Routes:** `apps/api` (auth, rate limit, spend guard, ZDR, telemetry, `/v1/search`, `/v1/contents`, `/v1/answer`, `/v1/decisions`, `/v1/usage`).
* **PHASE-3 (`T-41..T-50`) — Websets & Monitors:** Async `/v1/websets`, `/v1/monitors` with HMAC-SHA256 webhook signing.
* **PHASE-4 (`T-51..T-60`) — Cloud Console UI:** `apps/web` (`/`, `/console`, `/websets`, `/monitors`).
* **PHASE-5 (`T-61..T-66`) — SDKs & Benchmarks:** `@nile/sdk`, `nile-py`, `bench/eval_queries.json` (50 queries), `bench/run_bench.mjs`, `bench/REPORT.md`.
* **PHASE-6 (`T-67..T-72`) — VC/YC Pitch Kit & Final Harness Ship:** `pitch/YC_MEMO.md`, `pitch/DECK_OUTLINE.md`, full `scripts/harness-check.sh` pass.

---

## 14. SECURITY, COMPLIANCE & ZDR CHECKLIST

* \[ \] API keys stored strictly as `SHA-256` hashes with `nile_live_` prefix lookup.
* \[ \] Hard spend guard rejects requests with HTTP `402` before invoking upstream LLMs.
* \[ \] When `zdr: true`, zero query strings, highlights, or page bodies are written to DB or stdout logs.
* \[ \] Webhook payloads include `X-Nile-Signature-256: sha256=<hmac>` for replay-safe verification.
* \[ \] All outgoing crawler fetches enforce private-IP / SSRF blocklist (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`).

---

## 15. DETERMINISTIC HARNESS LOOP (`scripts/harness-check.sh`)

```bash
#!/usr/bin/env bash
set -euo pipefail

echo "[NILE HARNESS] 1/5 Typecheck across monorepo..."
pnpm -r exec tsc --noEmit

echo "[NILE HARNESS] 2/5 Lint..."
pnpm -r run lint

echo "[NILE HARNESS] 3/5 Build all apps & packages..."
pnpm -r run build

echo "[NILE HARNESS] 4/5 Run API smoke tests..."
node scripts/smoke-test.mjs

echo "[NILE HARNESS] 5/5 Run benchmark sanity suite..."
node bench/run_bench.mjs --limit 10

echo "[NILE HARNESS] ALL GATES PASSED."
```

---

## 16. VC / YC PITCH KIT (`pitch/`)

`SQUAD-08` must generate:

1. **`pitch/YC_MEMO.md`:** One-liner, Problem, Why Now, Product & Technical Moat, Benchmark Results vs Exa, Pricing/Unit Economics, GTM Wedge (`[qwerty]` integration), 18-Month Roadmap.
2. **`pitch/DECK_OUTLINE.md`:** 10 investor-ready slides designed for Pre-Seed / Seed fundraising.

---

## 17. MASTER AUTONOMOUS LAUNCH PROMPT FOR MANUS

> "Read **`nyle_master_blueprint.md`** line by line from Section 0 to Section 17. Build **`NILE`** (not 'Nile River'—strictly `NILE`). You have full autonomous permissions to spawn `SQUAD-01` through `SQUAD-08` in parallel, execute tasks `T-01` through `T-72`, log every milestone in `docs/EXECUTION_LOG.md`, run `scripts/harness-check.sh` after every phase, auto-heal failures up to 3x, and deliver the complete monorepo, Cloud Console, SDKs, Benchmarks, and YC/VC Pitch Kit."