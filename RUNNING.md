# Run Thunderhead locally

## Requirements

- Python 3.10 or newer
- [Ollama](https://ollama.com/) installed and running
- A model available locally (default: `qwen3:4b`)

No Python packages need to be installed.

## Setup

```bash
git clone https://github.com/isaaclewis01/thunderhead_public.git
cd thunderhead_public
ollama pull qwen3:4b
python thunderhead.py
```

If your installation uses `python3`, substitute `python3` for `python`.

Set an alternative model or Ollama address if needed:

**PowerShell:**

```powershell
$env:THUNDERHEAD_MODEL = "qwen3:4b"
$env:OLLAMA_URL = "http://127.0.0.1:11434"
python thunderhead.py
```

**Linux/macOS:**

```bash
THUNDERHEAD_MODEL=qwen3:4b OLLAMA_URL=http://127.0.0.1:11434 python3 thunderhead.py
```

Commands: `/help`, `/reset`, `/exit`.

## Tests

```bash
python -m unittest discover -s tests -v
```

## Privacy and limitations

Messages are sent to the Ollama server you configure. The default address is localhost. If you point `OLLAMA_URL` at a remote server, that server receives your messages. This app does not write conversations to disk; Ollama or the host system may have their own logging. The assistant has no tools, web browsing, or persistent memory. Conversation history is held in process memory only.
