# NILE Python SDK

`nile_sdk` uses only Python's standard library. It requires Python 3.9 or newer and has no third-party runtime dependency.

```python
from nile_sdk import NileClient

nile = NileClient("http://localhost:3000")
response = nile.search(
    "Open-source vector databases with local-first support",
    mode="auto",
    num_results=5,
    contents={"highlights": True, "text": True, "maxTokens": 900},
    zdr=True,
)
print(response["results"])
```

The client also supports content extraction, extractive answers, deterministic decisions, websets, monitors, usage, and local API-key management. A bearer key is optional unless the server explicitly enables `NILE_REQUIRE_API_KEY=true`.
