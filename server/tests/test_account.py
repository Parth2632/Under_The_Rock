import re
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from pathlib import Path

import pytest
from conftest import STRANGER

ME, SESSION = "/api/v1/me/days", "/api/v1/session"
DAY = {"Fun": 100, "India": 70, "World": 0}
NONE = {"days": [], "scores": {}}


def sync(visitor, days=(), scores=None):
    return visitor.put(ME, json={"days": list(days), "scores": scores or {}})


def cookie(reply):
    return re.search(r"__session=([^;]*)", reply.headers["set-cookie"])[1]


# Signing in

def test_a_real_google_login_gives_a_safe_cookie(world, visitor):
    reply = visitor.post(SESSION, json={"credential": world.google_token()})
    assert reply.status_code == 200 and list(reply.json()) == ["player"]
    parts = {p.strip().lower() for p in reply.headers["set-cookie"].split(";")[1:]}
    assert {"httponly", "secure", "samesite=lax", "path=/api", "max-age=31536000"} == parts
    assert len(cookie(reply)) >= 43  # 256 random bits


@pytest.mark.parametrize("change", [
    {"aud": "another-app"}, {"iss": "https://evil.test"}, {"exp": 1_700_000_000}, {"iat": 1_700_000_000}, {"sub": ""}, {"sub": None}, {"sub": 5},
])
def test_a_google_login_for_someone_else_or_too_old_is_refused(world, visitor, change):
    reply = visitor.post(SESSION, json={"credential": world.google_token(**change)})
    assert reply.status_code == 401 and "set-cookie" not in reply.headers


def test_a_login_signed_by_anyone_but_google_is_refused(world, visitor):
    assert visitor.post(SESSION, json={"credential": world.google_token(signer=STRANGER)}).status_code == 401


def test_a_login_with_no_signature_is_refused(world, visitor):
    head, body, _ = world.google_token().split(".")
    none = "eyJhbGciOiJub25lIiwia2lkIjoia2V5LTEifQ"  # {"alg":"none","kid":"key-1"}
    for token in (f"{head}.{body}.", f"{none}.{body}.", "a.b.c", "x", "é.é.é"):
        assert visitor.post(SESSION, json={"credential": token}).status_code == 401


def test_when_googles_keys_cannot_be_read_sign_in_waits_and_never_guesses(world, visitor):
    world.google.down = True
    assert visitor.post(SESSION, json={"credential": world.google_token()}).status_code == 503


def test_googles_keys_are_fetched_once_and_again_when_they_run_out(world):
    world.signed_in("a", ip="1"); world.signed_in("b", ip="2")
    assert world.google.calls == 1
    world.now += timedelta(hours=2)
    world.signed_in("c", ip="3")
    assert world.google.calls == 2


def test_sign_in_has_its_own_smaller_limit(world, visitor):
    codes = [visitor.post(SESSION, json={"credential": "x"}).status_code for _ in range(11)]
    assert codes == [401] * 10 + [429]


# Staying signed in

def test_without_a_real_cookie_nothing_private_opens(world, visitor):
    for value in (None, "", "x", "a" * 43, "../plays", "a" * 5000):
        headers = {"cookie": f"__session={value}"} if value is not None else {}
        assert visitor.put(ME, json=NONE, headers=headers).status_code == 401
        assert visitor.request("DELETE", "/api/v1/me", headers=headers).status_code == 401


def test_a_login_ends_after_90_unused_days(world):
    visitor = world.signed_in()
    world.now += timedelta(days=89)
    assert sync(visitor).status_code == 200  # used, so the 90 days start again
    world.now += timedelta(days=89)
    assert sync(visitor).status_code == 200
    world.now += timedelta(days=91)
    assert sync(visitor).status_code == 401


def test_a_login_ends_after_a_year_even_when_used(world):
    visitor = world.signed_in()
    for _ in range(6):
        world.now += timedelta(days=60)
        assert sync(visitor).status_code == 200
    world.now += timedelta(days=6)
    assert sync(visitor).status_code == 401


