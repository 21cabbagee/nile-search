# Free-only deployment notes

This is a $0 demo deployment guide. The GitHub Pages demo is live; the optional Vercel deployment described below has not been initiated. Do not enable a paid plan, paid add-on, or metered API to follow these steps. Stop if a provider asks for an upgrade or payment method that is not already approved for this experiment.

## GitHub Pages static demo

The user's requested GitHub Pages experience is a separate browser-only educational demo in `apps/pages/site`. It is live at [https://21cabbagee.github.io/nile-search/](https://21cabbagee.github.io/nile-search/), published from `main` and `/docs` in the public repository. `pnpm pages:build` validates and copies its static files into `docs/`, including `.nojekyll`. No Actions workflow, paid runner, backend service or billing setup is added by this project.

GitHub's official [Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), checked on 2026-12-24, says Pages is available from public repositories on GitHub Free. Private-repository Pages needs an eligible paid plan, so it is not used for this $0 project. The full-source repository and static site are public with the owner's authorization, so repository docs and pitch drafts are publicly visible as well.

The hosted demo searches ten bundled summaries and saves IDs in browser-local storage. It does not execute `/api/v1`, extract arbitrary remote URLs, run monitors, call an LLM, or promise current live data. The full API demo remains available locally. GitHub retains network/security logs independently; browser-local storage is not a hosting ZDR guarantee.

GitHub's official [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) prohibit primarily commercial SaaS/transaction hosting. This site is an educational sample-data demo with no transactions or sensitive account input. Documented limits include a 1 GB site size and soft 100 GB/month bandwidth. Stay within current terms and limits rather than upgrading.

## Vercel Hobby

The app is a Next.js project in `apps/web`; select that as the Vercel project root in a pnpm monorepo. Keep the account on the free Hobby plan and confirm current terms and allowances before connecting or deploying. Vercel's current public plan documentation describes Hobby as free and lists usage quotas; limits and eligibility can change. Keep usage under included quotas, and stop rather than enabling an upgrade or metered feature. This repository does not deploy automatically.

All routes are implemented in `apps/web/app/api/v1`. Local SQLite writes on Vercel use `/tmp` when `NILE_SQLITE_PATH` is unset. That path is ephemeral and is not durable storage: records can disappear when a function instance is replaced or restarted. For durable hosted state, configure an optional Supabase Free project only after verifying that its current limits fit; this demo currently uses SQLite and does not yet connect to Supabase. Do not enter paid storage credentials or enable paid add-ons.

Vercel Hobby includes quotas for functions, transfer, CPU and requests; this project may exceed those at non-demo scale. Read the current [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) before each deployment. The read-only current documentation page reported a free Hobby plan and per-month usage limits on 2026-12-24.

Supabase's official [pricing page](https://supabase.com/pricing) listed a $0 Free plan with 500 MB of database storage, 50,000 monthly active users, 5 GB egress, and 1 GB file storage when checked on 2026-12-24. Free projects may pause after one week without activity. NILE does not connect to Supabase in this build; these figures are included only as a reference if a free storage adapter is added later.

## Free local operation

```bash
pnpm install
pnpm dev
```

SQLite is created at `apps/web/data/nile.sqlite` in a local run (ignored by git). Search first uses the seeded local corpus; it optionally tries DuckDuckGo's public HTML result page and falls back to local results. No search key, card, paid database, or LLM credential is required. Extractive answer and deterministic enrichment routes do not call a model.

Optional Supabase Free is a future adapter target, not enabled by the current code. The app does not send Supabase requests merely because URL/key environment variables are present. Free provider quotas and pausing policies can change; never upgrade or enable usage-based add-ons.

## Security and demo limitations

`zdr: true` suppresses NILE's own usage-ledger write for that request; it cannot control browser, Vercel, DNS, or upstream logs, so it is not an enterprise ZDR certification. The crawler limits fetch targets to public HTTP(S), blocks local/private IPs, revalidates redirects, uses a timeout and enforces a response-size limit. The monitor page stores a requested cadence but runs only on demand; no always-on scheduler is installed. Manual runs create HMAC-signed preview events, not outbound webhook POSTs.

No production SLA, guaranteed latency, correctness claim, legal-compliance certification, or comparative performance win is implied. Benchmarks must be run against the local implementation and interpreted as demo measurements.
