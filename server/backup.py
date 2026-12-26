"""Saves a copy of the database on this computer, and puts one back.

    uv run python backup.py save --project NAME --key KEY_FILE
    uv run python backup.py restore COPY_FILE --project NAME --key KEY_FILE

It keeps the day totals and the signed-in players' days. It leaves out logins, so everyone signs in again
after a restore, and the play numbers, so a play from that same day could be counted twice.

A copy is only useful with the same PLAYER_KEY. With another one, no player can be matched to their days.
"""
import argparse
import hashlib
import json
import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from google.api_core.exceptions import GoogleAPICallError, RetryError

from app.store import Store, key_from

KEPT = ("days", "players")
FOLDER = Path.home() / "under-the-rock-backups"  # outside the project, so Git can never pick it up
KEEP_FOR = timedelta(days=30)  # the privacy page promises this
AT_ONCE = 300  # records in one write
WAIT = 60  # seconds, for one database call
INDIA = timezone(timedelta(hours=5, minutes=30))


class Refused(Exception):
    pass


def _fingerprint(data: dict) -> str:
    return hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()


def _read(store: Store) -> dict:
    return {name: {d.id: d.to_dict() for d in store.db.collection(name).stream(timeout=WAIT)} for name in KEPT}


def save(store: Store, folder: Path, now: datetime) -> Path:
    data = _read(store)
    if not any(data.values()):
        raise Refused("The database is empty, so no copy was saved.")
    folder.mkdir(parents=True, exist_ok=True)
    file = folder / f"under-the-rock-{now:%Y-%m-%d-%H%M}.json"
    part = file.with_suffix(".part")  # a copy that stopped halfway never looks like a good one
    part.write_text(json.dumps({"saved": now.isoformat(), "fingerprint": _fingerprint(data), "data": data}), "utf8")
    _open(part)
    part.replace(file)
    for old in folder.iterdir():
        named = re.fullmatch(r"under-the-rock-(\d{4}-\d\d-\d\d)-\d{4}\.json", old.name)
        if named and now.date() - date.fromisoformat(named[1]) > KEEP_FOR:
            old.unlink()
    return file


def _open(file: Path) -> dict:
    try:
        copy = json.loads(file.read_text("utf8"))
        data = copy["data"]
        if set(data) == set(KEPT) and copy["fingerprint"] == _fingerprint(data):
            return data
    except (ValueError, KeyError, TypeError):
        pass
    raise Refused("That copy is damaged. Nothing was changed.")


def restore(store: Store, file: Path) -> dict:
    """Fills an empty database, or finishes a restore that stopped halfway. It never replaces anything."""
    data, now = _open(file), _read(store)
    if any(data[name].get(id) != record for name in KEPT for id, record in now[name].items()):
        raise Refused("The database has newer or different data. Nothing was changed.")
    missing = [(name, id, record) for name in KEPT for id, record in data[name].items() if id not in now[name]]
    for start in range(0, len(missing), AT_ONCE):
        batch = store.db.batch()
        for name, id, record in missing[start:start + AT_ONCE]:
            batch.create(store.db.collection(name).document(id), record)  # create fails if somebody just made it
        batch.commit(timeout=WAIT)
    if _read(store) != data:
        raise Refused("The database doesn't match the copy. Someone may be playing. Switch the server off and run this again.")
    return {name: len(data[name]) for name in KEPT}


def main(words: list[str]) -> int:
    ask = argparse.ArgumentParser(description="Saves or restores the game's database.")
    ask.add_argument("job", choices=["save", "restore"])
    ask.add_argument("copy", nargs="?", type=Path, help="the copy to put back")
    ask.add_argument("--project", required=True, help="the database's project, typed out so it can't be the wrong one")
    ask.add_argument("--key", required=True, type=Path, help="the service account's key file")
    ask.add_argument("--folder", type=Path, default=FOLDER)
    said = ask.parse_args(words)
    try:
        key = key_from(said.key.read_text("utf8"))
        if not key or key.project_id != said.project:
            raise Refused(f"That key is not for the project {said.project}. Nothing was changed.")
        store = Store(key=key)
        if said.job == "save":
            print("Saved", save(store, said.folder, datetime.now(INDIA)))
        elif said.copy:
            print("Restored", restore(store, said.copy))
        else:
            raise Refused("Say which copy to restore.")
    except (Refused, OSError, ValueError) as problem:
        print(problem, file=sys.stderr)
        return 1
    except (GoogleAPICallError, RetryError) as problem:
        print("The database didn't answer:", type(problem).__name__, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
