import json
import logging
from datetime import timedelta

import pytest
from conftest import World, play_id

from app.login import new_token

TODAY = "/api/v1/days/2026-12-28"
BODY = {"scores": [100] * 3}


@pytest.fixture
def player(world):
    return world.signed_in()


def url():
    return f"{TODAY}/plays/{play_id()}"


@pytest.mark.parametrize("origin", [None, "null", "https://evil.test", "http://game.test", "https://game.test.evil.test", "https://game.test/"])
def test_changes_from_any_other_site_are_refused(world, origin):
    assert world.visitor(origin=origin).put(url(), json=BODY).status_code == 403
    assert world.visitor().get(TODAY).json()["players"] == 0


def test_two_sender_addresses_in_one_call_are_refused(world):
    for pair in (["https://evil.test", "https://game.test"], ["https://game.test", "https://evil.test"]):
        visitor = world.visitor(origin=None)
        assert visitor.put(url(), json=BODY, headers=[("origin", o) for o in pair]).status_code == 403


def test_a_change_must_be_json(visitor):
    text = json.dumps(BODY)
    for kind in ("text/plain", "application/x-www-form-urlencoded", "multipart/form-data"):
        assert visitor.put(url(), content=text, headers={"content-type": kind}).status_code == 415
    assert visitor.put(url(), content=text).status_code == 415


def test_other_sites_get_no_permission_to_read(world):
    reply = world.visitor(origin="https://evil.test").get(TODAY)
    assert not [name for name in reply.headers if name.startswith("access-control-")]


def test_a_huge_body_is_refused_even_when_its_size_is_hidden(visitor):
    big = json.dumps({"scores": [100] * 3, "x": "a" * 20_000})
    json_only = {"content-type": "application/json"}
    assert visitor.put(url(), content=big, headers=json_only).status_code == 413
    assert visitor.put(url(), content=iter([big.encode()]), headers=json_only).status_code == 413


@pytest.mark.parametrize("text", ["", "{", "[]", "null", '{"scores": NaN}', "\x00", "[" * 5000])
def test_broken_json_is_refused_without_a_crash(player, text):
    assert player.put(url(), content=text.encode(), headers={"content-type": "application/json"}).status_code == 422


def test_errors_never_repeat_what_was_sent(player):
    reply = player.put(url(), json={"scores": ["my-secret-text"] * 3})
    assert reply.status_code == 422 and "my-secret-text" not in reply.text
    assert reply.json() == {"error": "That request isn't in the right shape."}


def test_one_visitor_sending_too_much_is_slowed_and_others_are_not(world):
    loud = world.visitor(ip="10.0.0.1")
    codes = [loud.get(TODAY).status_code for _ in range(301)]
    assert codes == [200] * 300 + [429]
    assert world.visitor(ip="10.0.0.2").get(TODAY).status_code == 200


def test_the_limit_opens_again_after_a_minute(world):
    loud = world.visitor()
    for _ in range(301):
        reply = loud.get(TODAY)
    assert reply.headers["retry-after"] == "60"
    world.now += timedelta(minutes=1)
    assert loud.get(TODAY).status_code == 200


def test_faking_the_forwarded_address_does_not_get_around_the_limit(world):
    # On Railway this header is not the visitor's address, so nothing in it may be believed.
    loud = world.visitor()
    codes = [loud.get(TODAY, headers={"x-forwarded-for": f"1.2.3.{i}"}).status_code for i in range(301)]
    assert codes == [200] * 300 + [429]


def test_two_visitor_addresses_in_one_call_are_not_believed(world):
    loud = world.visitor()
    del loud.headers["x-real-ip"]
    codes = [loud.get(TODAY, headers=[("x-real-ip", f"1.2.3.{i}"), ("x-real-ip", f"1.2.4.{i}")]).status_code for i in range(301)]
    assert codes == [200] * 300 + [429]


def test_one_home_with_many_long_addresses_is_one_visitor(world):
    # One phone or home owns billions of these, all with the same first half.
    codes = [world.visitor(ip=f"2001:db8:1:2::{i:x}").get(TODAY).status_code for i in range(301)]
    assert codes == [200] * 300 + [429]
    assert world.visitor(ip="2001:db8:1:3::1").get(TODAY).status_code == 200


def test_everyone_together_has_a_limit_too():
    world = World(per_minute_all=5)
    codes = [world.visitor(ip=f"10.0.0.{i}").get(TODAY).status_code for i in range(6)]
    assert codes == [200] * 5 + [429]


def test_a_class_on_one_wifi_can_all_get_in(world):
    # An office, a college or a mobile network can share one address.
    players = [world.signed_in(f"p{i}") for i in range(50)]
    for player in players:
        assert player.put("/api/v1/me/days", json={"days": [], "scores": {}}).status_code == 200
        assert player.get(TODAY).status_code == 200
    world.now += timedelta(minutes=9)
    assert {player.put(url(), json=BODY).status_code for player in players} == {200}
    assert world.visitor().get(TODAY).json()["players"] == 50


def test_one_google_account_cannot_sign_in_again_and_again(world):
    def try_it(sub, ip):
        return world.visitor(ip=ip).post("/api/v1/session", json={"credential": world.google_token(sub)}).status_code
    assert [try_it("a", f"10.0.1.{i}") for i in range(11)] == [200] * 10 + [429]  # a new address each time doesn't help
    assert try_it("b", "10.0.1.1") == 200


def test_made_up_logins_soon_stop_reaching_the_database(world, monkeypatch):
    looked, real = [], world.store.open_session
    monkeypatch.setattr(world.store, "open_session", lambda *a: looked.append(1) or real(*a))
    codes = [world.visitor().put(url(), json=BODY, headers={"cookie": f"__session={new_token()}"}).status_code for _ in range(40)]
    assert codes == [401] * 20 + [429] * 20 and len(looked) == 20
    assert world.signed_in("b", ip="10.0.0.2").put(url(), json=BODY).status_code == 200


