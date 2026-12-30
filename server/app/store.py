"""All the database code. To leave Firestore, replace only this file."""
import hashlib
import json
import random
import threading
import time
from dataclasses import dataclass
from datetime import datetime, timedelta

from google.api_core.exceptions import Aborted, AlreadyExists, FailedPrecondition, NotFound
from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter
from google.oauth2.service_account import Credentials

STORIES, FEWEST = 5, 3  # in a normal day, and in a short one
CHOICES, MOST_TALES = 5, 3  # in one picture story, and stories in one day
PERFECT = 80  # the fewest points for a story with all six events in order
WAIT = 3  # seconds, for one database call
TRIES = 8
REMEMBER = 10  # seconds. Many players looking at once cost one read.

UNUSED, LONGEST = timedelta(days=90), timedelta(days=365)


@dataclass(frozen=True)
class Session:
    id: str
    player: str


def _alive(session: dict | None, now: datetime) -> bool:
    return bool(session) and now < session["ends"] and now - session["used"] < UNUSED


def _wait(turn: int) -> None:
    """A little longer each time, and random, so two phones don't meet again."""
    time.sleep(random.uniform(0.01, 0.05) * 1.6**turn)


def _session_id(token: str) -> str:
    # The token is 256 random bits, so one fast hash is enough.
    return hashlib.sha256(token.encode()).hexdigest()


def key_from(text: str) -> Credentials | None:
    """The database key, from the host's private settings. Its own words never go into an error or a log."""
    if not text:
        return None  # Google's hosts and the local copy need no key
    try:
        return Credentials.from_service_account_info(json.loads(text))
    except Exception:
        raise ValueError("FIRESTORE_KEY is not a Google service account key") from None


