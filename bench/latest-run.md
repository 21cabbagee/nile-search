{
  "generatedAt": "2026-12-24T15:53:36.037Z",
  "baseUrl": "http://127.0.0.1:4317",
  "endpoint": "/api/v1/search",
  "evaluationFile": "bench/eval_queries.json",
  "selectedQueries": 10,
  "concurrency": 1,
  "smoke": {
    "requests": 10,
    "succeeded": 10,
    "failed": 0,
    "passRate": 1
  },
  "latencyMs": {
    "min": 11.28,
    "mean": 22.36,
    "p50": 12.5,
    "p95": 107.99,
    "max": 107.99
  },
  "citations": {
    "totalAcrossSuccessfulResponses": 50,
    "responsesWithAtLeastOne": 10
  },
  "tokenCounters": {
    "inputQueryWhitespaceTokenEstimate": 68,
    "returnedTextWhitespaceTokenEstimate": 864,
    "apiReportedTokenFields": {
      "responsesWithReportedCounts": 0,
      "totals": {}
    },
    "note": "Whitespace counts are local estimates, not model-tokenizer counts. API-reported values are included only when returned by the server."
  },
  "failures": []
}
# Live benchmark run

- Generated: 2026-12-24T15:53:36.037Z
- API: http://127.0.0.1:4317/api/v1/search
- Queries: 10
- Smoke: 10/10 successful (0 failed)
- Latency (ms): min 11.28, mean 22.36, p50 12.5, p95 107.99, max 107.99
- Citations: 50 counted across successful responses; 10 responses had at least one
- Token counters: 68 input-query whitespace tokens estimated; 864 returned-text whitespace tokens estimated; 0 responses included server token counters

Latency and counts describe this run only. Whitespace token counts are estimates. No quality, comparative, or performance-win claim is made.