def test_signing_out_ends_the_login_on_the_server_too(world):
    visitor = world.signed_in()
    stolen = dict(visitor.cookies)
    reply = visitor.delete(SESSION)
    assert reply.status_code == 204 and "max-age=0" in reply.headers["set-cookie"].lower()
    copy = world.visitor()
    copy.cookies.update(stolen)
    assert sync(copy).status_code == 401
    assert visitor.delete(SESSION).status_code == 204  # twice is fine


def test_signing_in_again_replaces_the_old_login(world):
    visitor = world.signed_in()
    old = world.visitor()
    old.cookies.update(dict(visitor.cookies))
    assert visitor.post(SESSION, json={"credential": world.google_token()}).status_code == 200
    assert sync(visitor).status_code == 200
    assert sync(old).status_code == 401


def test_signing_in_on_another_device_ends_the_first_one(world):
    phone = world.signed_in(ip="1")
    assert sync(phone).status_code == 200
    laptop = world.signed_in(ip="2")
    assert sync(phone).status_code == 401 and sync(laptop).status_code == 200
    assert send_play(phone).status_code == 401 and send_play(laptop).status_code == 200
    phone = world.signed_in(ip="1")  # and back again
    assert sync(laptop).status_code == 401 and sync(phone).status_code == 200


def test_another_players_sign_in_ends_nothing(world):
    a, b = world.signed_in("player-a", ip="1"), world.signed_in("player-b", ip="2")
    assert sync(a).status_code == sync(b).status_code == 200


def test_many_devices_at_the_same_moment_leave_exactly_one(world):
    for _ in range(4):
        with ThreadPoolExecutor(6) as pool:
            devices = list(pool.map(lambda i: world.signed_in(ip=str(i)), range(6)))
        assert sorted(sync(d).status_code for d in devices) == [200] + [401] * 5
        assert len(list(world.store.db.collection("sessions").stream())) == 1
        world.now += timedelta(minutes=1)


def test_a_refused_sign_in_does_not_end_the_real_one(world):
    phone = world.signed_in()
    assert world.visitor(ip="9").post(SESSION, json={"credential": world.google_token(aud="x")}).status_code == 401
    assert sync(phone).status_code == 200


# Scores for the crowd need a login too

def send_play(visitor, id="a" * 32):
    return visitor.put(f"/api/v1/days/2026-12-28/plays/{id}", json={"scores": [100] * 3})


def test_a_score_without_a_login_is_refused_and_not_counted(world, visitor):
    assert send_play(visitor).status_code == 401
    for value in ("", "x", "a" * 43):
        assert visitor.put(f"/api/v1/days/2026-12-28/plays/{'b' * 32}", json={"scores": [100] * 3}, headers={"cookie": f"__session={value}"}).status_code == 401
    assert visitor.get("/api/v1/days/2026-12-28").json()["players"] == 0  # looking stays open to all


def test_one_login_cannot_flood_the_crowd(world):
    visitor = world.signed_in()
    codes = [send_play(visitor, f"{i:032x}").status_code for i in range(31)]
    assert codes == [200] * 30 + [429]
    assert world.visitor(ip="9").get("/api/v1/days/2026-12-28").json()["players"] == 1


# Keeping days

def test_days_from_two_phones_are_joined(world):
    sync(world.signed_in(ip="1"), ["2026-12-26", "2026-12-28"], {"2026-12-26": DAY})
    tablet = world.signed_in(ip="2")
    reply = sync(tablet, ["2026-12-27", "2026-12-28"], {"2026-12-27": DAY})
    assert reply.json() == {"days": ["2026-12-26", "2026-12-27", "2026-12-28"], "scores": {"2026-12-26": DAY, "2026-12-27": DAY}}
    assert sync(world.signed_in(ip="1")).json() == reply.json()


