"""Thunderhead: minimal local-first terminal companion (Python 3.10+)."""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
DEFAULT_URL = "http://127.0.0.1:11434"
DEFAULT_MODEL = "qwen3:4b"
MAX_HISTORY_MESSAGES = 20


def load_identity(path: Path | None = None) -> str:
    file = path or ROOT / "identity.txt"
    return file.read_text(encoding="utf-8").strip()


def endpoint(base_url: str) -> str:
    parsed = urlparse(base_url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("OLLAMA_URL must be a valid http(s) URL")
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError("OLLAMA_URL must not include credentials, query, or fragment")
    return base_url.rstrip("/") + "/api/chat"


def chat(messages: list[dict[str, str]], model: str, base_url: str, timeout: float = 120) -> str:
    payload = json.dumps({"model": model, "messages": messages, "stream": False}).encode("utf-8")
    request = Request(
        endpoint(base_url),
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urlopen(request, timeout=timeout) as response:
        result = json.load(response)
    content = result.get("message", {}).get("content")
    if not isinstance(content, str):
        raise ValueError("Ollama returned a response without message content")
    return content.strip()


def main() -> int:
    model = os.environ.get("THUNDERHEAD_MODEL", DEFAULT_MODEL)
    base_url = os.environ.get("OLLAMA_URL", DEFAULT_URL)
    try:
        identity = load_identity()
        endpoint(base_url)
    except (OSError, ValueError) as error:
        print(f"Configuration error: {error}", file=sys.stderr)
        return 1

    messages = [{"role": "system", "content": identity}]
    print(f"Thunderhead v0.2.0 | model: {model}")
    print("Commands: /help, /reset, /exit. Conversations are not saved.\n")

    while True:
        try:
            prompt = input("You > ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nForward.")
            break

        if not prompt:
            continue
        if prompt.lower() in ("/exit", "/quit"):
            print("Forward.")
            break
        if prompt.lower() == "/help":
            print("/reset clears this session's conversation. /exit quits.")
            continue
        if prompt.lower() == "/reset":
            messages = messages[:1]
            print("Session cleared.")
            continue

        candidate = messages + [{"role": "user", "content": prompt}]
        # Keep the system message plus the most recent exchanges.
        candidate = [messages[0]] + candidate[1:][-MAX_HISTORY_MESSAGES:]
        try:
            reply = chat(candidate, model, base_url)
        except HTTPError as error:
            print(f"Ollama HTTP error {error.code}. Is the model installed? Try: ollama pull {model}")
            continue
        except (URLError, TimeoutError, OSError, ValueError, json.JSONDecodeError) as error:
            print(f"Connection error: {error}. Is Ollama running?")
            continue

        messages = candidate + [{"role": "assistant", "content": reply}]
        print(f"Thunderhead > {reply}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
