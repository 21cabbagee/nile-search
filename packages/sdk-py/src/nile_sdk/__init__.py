"""Standard-library client for the zero-cost NILE demo API."""
from __future__ import annotations
import json
from typing import Any, Dict, Optional
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

class NileApiError(RuntimeError):
    """Raised for a non-2xx response or transport failure."""
    def __init__(self, message: str, status: Optional[int] = None, body: Any = None):
        super().__init__(message); self.status = status; self.body = body

class NileClient:
    """Minimal urllib client. API key is optional for the local demo."""
    def __init__(self, base_url: str = "http://localhost:3000", api_key: Optional[str] = None, timeout: float = 30.0):
        self.base_url = base_url.rstrip("/"); self.api_key = api_key; self.timeout = timeout

    def search(self, query: str, *, mode: str = "auto", budget_ms: int = 800, num_results: int = 10, category: str = "general", max_age_hours: Optional[int] = None, include_domains: Optional[list[str]] = None, exclude_domains: Optional[list[str]] = None, contents: Optional[Dict[str, Any]] = None, decisions: Optional[list[str]] = None, zdr: bool = False) -> Dict[str, Any]:
        payload: Dict[str, Any] = {"query": query, "mode": mode, "budgetMs": budget_ms, "numResults": num_results, "category": category, "includeDomains": include_domains or [], "excludeDomains": exclude_domains or [], "contents": contents or {"highlights": True, "text": False, "maxTokens": 1200}, "decisions": decisions or [], "zdr": zdr}
        if max_age_hours is not None: payload["maxAgeHours"] = max_age_hours
        return self._request("POST", "/api/v1/search", payload)

    def contents(self, url: str, *, max_tokens: int = 1200, zdr: bool = False) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/contents", {"url": url, "maxTokens": max_tokens, "zdr": zdr})

    def answer(self, query: str, *, mode: str = "auto", budget_ms: int = 1200, num_results: int = 5, max_tokens: int = 1000, zdr: bool = False) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/answer", {"query": query, "mode": mode, "budgetMs": budget_ms, "numResults": num_results, "maxTokens": max_tokens, "zdr": zdr})

    def decisions(self, query: str, decisions: list[str], *, zdr: bool = False) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/decisions", {"query": query, "decisions": decisions, "zdr": zdr})

    def create_webset(self, name: str, criteria: str, *, schema: Optional[list[str]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/websets", {"name": name, "criteria": criteria, "schema": schema or ["title", "url", "domain", "snippet"]})

    def list_websets(self) -> Dict[str, Any]: return self._request("GET", "/api/v1/websets")
    def create_monitor(self, name: str, query: str, *, interval_hours: int = 6, webhook_url: str = "") -> Dict[str, Any]:
        return self._request("POST", "/api/v1/monitors", {"name": name, "query": query, "intervalHours": interval_hours, "webhookUrl": webhook_url})
    def list_monitors(self) -> Dict[str, Any]: return self._request("GET", "/api/v1/monitors")
    def run_monitor(self, monitor_id: str) -> Dict[str, Any]: return self._request("POST", f"/api/v1/monitors/{monitor_id}", {})
    def set_monitor_active(self, monitor_id: str, active: bool) -> Dict[str, Any]: return self._request("PATCH", f"/api/v1/monitors/{monitor_id}", {"active": active})
    def delete_monitor(self, monitor_id: str) -> Dict[str, Any]: return self._request("DELETE", f"/api/v1/monitors/{monitor_id}")
    def usage(self) -> Dict[str, Any]: return self._request("GET", "/api/v1/usage")
    def list_keys(self) -> Dict[str, Any]: return self._request("GET", "/api/v1/keys")
    def create_key(self, label: str = "Development key") -> Dict[str, Any]: return self._request("POST", "/api/v1/keys", {"label": label})
    def revoke_key(self, key_id: str) -> Dict[str, Any]: return self._request("DELETE", "/api/v1/keys", {"id": key_id})

    def _request(self, method: str, path: str, payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        headers = {"Accept": "application/json"}
        data = None
        if payload is not None: headers["Content-Type"] = "application/json"; data = json.dumps(payload).encode("utf-8")
        if self.api_key: headers["Authorization"] = "Bearer " + self.api_key
        request = Request(self.base_url + path, data=data, headers=headers, method=method)
        try:
            with urlopen(request, timeout=self.timeout) as response: raw = response.read().decode("utf-8")
        except HTTPError as error:
            raw = error.read().decode("utf-8", errors="replace")
            try: body: Any = json.loads(raw) if raw else None
            except json.JSONDecodeError: body = raw or None
            raise NileApiError(_error_message(body, f"NILE API returned HTTP {error.code}"), status=error.code, body=body) from error
        except (URLError, TimeoutError, OSError) as error:
            raise NileApiError(f"NILE API request failed: {error}") from error
        try: body = json.loads(raw) if raw else {}
        except json.JSONDecodeError as error: raise NileApiError("NILE API returned invalid JSON", body=raw) from error
        if not isinstance(body, dict): raise NileApiError("NILE API response must be a JSON object", body=body)
        return body

def _error_message(body: Any, fallback: str) -> str:
    if isinstance(body, dict) and isinstance(body.get("error"), dict) and isinstance(body["error"].get("message"), str): return body["error"]["message"]
    return fallback

__all__ = ["NileApiError", "NileClient"]