def test_made_up_sign_outs_soon_stop_reaching_the_database(world, monkeypatch):
    ended = []
    monkeypatch.setattr(world.store, "end_session", lambda *a: ended.append(1))
    codes = [world.visitor().delete("/api/v1/session", headers={"cookie": f"__session={new_token()}"}).status_code for _ in range(30)]
    assert codes == [204] * 20 + [429] * 10 and len(ended) == 20


def test_when_the_free_writes_run_low_scores_stop_first_then_streaks_and_sign_in_last():
    # A new player costs 1 write to sign in, 2 for the score and 2 for the streak.
    world = World(writes_for_scores=10, writes_for_streaks=14)
    day = {"days": ["2026-12-28"], "scores": {}}
    def visit(sub):
        player = world.signed_in(sub)  # must always work
        return player.put(url(), json=BODY).status_code, player.put("/api/v1/me/days", json=day).status_code
    assert [visit(sub) for sub in "abcde"] == [(200, 200), (200, 200), (503, 200), (503, 503), (503, 503)]
    assert world.visitor().get(TODAY).json()["players"] == 2


def test_the_free_writes_come_back_when_googles_day_starts():
    # Midnight in California is 1:30 in the afternoon in India.
    world = World(writes_for_scores=2)
    player = world.signed_in()
    world.now = world.now.replace(hour=13, minute=29)
    assert player.put(url(), json=BODY).status_code == 503
    world.now = world.now.replace(minute=31)
    assert player.put(url(), json=BODY).status_code == 200


def test_the_database_writes_are_counted_right(world):
    player, day = world.signed_in(), {"days": ["2026-12-28"], "scores": {}}
    assert world.store.writes == 1
    player.put(url(), json=BODY)
    assert world.store.writes == 3
    player.put("/api/v1/me/days", json=day)
    assert world.store.writes == 5
    for _ in range(3):  # nothing new, so nothing is written
        player.put(url(), json=BODY); player.put("/api/v1/me/days", json=day)
    assert world.store.writes == 5


def test_one_player_cannot_use_up_the_days_scores_for_everyone(world):
    greedy = world.signed_in("a")
    assert [greedy.put(url(), json=BODY).status_code for _ in range(10)] == [200] * 10
    assert world.store.writes == 3
    assert world.signed_in("b").put(url(), json=BODY).status_code == 200
    assert world.visitor().get(TODAY).json()["players"] == 2


HEALTH = "/api/v1/health"


def test_the_health_address_says_yes_only_when_the_database_answers(world, visitor, monkeypatch):
    from google.api_core.exceptions import DeadlineExceeded
    reply = visitor.get(HEALTH)
    assert reply.status_code == 200 and reply.json() == {"ok": True}  # nothing about players
    assert visitor.head(HEALTH).status_code == 200  # some alert services ask this way
    def fail(*_, **__):
        raise DeadlineExceeded("x")
    monkeypatch.setattr(world.store, "_read", fail)
    world.store._seen.clear()
    assert visitor.get(HEALTH).status_code == 503 and visitor.head(HEALTH).status_code == 503


def test_asking_the_health_address_again_and_again_costs_one_read(world, visitor, monkeypatch):
    reads, real = [], world.store._read
    monkeypatch.setattr(world.store, "_read", lambda date: reads.append(1) or real(date))
    assert {visitor.get(HEALTH).status_code for _ in range(50)} == {200} and len(reads) == 1


def test_the_off_switch_answers_without_touching_the_database():
    world = World(off=True)
    world.store = None
    assert world.visitor().get(TODAY).status_code == 503
    assert world.visitor().put(url(), json=BODY).status_code == 503


def test_every_answer_has_the_safety_headers(visitor):
    for reply in (visitor.get(TODAY), visitor.get("/nothing"), visitor.put(url(), json={})):
        assert reply.headers["cache-control"] == "no-store"
        assert reply.headers["x-content-type-options"] == "nosniff"
        assert reply.headers["content-security-policy"] == "default-src 'none'; frame-ancestors 'none'"
        assert "server" not in reply.headers


def test_the_list_of_calls_is_not_published(visitor):
    for path in ("/docs", "/redoc", "/openapi.json", "/"):
        assert visitor.get(path).status_code == 404


def test_a_crash_says_little_and_logs_no_private_text(world, visitor, monkeypatch, caplog):
    def crash(*_):
        raise RuntimeError("secret-token-value")
    monkeypatch.setattr(world.store, "counts", crash)
    with caplog.at_level(logging.DEBUG):
        reply = visitor.get(TODAY)
    assert reply.status_code == 500 and reply.json() == {"error": "Something went wrong on our side."}
    assert "secret-token-value" not in caplog.text and "RuntimeError" in caplog.text


def test_a_slow_or_missing_database_is_a_503(world, visitor, monkeypatch):
    from google.api_core.exceptions import DeadlineExceeded, RetryError
    for problem in (DeadlineExceeded("x"), RetryError("x", None)):
        def fail(*_, problem=problem):
            raise problem
        monkeypatch.setattr(world.store, "counts", fail)
        assert visitor.get(TODAY).status_code == 503


@pytest.mark.parametrize("bad", [{"player_key": "short"}, {"player_key": ""}, {"origin": "http://game.test"}, {"origin": "https://game.test/"}, {"google_client_id": ""}])
def test_unsafe_settings_stop_the_server_from_starting(bad):
    with pytest.raises(ValueError):
        World(**bad)