class Store:
    def __init__(self, project: str | None = None, key: Credentials | None = None):
        self.db = firestore.Client(project=project or (key.project_id if key else None), credentials=key)
        self._lock, self._seen = threading.Lock(), {}
        self.writes = 0  # since this server started. Firestore's free plan has a daily limit.

    def _wrote(self, many: int) -> None:
        with self._lock:
            self.writes += many

    def add_play(self, date: str, id: str, scores: list[int]) -> dict:
        """Saves one play and counts it, together or not at all. The same id again changes nothing."""
        self._once(lambda: self._save(date, id, scores))
        return self._read(date)

    def add_picks(self, date: str, id: str, picks: list[list[int]]) -> dict:
        """The same for the picture stories: one more for each answer that was picked."""
        one = firestore.Increment(1)
        day = {"players": one}
        chose = {f"{s}-{m}-{pick}": one for s, story in enumerate(picks) for m, pick in enumerate(story) if pick >= 0}
        if chose:
            day["chose"] = chose
        self._once(lambda: self._count(date, id, f"tale-{date}", day))
        return self._read_chosen(date)

    def _once(self, save) -> None:
        for turn in range(TRIES):
            try:
                save()
                break
            except AlreadyExists:
                break
            except Aborted:  # someone else was writing the same record. Nothing was saved, so trying again is safe.
                if turn == TRIES - 1:
                    raise
                _wait(turn)

    def _count(self, date: str, id: str, name: str, day: dict) -> None:
        both = self.db.batch()
        both.create(self.db.collection("plays").document(f"{date}_{id}"), {"date": date})  # no scores: with a player's own days, they would show whose play it is
        both.set(self.db.collection("days").document(name), day, merge=True)
        both.commit(timeout=WAIT)
        self._wrote(2)

    def _save(self, date: str, id: str, scores: list[int]) -> None:
        one = firestore.Increment(1)
        day = {"players": one, "totals": {str(sum(scores)): one}}
        perfect = {str(i): one for i, points in enumerate(scores) if points >= PERFECT}
        if perfect:  # an empty map would replace everyone's counts with nothing
            day["perfect"] = perfect
        self._count(date, id, date, day)

    def chosen(self, date: str) -> dict:
        when, counts = self._seen.get(f"tale-{date}", (0, None))
        return counts if counts and time.monotonic() - when < REMEMBER else self._read_chosen(date)

    def _read_chosen(self, date: str) -> dict:
        day = self.db.collection("days").document(f"tale-{date}").get(timeout=WAIT).to_dict() or {}
        chose = day.get("chose", {})
        stories = max([0, *(int(k.split("-")[0]) + 1 for k in chose)])
        counts = {"date": date, "players": day.get("players", 0), "chose": [[[chose.get(f"{s}-{m}-{i}", 0) for i in (0, 1)] for m in range(CHOICES)] for s in range(stories)]}
        return self._remember(f"tale-{date}", counts)

    def counts(self, date: str) -> dict:
        when, counts = self._seen.get(date, (0, None))
        return counts if counts and time.monotonic() - when < REMEMBER else self._read(date)

    def _read(self, date: str) -> dict:
        day = self.db.collection("days").document(date).get(timeout=WAIT).to_dict() or {}
        perfect = day.get("perfect", {})
        counts = {
            "date": date,
            "players": day.get("players", 0),
            "totals": day.get("totals", {}),
            # As long as the day needs. A page from before 5 stories expects 3, and the days it plays have 3.
            "perfect": [perfect.get(str(i), 0) for i in range(max([FEWEST, *(int(i) + 1 for i in perfect)]))],
        }
        return self._remember(date, counts)

    def _remember(self, name: str, counts: dict) -> dict:
        with self._lock:
            # Two reads can finish in the wrong order. Counts only grow, so the bigger one is newer.
            old = self._seen.get(name, (0, None))[1]
            if old and old["players"] > counts["players"]:
                counts = old
            self._seen = {d: kept for d, kept in self._seen.items() if time.monotonic() - kept[0] < REMEMBER}
            self._seen[name] = (time.monotonic(), counts)
        return counts

    # Logins. Only a hash of the token is saved, so reading the database doesn't let anyone in.

    def start_session(self, token: str, player: str, now: datetime) -> None:
        """One player, one login: the newest. Every older one ends here."""
        sessions = self.db.collection("sessions")
        sessions.document(_session_id(token)).create({"player": player, "began": now, "used": now, "ends": now + LONGEST}, timeout=WAIT)
        self._wrote(1)
        # Save first, look second. Of two sign-ins at the same moment, the later one to look sees both,
        # and both agree on which is newest, because the database gives the time.
        mine = list(sessions.where(filter=FieldFilter("player", "==", player)).stream(timeout=WAIT))
        newest = max(mine, key=lambda s: (s.create_time, s.id), default=None)
        batch = self.db.batch()
        for old in mine:
            if old.id != newest.id:
                batch.delete(old.reference)
        batch.commit(timeout=WAIT)

    def open_session(self, token: str, now: datetime) -> Session | None:
        saved = self.db.collection("sessions").document(_session_id(token)).get(timeout=WAIT)
        session = saved.to_dict()
        if not _alive(session, now):
            return None
        if now - session["used"] > timedelta(days=1):  # at most one extra write a day
            try:
                saved.reference.update({"used": now}, timeout=WAIT)
                self._wrote(1)
            except NotFound:  # signed out a moment ago
                return None
        return Session(saved.id, session["player"])

    def end_session(self, token: str) -> None:
        self.db.collection("sessions").document(_session_id(token)).delete(timeout=WAIT)

    # A signed-in player's days.

    def merge_days(self, session: Session, days: list[str], scores: dict, now: datetime) -> dict | None:
        """Joins these days with the saved ones. For the same date the first saved score stays.
        None when the login has ended, so a phone that is still sending can't bring deleted data back."""
        login = self.db.collection("sessions").document(session.id)
        player = self.db.collection("players").document(session.player)
        for turn in range(TRIES):
            if not _alive(login.get(timeout=WAIT).to_dict(), now):
                return None
            found = player.get(timeout=WAIT)
            saved = found.to_dict() or {}
            old_scores = json.loads(saved.get("scores", "{}"))
            joined = {"days": sorted({*saved.get("days", []), *days}), "scores": dict(sorted({**scores, **old_scores}.items()))}
            if joined == {"days": saved.get("days", []), "scores": old_scores}:
                return joined
            # Scores are kept as text: Firestore would build an index entry for every topic of every day.
            fresh = {"days": joined["days"], "scores": json.dumps(joined["scores"])}
            # No locks. It saves only if nobody changed the player since we read it, and only if the login still exists.
            batch = self.db.batch()
            batch.update(login, {"used": now})
            if found.exists:
                batch.update(player, fresh, option=self.db.write_option(last_update_time=found.update_time))
            else:
                batch.create(player, fresh)
            try:
                batch.commit(timeout=WAIT)
                self._wrote(2)
                return joined
            except NotFound:
                return None
            except (Aborted, AlreadyExists, FailedPrecondition):
                if turn == TRIES - 1:
                    raise
                _wait(turn)

    def delete_player(self, player: str) -> None:
        batch = self.db.batch()
        batch.delete(self.db.collection("players").document(player))
        for session in self.db.collection("sessions").where(filter=FieldFilter("player", "==", player)).stream(timeout=WAIT):
            batch.delete(session.reference)
        batch.commit(timeout=WAIT)
