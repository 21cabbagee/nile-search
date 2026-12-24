# NILE demo experiment: deck outline

Use this as an outline for a prototype discussion, not as evidence of a launched company or validated market.

## 1. Title
**NILE** — a search-to-answer workflow experiment. Label the build as a demo.

## 2. User problem to test
People doing web research move between search results, pages, and notes. Ask prospective users where the current workflow slows them down. Do not state market size or prevalence without research.

## 3. Product hypothesis
A compact workflow for search, content extraction, and cited extractive answers may help with some research tasks. State this as a hypothesis, not a proven benefit.

## 4. Demo walkthrough
Show a question, returned search results, extracted page content, and an answer with citations. Only show functions that work in the current build. The current repository scaffold does not contain route handlers, so confirm the demo implementation before presenting this slide.

## 5. Technical experiment
Describe the intended $0-first design: local lexical and deterministic feature-hash ranking, optional public HTML search, cleaning, and extractive answer logic. Distinguish implemented components from planned ones. No paid API is required by the intended local path.

## 6. Evaluation plan
Show the 50-query evaluation set and explain its limits. It supports request smoke checks and instrumentation. It does not yet score relevance, factuality, or citation correctness. Add measured values only after running a reproducible test and recording its setup.

## 7. User discovery
List the specific roles and research tasks the team plans to interview. Add actual interview findings only after consented conversations. Do not imply customers or pilots where none exist.

## 8. Risks and boundaries
Cover source reliability, citation quality, external-site availability, ephemeral hosted storage, and free-tier limits. Do not promise production reliability, legal compliance, or guaranteed zero retention.

## 9. Next experiment
Implement and verify the routes, run smoke tests, observe task sessions, and revise the workflow. Keep any deployment on the free tier and do not enable paid billing.

## 10. Discussion / ask
Ask for feedback on which research task to test first and what evidence would make the workflow useful. Do not include unsupported valuation, funding, market, growth, or competitive-performance claims.
