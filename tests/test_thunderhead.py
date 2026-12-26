import json
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import URLError

import thunderhead


class FakeResponse:
    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self):
        return b'{"message":{"content":"Forward."}}'


class ThunderheadTests(unittest.TestCase):
    def test_identity(self):
        self.assertIn("Thunderhead", thunderhead.load_identity())

    def test_endpoint(self):
        self.assertEqual(thunderhead.endpoint("http://127.0.0.1:11434/"), "http://127.0.0.1:11434/api/chat")
        with self.assertRaises(ValueError):
            thunderhead.endpoint("file:///tmp/secret")

    def test_chat_payload(self):
        def fake_open(request, timeout):
            data = json.loads(request.data)
            self.assertEqual(data["model"], "test-model")
            self.assertEqual(data["messages"][0]["role"], "user")
            self.assertFalse(data["stream"])
            return FakeResponse()

        with patch("thunderhead.urlopen", side_effect=fake_open):
            answer = thunderhead.chat([{"role": "user", "content": "Hello"}], "test-model", "http://127.0.0.1:11434")
        self.assertEqual(answer, "Forward.")

    def test_connection_error_propagates(self):
        with patch("thunderhead.urlopen", side_effect=URLError("offline")):
            with self.assertRaises(URLError):
                thunderhead.chat([], "test", "http://127.0.0.1:11434")


if __name__ == "__main__":
    unittest.main()
