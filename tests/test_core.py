import json
import io
from unittest.mock import patch
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from thunderhead.config import load_config
from thunderhead.council import Council
from thunderhead.memory import MemoryStore
from thunderhead.models import BackendError, DemoBackend, GenerationRequest, Message, OllamaBackend
from thunderhead.personas import COUNCIL, PERSONAS


class RecordingBackend:
    def __init__(self):
        self.requests = []

    def generate(self, request):
        self.requests.append(request)
        return "test response"


class CouncilTests(unittest.TestCase):
    def test_all_roles_distinct_and_grounded(self):
        self.assertEqual(len(PERSONAS), 8)
        for role in PERSONAS.values():
            self.assertIn("fictional", role.system_prompt())
            self.assertIn("verified facts", role.system_prompt())

    def test_roundtable_order(self):
        backend = RecordingBackend()
        results = Council(backend).roundtable("What can we test?")
        self.assertEqual([name for name, _ in results], [PERSONAS[p].name for p in COUNCIL])
        self.assertEqual(len(backend.requests), 6)
        self.assertTrue(all(len(r.messages) == 2 for r in backend.requests))

    def test_history_isolation_and_clear(self):
        backend = RecordingBackend()
        council = Council(backend, history_turns=1)
        council.ask("newton", "First")
        council.ask("turing", "Second")
        self.assertEqual(len(backend.requests[-1].messages), 2)
        council.ask("newton", "Third")
        self.assertEqual(len(backend.requests[-1].messages), 4)
        council.ask("newton", "Fourth")
        self.assertEqual(len(backend.requests[-1].messages), 4)
        self.assertNotIn("First", [m.content for m in backend.requests[-1].messages])
        council.clear()
        council.ask("newton", "Fifth")
        self.assertEqual(len(backend.requests[-1].messages), 2)

    def test_no_history_when_disabled(self):
        backend = RecordingBackend()
        council = Council(backend, history_turns=0)
        council.ask("nova", "One")
        council.ask("nova", "Two")
        self.assertEqual(len(backend.requests[-1].messages), 2)

    def test_invalid_persona_or_prompt(self):
        council = Council(DemoBackend())
        with self.assertRaises(ValueError):
            council.ask("unknown", "Hello")
        with self.assertRaises(ValueError):
            council.ask("nova", " ")

    def test_demo_explicitly_not_inference(self):
        self.assertIn("no model inference", Council(DemoBackend()).ask("nova", "Hi"))


class ModelTests(unittest.TestCase):
    def test_accepts_loopback(self):
        self.assertEqual(OllamaBackend("test").url, "http://127.0.0.1:11434/api/chat")
        self.assertEqual(OllamaBackend("test", "http://[::1]:11434/").url, "http://[::1]:11434/api/chat")

    def test_rejects_external_and_unsafe_urls(self):
        for endpoint in (
            "http://example.com:11434", "http://192.168.1.2:11434",
            "http://127.0.0.1:11434/path", "http://127.0.0.1:11434?x=y",
            "https://127.0.0.1:11434", "http://user@127.0.0.1:11434",
            "http://localhost:11434", "http://127.0.0.1",
        ):
            with self.subTest(endpoint=endpoint), self.assertRaises(ValueError):
                OllamaBackend("test", endpoint)

    def test_adapter_serialization_without_network(self):
        backend = OllamaBackend("test")
        request = GenerationRequest("Newton", "test", (Message("user", "Hello"),))
        payload = json.dumps({"message": {"content": "A simulated result"}}).encode()
        with patch.object(backend._opener, "open", return_value=io.BytesIO(payload)) as service:
            self.assertEqual(backend.generate(request), "A simulated result")
            data = json.loads(service.call_args.args[0].data)
            self.assertEqual(data["model"], "test")
            self.assertEqual(data["messages"], [{"role": "user", "content": "Hello"}])
            self.assertFalse(data["stream"])

    def test_invalid_adapter_response_without_network(self):
        backend = OllamaBackend("test")
        request = GenerationRequest("Newton", "test", (Message("user", "Hello"),))
        with patch.object(backend._opener, "open", return_value=io.BytesIO(b"{}")):
            with self.assertRaises(BackendError):
                backend.generate(request)

    def test_missing_model_rejected(self):
        with self.assertRaises(ValueError):
            OllamaBackend("")


class ConfigTests(unittest.TestCase):
    def test_defaults_and_overrides(self):
        self.assertEqual(load_config().backend, "demo")
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder) / "config.json"
            p.write_text(json.dumps({"persona": "newton"}))
            self.assertEqual(load_config(str(p)).persona, "newton")
            self.assertEqual(load_config(str(p), persona="turing").persona, "turing")
            p.write_text(json.dumps({"memory": "secret.sqlite"}))
            with self.assertRaises(ValueError):
                load_config(str(p))


class MemoryTests(unittest.TestCase):
    def test_crud_and_separate_namespaces(self):
        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "notes.sqlite"
            with MemoryStore(db) as memory:
                fact = memory.add("facts", "A measured value")
                fictional = memory.add("fiction", "A fictional character")
                self.assertEqual([n.id for n in memory.list("facts")], [fact])
                self.assertEqual([n.id for n in memory.list("fiction")], [fictional])
                self.assertTrue(memory.edit(fact, "Corrected value"))
                self.assertEqual(memory.list("facts")[0].text, "Corrected value")
                self.assertEqual(len(json.loads(memory.export_json())), 2)
                self.assertTrue(memory.delete(fictional))
                self.assertFalse(memory.delete(fictional))
                self.assertFalse(memory.edit(fictional, "Absent"))
                with self.assertRaises(ValueError):
                    memory.add("bad", "Test")
            with MemoryStore(db) as memory:
                self.assertEqual(len(memory.list()), 1)


class CLITests(unittest.TestCase):
    def test_demo_creates_no_files(self):
        with tempfile.TemporaryDirectory() as folder:
            env = {**os.environ, "PYTHONPATH": str(Path(__file__).resolve().parents[1])}
            result = subprocess.run(
                [sys.executable, "-m", "thunderhead", "--persona", "newton", "--prompt", "Time"],
                cwd=folder, env=env, capture_output=True, text=True, timeout=10,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("Offline demo", result.stdout)
            self.assertEqual(list(Path(folder).iterdir()), [])

    def test_cli_explicit_memory_only(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "notes.sqlite"
            result = subprocess.run(
                [sys.executable, "-m", "thunderhead", "--memory", str(path)],
                input="Do not save this\n/remember fiction A made-up character\n/quit\n",
                capture_output=True, text=True, timeout=10,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            with MemoryStore(path) as memory:
                self.assertEqual([n.text for n in memory.list()], ["A made-up character"])


if __name__ == "__main__":
    unittest.main()
