"""Offline demo and opt-in, loopback-only Ollama adapter."""
from dataclasses import dataclass
import ipaddress
import json
from typing import Protocol
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import (
    Request, build_opener, ProxyHandler, HTTPRedirectHandler,
)


@dataclass(frozen=True)
class Message:
    role: str
    content: str


@dataclass(frozen=True)
class GenerationRequest:
    persona: str
    method: str
    messages: tuple[Message, ...]


class Backend(Protocol):
    def generate(self, request: GenerationRequest) -> str: ...


class BackendError(RuntimeError):
    pass


class DemoBackend:
    """Deterministic smoke-test adapter, not an AI model."""
    def generate(self, request: GenerationRequest) -> str:
        return f"[Offline demo; no model inference] {request.persona}: {request.method}"


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise BackendError("Redirects are disabled for local model requests.")


def _loopback_endpoint(endpoint: str) -> str:
    """Accept only explicit HTTP loopback IP literals, no credentials or extra path."""
    try:
        url = urlsplit(endpoint)
        if (
            url.scheme != "http" or not url.hostname or
            not ipaddress.ip_address(url.hostname).is_loopback or
            url.username is not None or url.password is not None or
            url.path not in ("", "/") or url.query or url.fragment or
            url.port is None or not 1 <= url.port <= 65535
        ):
            raise ValueError
    except ValueError as exc:
        raise ValueError("Use an HTTP loopback endpoint with a port (e.g. http://127.0.0.1:11434).") from exc
    return f"http://{url.netloc}/api/chat"


class OllamaBackend:
    """Calls a user-configured, already-running local service. Never pulls models."""
    def __init__(self, model: str, endpoint: str = "http://127.0.0.1:11434",
                 timeout: float = 60.0):
        if not model or not model.strip():
            raise ValueError("A locally installed model name is required.")
        if timeout <= 0:
            raise ValueError("Timeout must be positive.")
        self.model = model.strip()
        self.url = _loopback_endpoint(endpoint)
        self.timeout = timeout
        # Ignore environment proxy settings and forbid redirects.
        self._opener = build_opener(ProxyHandler({}), _NoRedirect())

    def generate(self, request: GenerationRequest) -> str:
        body = json.dumps({
            "model": self.model,
            "stream": False,
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
        }).encode()
        http_request = Request(self.url, data=body, headers={"Content-Type": "application/json"}, method="POST")
        try:
            with self._opener.open(http_request, timeout=self.timeout) as response:
                raw = response.read(2_000_001)
            if len(raw) > 2_000_000:
                raise BackendError("Local model response exceeds the size limit.")
            payload = json.loads(raw)
            result = payload["message"]["content"]
            if not isinstance(result, str) or not result.strip():
                raise BackendError("Local model returned an empty or invalid message.")
            return result
        except (URLError, TimeoutError, OSError, ValueError, KeyError, TypeError) as exc:
            raise BackendError("Local model request failed. Check the service and model; no cloud fallback is used.") from exc
