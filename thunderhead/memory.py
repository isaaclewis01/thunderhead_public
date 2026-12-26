"""Explicitly enabled SQLite memory. No conversation is automatically persisted."""
from dataclasses import dataclass
from pathlib import Path
import json
import os
import sqlite3

NAMESPACES = ("facts", "fiction", "research")


@dataclass(frozen=True)
class Note:
    id: int
    namespace: str
    text: str
    created_at: str


def _namespace(value: str) -> None:
    if value not in NAMESPACES:
        raise ValueError(f"Choose a namespace: {', '.join(NAMESPACES)}")


class MemoryStore:
    def __init__(self, path: str | Path):
        path = Path(path)
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            try:
                fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
                os.close(fd)
            except FileExistsError:
                pass
        self._db = sqlite3.connect(path)
        self._db.execute(
            "CREATE TABLE IF NOT EXISTS notes ("
            "id INTEGER PRIMARY KEY, namespace TEXT NOT NULL, text TEXT NOT NULL, "
            "created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
        )
        self._db.commit()

    def close(self) -> None:
        self._db.close()

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()

    def add(self, namespace: str, text: str) -> int:
        _namespace(namespace)
        if not text.strip():
            raise ValueError("Cannot store an empty note.")
        with self._db:
            cursor = self._db.execute("INSERT INTO notes(namespace, text) VALUES (?, ?)", (namespace, text.strip()))
        return int(cursor.lastrowid)

    def list(self, namespace: str | None = None) -> list[Note]:
        if namespace is None:
            rows = self._db.execute("SELECT id, namespace, text, created_at FROM notes ORDER BY id")
        else:
            _namespace(namespace)
            rows = self._db.execute("SELECT id, namespace, text, created_at FROM notes WHERE namespace = ? ORDER BY id", (namespace,))
        return [Note(*row) for row in rows]

    def edit(self, note_id: int, text: str) -> bool:
        if not text.strip():
            raise ValueError("Cannot store an empty note.")
        with self._db:
            cursor = self._db.execute("UPDATE notes SET text = ? WHERE id = ?", (text.strip(), note_id))
        return cursor.rowcount > 0

    def delete(self, note_id: int) -> bool:
        with self._db:
            cursor = self._db.execute("DELETE FROM notes WHERE id = ?", (note_id,))
        return cursor.rowcount > 0

    def export_json(self) -> str:
        return json.dumps([n.__dict__ for n in self.list()], ensure_ascii=False, indent=2)
