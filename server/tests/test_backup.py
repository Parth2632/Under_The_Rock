"""A saved copy must bring every streak back, and must never damage what is there now."""
import json

import pytest

import backup
from app.store import Store
from conftest import World, play_id

DAYS = "/api/v1/me/days"
TODAY = "2026-12-28"


def play(world, sub, scores):
    assert world.signed_in(sub).put(f"/api/v1/days/{TODAY}/plays/{play_id()}", json={"scores": scores}).status_code == 200


def busy_world():
    world = World()
    for sub, days in (("a", ["2026-12-26", "2026-12-27", TODAY]), ("b", [TODAY])):
        assert world.signed_in(sub).put(DAYS, json={"days": days, "scores": {TODAY: {"Fun": 70}}}).status_code == 200
    play(world, "c", [100, 100, 70, 100, 0, 100, 40])
    play(world, "b", [0] * 7)
    return world


def everything(store, *names):
    return {name: {d.id: d.to_dict() for d in store.db.collection(name).stream()} for name in names}


def test_a_lost_database_comes_back_and_the_player_finds_the_streak(tmp_path):
    world = busy_world()
    before, counts = everything(world.store, "days", "players"), world.visitor().get(f"/api/v1/days/{TODAY}").json()
    file = backup.save(world.store, tmp_path, world.now)

    fresh = World()  # an empty database, as after losing everything
    assert backup.restore(fresh.store, file) == {"days": 1, "players": 2}
    assert everything(fresh.store, "days", "players") == before
    assert fresh.visitor().get(f"/api/v1/days/{TODAY}").json() == counts
    back = fresh.signed_in("a").put(DAYS, json={"days": [], "scores": {}}).json()
    assert back == {"days": ["2026-12-26", "2026-12-27", TODAY], "scores": {TODAY: {"Fun": 70}}}


def test_the_copy_holds_no_logins(tmp_path):
    world = busy_world()
    logins = [s.id for s in world.store.db.collection("sessions").stream()]
    text = backup.save(world.store, tmp_path, world.now).read_text("utf8")
    assert len(logins) == 3 and not any(login in text for login in logins)
    assert set(json.loads(text)["data"]) == {"days", "players"}


def test_running_a_restore_again_after_it_stopped_halfway_finishes_it(tmp_path):
    world = busy_world()
    file, fresh = backup.save(world.store, tmp_path, world.now), World()
    backup.restore(fresh.store, file)
    before = everything(fresh.store, "days", "players")
    next(iter(fresh.store.db.collection("players").stream())).reference.delete()
    backup.restore(fresh.store, file)
    assert everything(fresh.store, "days", "players") == before


def test_a_database_with_newer_data_is_never_overwritten(tmp_path):
    world = busy_world()
    file = backup.save(world.store, tmp_path, world.now)
    play(world, "a", [100] * 7)
    before = everything(world.store, "days", "players")
    with pytest.raises(backup.Refused, match="newer or different"):
        backup.restore(world.store, file)
    assert everything(world.store, "days", "players") == before


@pytest.mark.parametrize("spoil", [
    lambda text: text[: len(text) // 2],
    lambda text: text.replace('"players": 2', '"players": 9'),
    lambda text: "{}",
    lambda text: "[]",
    lambda text: "",
])
def test_a_damaged_copy_is_refused_and_nothing_is_written(tmp_path, spoil):
    file = backup.save(busy_world().store, tmp_path, World().now)
    good = file.read_text("utf8")
    assert spoil(good) != good
    file.write_text(spoil(good), "utf8")
    fresh = World()
    with pytest.raises(backup.Refused, match="damaged"):
        backup.restore(fresh.store, file)
    assert everything(fresh.store, "days", "players") == {"days": {}, "players": {}}


def test_more_records_than_one_write_can_hold(tmp_path, monkeypatch):
    monkeypatch.setattr(backup, "AT_ONCE", 2)
    world = World()
    for i in range(5):
        world.store.db.collection("players").document(f"p{i}").set({"days": [TODAY], "scores": "{}"})
    assert backup.restore(World().store, backup.save(world.store, tmp_path, world.now)) == {"days": 0, "players": 5}


def test_an_empty_database_is_not_saved_as_a_good_copy(tmp_path):
    with pytest.raises(backup.Refused, match="empty"):
        backup.save(World().store, tmp_path, World().now)
    assert list(tmp_path.iterdir()) == []


def test_copies_older_than_30_days_are_removed_but_other_files_stay(tmp_path):
    world = busy_world()
    for name in ("under-the-rock-2026-11-27-1000.json", "under-the-rock-2026-11-29-1000.json", "notes.json", "under-the-rock-old.json"):
        (tmp_path / name).write_text("x")
    new = backup.save(world.store, tmp_path, world.now)
    assert {p.name for p in tmp_path.iterdir()} == {"under-the-rock-2026-11-29-1000.json", "notes.json", "under-the-rock-old.json", new.name}


def test_the_command_asks_for_the_project_name_and_hides_the_key(tmp_path, capsys):
    key = tmp_path / "key.json"
    key.write_text('{"private_key": "very-secret"}')
    assert backup.main(["save", "--key", str(key), "--project", "p", "--folder", str(tmp_path / "copies")]) == 1
    said = capsys.readouterr()
    assert "not a Google service account key" in said.out + said.err and "very-secret" not in said.out + said.err
