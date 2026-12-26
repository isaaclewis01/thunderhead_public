"""Orchestration module. No tool execution, autonomous actions, or automatic memory."""
from .models import Backend, Message, GenerationRequest
from .personas import COUNCIL, PERSONAS


class Council:
    def __init__(self, backend: Backend, history_turns: int = 8):
        if not 0 <= history_turns <= 100:
            raise ValueError("history_turns must be between 0 and 100")
        self.backend = backend
        self.history_turns = history_turns
        self._history: dict[str, list[Message]] = {}

    def clear(self) -> None:
        self._history.clear()

    def ask(self, persona: str, question: str) -> str:
        if persona not in PERSONAS:
            raise ValueError(f"Unknown persona: {persona}")
        if not question.strip():
            raise ValueError("A question is required.")
        profile = PERSONAS[persona]
        history = self._history.get(persona, [])
        user = Message("user", question.strip())
        request = GenerationRequest(profile.name, profile.method, (
            Message("system", profile.system_prompt()), *history, user,
        ))
        reply = self.backend.generate(request)
        if self.history_turns:
            self._history[persona] = [*history, user, Message("assistant", reply)][-2*self.history_turns:]
        return reply

    def roundtable(self, question: str) -> list[tuple[str, str]]:
        """Independent responses; no persona can execute another persona's output."""
        return [(PERSONAS[key].name, self.ask(key, question)) for key in COUNCIL]
