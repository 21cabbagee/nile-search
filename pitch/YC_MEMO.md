# NILE: demo experiment memo

**Status:** NILE is a prototype experiment, not a launched business. This memo describes the product hypothesis and what the demo is intended to test. It does not report customers, revenue, performance results, or funding facts.

## Product hypothesis

People who need to investigate a question across web pages may prefer one lightweight workflow that searches, extracts readable page content, and produces an answer with citations. NILE is an experiment in that workflow.

## What the demo is intended to do

The repository describes a self-hostable web-search demo. Its proposed path combines local lexical and deterministic hashed-vector ranking, optional public HTML search results, page cleaning, and extractive answers. It also sketches decision, webset, and monitor routes.

The goal is to test whether this combined workflow is useful in short research tasks. The benchmark set is a starting point for smoke and instrumentation checks. It does not measure answer quality or establish an advantage over another product.

## What is not established

The current repository checkout is a scaffold and does not include the app source or route handlers. The OpenAPI file records an intended demo contract. This memo does not claim that the routes currently work, that users have adopted the product, or that the system is reliable in production.

There are no customer, revenue, retention, market-size, valuation, or investor-return figures in this memo. No Exa comparison has been run. No production SLA, guaranteed zero-retention behavior, or ongoing $0 hosting outcome is claimed.

## Experiment plan

1. Implement the routes against the documented demo contract and run local smoke checks.
2. Ask a small set of people who do frequent web research to complete their own information tasks with the demo.
3. Record task completion, source usefulness, citation correctness, and where users abandon the flow. Ask participants for permission before collecting their task data.
4. Change the workflow based on observed failures, then repeat the same tasks.
5. Keep operational costs at $0 for this experiment. Stop if free-tier terms or allowances make that impossible.

## Learning question

Will people doing repeated web research choose a single search-to-answer workflow, and what source-quality or control requirements determine whether they trust it? The experiment is designed to answer that question, not to claim the answer in advance.
