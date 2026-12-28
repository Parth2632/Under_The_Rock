"""Judges an answer that isn't on the list, with Groq's free plan. The game works the same when this can't answer."""
import hashlib
import json
import logging
import re
import threading
import time
import unicodedata
from dataclasses import dataclass
from pathlib import Path

import requests

log = logging.getLogger("under-the-rock")
URL = "https://api.groq.com/openai/v1/chat/completions"
RULES = (Path(__file__).parent / "judge.md").read_text(encoding="utf8")
LONGEST_ANSWER = 40
REST = 60  # seconds without a model that failed
KEEP = 5000  # verdicts in memory
SCHEMA = {
    "type": "object", "additionalProperties": False, "required": ["counts", "same", "rare"],
    "properties": {"counts": {"type": "boolean"}, "same": {"type": "string"}, "rare": {"type": "boolean"}},
}


@dataclass(frozen=True)
class Model:
    name: str
    effort: str
    a_day: int  # our own cap. Groq's free plan gave each model 100 requests a day on 28 December 2026, and making a day needs some of them
    patience: float  # seconds


MODELS = (Model("qwen/qwen3.8-27b", "none", 70, 2.5), Model("openai/gpt-oss-20b", "low", 60, 2))  # judged 49 of 50 and 45 of 51 answers in tests/data/known_answers.json right on 28 December 2026


def tidy(said: str) -> str:
    """Small letters and single spaces, so "Wooden  stool!" and "wooden stool" are one answer."""
    text = unicodedata.normalize("NFC", said).lower().replace("'", "").replace("’", "")
    return " ".join("".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in text).split())


class Checker:
    def __init__(self, key: str, folder: str, store, clock, post=None):
        self.key, self.folder, self.store, self.clock = key, folder, store, clock
        self.post, self.models = post or requests.post, MODELS
        self.used, self.resting = {}, {}
        self._day, self._seen, self._lock = clock().date(), {}, threading.Lock()

    def question(self, day: str, n: int) -> dict | None:
        """From the same files the players get, so what a player sends is never taken as a question."""
        if not self.folder or not re.fullmatch(r"backup|\d{4}-\d\d-\d\d", day, re.ASCII):
            return None
        try:
            found = json.loads((Path(self.folder) / "days" / f"{day}.json").read_text(encoding="utf8"))["questions"][n]
        except (OSError, ValueError, KeyError, IndexError):
            return None
        # A question about facts needs a source, not an opinion.
        return found if found.get("hook") else None

    def check(self, question: dict, said: str) -> dict | None:
        """The verdict, or None when nobody can say."""
        text = tidy(said)
        # Only a fingerprint of the answer is saved, never the words.
        id = hashlib.sha256(f"{question['text']}\n{text}".encode()).hexdigest()
        verdict = self._seen.get(id) or self.store.verdict(id)
        if not verdict:
            verdict = self._ask(question, text)
            if not verdict:
                return None
            self.store.save_verdict(id, verdict)
        with self._lock:
            if len(self._seen) >= KEEP:
                self._seen.clear()
            self._seen[id] = verdict
        return verdict

    def _may_use(self, model: Model) -> bool:
        today = self.clock().date()
        with self._lock:
            if today != self._day:
                self._day, self.used = today, {}
            if self.used.get(model.name, 0) >= model.a_day or time.monotonic() < self.resting.get(model.name, 0):
                return False
            self.used[model.name] = self.used.get(model.name, 0) + 1
            return True

    def _ask(self, question: dict, said: str) -> dict | None:
        if not self.key:
            return None
        listed = [a["name"] for a in question["accepted"]]
        packet = {"news": question["hook"]["text"], "question": question["text"], "listed": listed, "player": said}
        for model in self.models:
            if not self._may_use(model):
                continue
            rest = REST
            try:
                reply = self.post(URL, headers={"authorization": f"Bearer {self.key}", "user-agent": "game-server"}, timeout=model.patience, json={
                    "model": model.name, "temperature": 0, "max_completion_tokens": 500, "reasoning_effort": model.effort,
                    "response_format": {"type": "json_schema", "json_schema": {"name": "verdict", "strict": True, "schema": SCHEMA}},
                    "messages": [{"role": "system", "content": RULES}, {"role": "user", "content": json.dumps(packet, ensure_ascii=False)}],
                })
                if reply.status_code == 200:
                    says = json.loads(reply.json()["choices"][0]["message"]["content"])
                    if isinstance(says["counts"], bool) and isinstance(says["rare"], bool):
                        return {"counts": says["counts"], "same": says["same"] if says["same"] in listed else "", "category": "Rare" if says["rare"] else "Uncommon"}
                    rest = 0
                elif reply.status_code == 429:
                    wait = reply.headers.get("retry-after", "")
                    rest = int(wait) if wait.isdigit() else REST
                log.warning("judge %s status %s", model.name, reply.status_code)
            except Exception as problem:  # only the kind: its words could hold the key or the answer
                log.warning("judge %s %s", model.name, type(problem).__name__)
                rest = 0 if isinstance(problem, (KeyError, IndexError, TypeError, ValueError)) else REST
            with self._lock:
                self.resting[model.name] = time.monotonic() + rest
        return None
