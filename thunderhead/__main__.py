"""Run with python -m thunderhead from the repository root."""
from argparse import ArgumentParser
from contextlib import ExitStack
import sqlite3
import sys

from .config import load_config
from .council import Council
from .memory import MemoryStore
from .models import BackendError, DemoBackend, OllamaBackend
from .personas import PERSONAS


HELP = """
/personas                     List available personas
/persona NAME                 Select a persona
/council QUESTION             Ask the scientific council independently
/clear                        Clear all in-process conversation history
/remember NAMESPACE TEXT      Save an explicit note (memory must be enabled)
/notes [NAMESPACE]            Inspect stored notes
/edit ID TEXT                 Correct a stored note
/forget ID                    Delete a stored note
/export                       Print stored notes as JSON
/help                         Show commands
/quit                         End session
""".strip()


def memory_command(command, args, memory):
    if memory is None:
        print("Memory is disabled. Restart with --memory PATH to opt in.")
        return
    if command == "/remember":
        namespace, text = args.split(maxsplit=1)
        print(f"Saved note {memory.add(namespace, text)}.")
    elif command == "/notes":
        for n in memory.list(args or None):
            print(f"{n.id} [{n.namespace}] {n.text}")
    elif command == "/edit":
        note_id, text = args.split(maxsplit=1)
        print("Updated." if memory.edit(int(note_id), text) else "No matching note.")
    elif command == "/forget":
        print("Deleted." if memory.delete(int(args)) else "No matching note.")
    elif command == "/export":
        print(memory.export_json())


def main(argv=None) -> int:
    parser = ArgumentParser(description="Thunderhead local-first scientific council")
    parser.add_argument("--config", help="Explicit JSON config path (CLI settings override it)")
    parser.add_argument("--backend", choices=("demo", "ollama"))
    parser.add_argument("--model", help="Already-installed local Ollama model")
    parser.add_argument("--endpoint")
    parser.add_argument("--persona", choices=tuple(PERSONAS))
    parser.add_argument("--memory", metavar="PATH", help="Opt in to a local SQLite note database")
    parser.add_argument("--prompt", help="Ask one question and exit")
    parser.add_argument("--council", action="store_true", help="Ask all six scientific personas (with --prompt)")
    args = parser.parse_args(argv)
    if args.council and args.prompt is None:
        parser.error("--council requires --prompt")
    try:
        config = load_config(args.config, backend=args.backend, model=args.model, endpoint=args.endpoint, persona=args.persona)
        backend = DemoBackend() if config.backend == "demo" else OllamaBackend(config.model or "", config.endpoint)
        council = Council(backend)
        with ExitStack() as stack:
            memory = stack.enter_context(MemoryStore(args.memory)) if args.memory else None
            persona = config.persona
            if args.prompt is not None:
                if args.council:
                    for name, answer in council.roundtable(args.prompt):
                        print(f"{name}: {answer}")
                else:
                    print(council.ask(persona, args.prompt))
                return 0
            print("Thunderhead | " + ("offline demo (no inference)" if config.backend == "demo" else "local Ollama"))
            print(f"Memory: {'enabled (explicit notes only)' if memory else 'off'} | /help for commands")
            while True:
                try:
                    line = input(f"{persona}> ").strip()
                except (EOFError, KeyboardInterrupt):
                    print()
                    break
                if not line:
                    continue
                command, _, tail = line.partition(" ")
                tail = tail.strip()
                try:
                    if command == "/quit":
                        break
                    elif command == "/help":
                        print(HELP)
                    elif command == "/personas":
                        print(", ".join(PERSONAS))
                    elif command == "/persona":
                        if tail not in PERSONAS:
                            raise ValueError("Unknown persona. Use /personas.")
                        persona = tail
                    elif command == "/council":
                        for name, answer in council.roundtable(tail):
                            print(f"{name}: {answer}")
                    elif command == "/clear":
                        council.clear()
                        print("Conversation history cleared.")
                    elif command in ("/remember", "/notes", "/edit", "/forget", "/export"):
                        memory_command(command, tail, memory)
                    elif command.startswith("/"):
                        print("Unknown command. Use /help.")
                    else:
                        print(council.ask(persona, line))
                except (ValueError, BackendError, sqlite3.Error) as exc:
                    print(f"Error: {exc}", file=sys.stderr)
            return 0
    except (ValueError, BackendError, OSError, sqlite3.Error) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
