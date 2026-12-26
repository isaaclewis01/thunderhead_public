"""Explicit JSON configuration; no automatic discovery or cloud fallback."""
from dataclasses import dataclass
import json
from pathlib import Path
from .personas import PERSONAS


@dataclass(frozen=True)
class Config:
    backend: str = "demo"
    model: str | None = None
    endpoint: str = "http://127.0.0.1:11434"
    persona: str = "nova"

    def __post_init__(self):
        if self.backend not in ("demo", "ollama"):
            raise ValueError("backend must be demo or ollama")
        if self.model is not None and not isinstance(self.model, str):
            raise ValueError("model must be a string or null")
        if not isinstance(self.endpoint, str):
            raise ValueError("endpoint must be a string")
        if not isinstance(self.persona, str) or self.persona not in PERSONAS:
            raise ValueError("Unknown configured persona")


def load_config(path: str | None = None, **overrides) -> Config:
    values = {}
    if path:
        values = json.loads(Path(path).read_text(encoding="utf-8"))
        if not isinstance(values, dict):
            raise ValueError("Config must be a JSON object")
        unknown = set(values) - {"backend", "model", "endpoint", "persona"}
        if unknown:
            raise ValueError(f"Unknown configuration keys: {', '.join(sorted(unknown))}")
    values.update({k: v for k, v in overrides.items() if v is not None})
    return Config(**values)
