# Benchmark report

**Status: completed local sanity run.** This is a deterministic smoke benchmark, not a search-quality evaluation or production performance claim.

## Recorded run

- **Generated:** 2026-12-24T15:53:36.037Z (2026-12-24 21:23:36.037 +05:30)
- **Command:** `pnpm harness` (its benchmark stage used `node bench/run_bench.mjs --limit 10 --out bench/latest-run.md`)
- **Endpoint:** local `http://127.0.0.1:4317/api/v1/search`
- **Source mode:** demo mode with live search disabled; local seeded corpus and local SQLite harness state
- **Queries:** 10 selected from the 50-query `eval_queries.json` set, sequentially
- **Request success:** 10/10 (0 failures)
- **Latency:** min 11.28 ms; mean 22.36 ms; p50 12.50 ms; p95 107.99 ms; max 107.99 ms
- **Citations:** 50 across successful responses; 10/10 responses included at least one citation
- **Whitespace token estimates:** 68 input-query tokens and 864 returned-text tokens; these are rough counts, not model-tokenizer measurements
- **Server token counters:** absent from all 10 responses
- **Failures:** none

The full machine-generated output is in [`latest-run.md`](./latest-run.md). In this harness run, external/live search was disabled, the answer path is deterministic and extractive, and no paid API or service was called. NILE's demo cost field is fixed at $0; this measurement does not establish any future hosted-provider costs.

## Reproduce

```bash
pnpm harness
```

Or start the app and run the benchmark directly:

```bash
pnpm dev
node bench/run_bench.mjs --base http://localhost:3000 --limit 10 --concurrency 1 --out bench/run-output.md
```

The runner also accepts `NILE_API_BASE` and an optional `NILE_API_KEY`. It exits non-zero if a request fails.

## Interpretation and limits

This run validates successful local responses and records latency/citation counts for the selected endpoint, query subset, environment, and moment only. It does not score relevance, compare against Exa or another provider, establish a quality/performance win, or verify an SLA. The whitespace estimates are not tokenizer counts, and this run's missing server token counters must not be read as evidence that token use is zero.