def test_the_first_saved_score_of_a_day_stays(world):
    visitor = world.signed_in()
    sync(visitor, scores={"2026-12-28": {"Fun": 40}})
    assert sync(visitor, scores={"2026-12-28": {"Fun": 100}}).json()["scores"] == {"2026-12-28": {"Fun": 40}}


def test_tabs_at_the_same_moment_lose_nothing(world):
    world.now += timedelta(days=5)
    tab = world.signed_in()
    dates = [f"2026-12-{26 + i}" for i in range(6)]
    began = time.monotonic()
    with ThreadPoolExecutor(6) as pool:
        codes = list(pool.map(lambda i: sync(tab, [dates[i]]).status_code, range(6)))
    assert codes == [200] * 6 and time.monotonic() - began < 3
    assert sync(tab).json()["days"] == dates


def test_one_player_never_sees_or_changes_another(world):
    a, b = world.signed_in("player-a", ip="1"), world.signed_in("player-b", ip="2")
    sync(a, ["2026-12-26"], {"2026-12-26": DAY})
    assert sync(b).json() == NONE
    sync(b, ["2026-12-27"])
    assert b.request("DELETE", "/api/v1/me").status_code == 204
    assert sync(a).json() == {"days": ["2026-12-26"], "scores": {"2026-12-26": DAY}}


def test_a_page_opened_by_one_player_cannot_save_or_delete_as_the_next(world):
    a, b = world.signed_in("player-a", ip="1"), world.signed_in("player-b", ip="2")
    sync(b, ["2026-12-27"])
    # A's old tab: it still thinks it is A, but the browser now sends B's cookie.
    b.headers["x-player"], mine = a.headers["x-player"], b.headers["x-player"]
    assert sync(b, ["2026-12-26"]).status_code == 409
    assert b.request("DELETE", "/api/v1/me").status_code == 409
    del b.headers["x-player"]
    assert sync(b, ["2026-12-26"]).status_code == 409
    b.headers["x-player"] = mine
    assert sync(b).json()["days"] == ["2026-12-27"]


def test_the_tag_is_the_same_on_every_phone_and_gives_nothing_away(world):
    one, two, other = world.signed_in(ip="1"), world.signed_in(ip="2"), world.signed_in("player-b", ip="3")
    assert one.headers["x-player"] == two.headers["x-player"] != other.headers["x-player"]
    sync(two, ["2026-12-27"])
    kept = str([d.id for name in ("players", "sessions") for d in world.store.db.collection(name).stream()])
    assert one.headers["x-player"] not in kept and "player-a" not in one.headers["x-player"]


@pytest.mark.parametrize("extra", [{"player": "player-a"}, {"sub": "player-a"}, {"id": "x"}])
def test_naming_another_player_is_refused(world, extra):
    assert world.signed_in("player-b").put(ME, json={**NONE, **extra}).status_code == 422


@pytest.mark.parametrize("body", [
    {"days": ["2026-12-29"], "scores": {}}, {"days": ["2026-12-25"], "scores": {}}, {"days": ["2000-01-01"], "scores": {}},
    {"days": ["2026-13-01"], "scores": {}}, {"days": ["x"], "scores": {}}, {"days": [5], "scores": {}}, {"days": "2026-12-28", "scores": {}},
    {"days": [], "scores": {"2026-12-29": {}}}, {"days": [], "scores": {"2026-12-28": {"Gossip": 100}}},
    {"days": [], "scores": {"2026-12-28": {"Fun": 101}}}, {"days": [], "scores": {"2026-12-28": {"Fun": True}}},
    {"days": [], "scores": {"2026-12-28": []}}, {"days": ["2026-12-28"] * 101, "scores": {}}, {"days": []}, [],
])
def test_bad_days_are_refused_and_nothing_is_kept(world, body):
    visitor = world.signed_in()
    assert visitor.put(ME, json=body).status_code == 422
    assert sync(visitor).json() == NONE


def test_the_stories_match_the_game():
    from app.main import TOPICS
    from app.store import FEWEST, STORIES
    code = (Path(__file__).parents[2] / "src/day/types.ts").read_text(encoding="utf8")
    assert re.search(r"STORIES = (\d+)", code)[1] == str(STORIES)
    assert re.search(r"FEWEST = (\d+)", code)[1] == str(FEWEST)
    assert [t for t in TOPICS if t.startswith("Story ")] == [f"Story {i + 1}" for i in range(STORIES)]


# Deleting

def test_delete_removes_everything_and_signs_out(world):
    phone = world.signed_in(ip="1")
    sync(phone, ["2026-12-28"])
    assert phone.request("DELETE", "/api/v1/me").status_code == 204
    assert sync(phone).status_code == 401
    db = world.store.db
    assert not list(db.collection("players").stream()) and not list(db.collection("sessions").stream())
    assert sync(world.signed_in(ip="3")).json() == NONE


def test_a_phone_still_sending_cannot_bring_deleted_data_back(world):
    phone = world.signed_in()
    session = world.store.open_session(dict(phone.cookies)["__session"], world.now)
    phone.request("DELETE", "/api/v1/me")
    assert world.store.merge_days(session, ["2026-12-28"], {}, world.now) is None
    assert not list(world.store.db.collection("players").stream())


# What is kept

def test_the_database_holds_no_name_email_google_id_or_usable_login(world):
    visitor = world.signed_in("google-id-12345")
    sync(visitor, ["2026-12-28"], {"2026-12-28": DAY})
    token = dict(visitor.cookies)["__session"]
    kept = str([(d.id, d.to_dict()) for name in ("players", "sessions") for d in world.store.db.collection(name).stream()])
    for private in ("google-id-12345", "someone@example.com", "Some One", token):
        assert private not in kept


def test_scores_in_the_crowd_cannot_be_traced_to_a_player(world):
    visitor = world.signed_in()
    visitor.put("/api/v1/days/2026-12-28/plays/" + "a" * 32, json={"scores": [100] * 3})
    [play] = world.store.db.collection("plays").stream()
    # The same three scores in both places would give the player away, so a play keeps only its date.
    assert play.to_dict() == {"date": "2026-12-28"}
    [player] = {s.to_dict()["player"] for s in world.store.db.collection("sessions").stream()}
    assert player not in play.id  # without our secret, the record doesn't say whose it is
    assert visitor.get("/api/v1/days/2026-12-28").json()["totals"] == {"300": 1}


def test_nothing_private_is_logged(world, caplog):
    import logging
    with caplog.at_level(logging.INFO, logger="under-the-rock"):
        visitor = world.signed_in("google-id-12345", ip="203.0.113.9")
        sync(visitor, ["2026-12-28"])
        world.visitor().post(SESSION, json={"credential": world.google_token(aud="x")})
    assert "/api/v1/session 200" in caplog.text
    for private in ("google-id-12345", "someone@", "203.0.113.9", dict(visitor.cookies)["__session"], "eyJ"):
        assert private not in caplog.text


def test_a_different_secret_gives_a_different_player_key():
    from app.login import player_key
    assert player_key("a" * 32, "x") != player_key("b" * 32, "x") != player_key("b" * 32, "y")
    assert player_key("a" * 32, "x") == player_key("a" * 32, "x")


def test_story_scores_and_old_quiz_scores_are_both_kept(world):
    phone = world.signed_in()
    scores = {"2026-12-27": {"Fun": 70}, "2026-12-28": {"Story 1": 100, "Story 2": 20, "Story 3": 80}}
    assert phone.put("/api/v1/me/days", json={"days": list(scores), "scores": scores}).json()["scores"] == scores
    assert phone.put("/api/v1/me/days", json={"days": [], "scores": {"2026-12-28": {"Story 6": 100}}}).status_code == 422
