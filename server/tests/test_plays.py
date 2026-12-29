from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import pytest
from conftest import INDIA, play_id

from app.main import create_app

TODAY = "/api/v1/days/2026-12-28"
ALL, MIXED = [100] * 3, [80, 40, 0]


@pytest.fixture
def visitor(world):
    """Only a signed-in player can send a score."""
    return world.signed_in()


def send(visitor, scores=ALL, id=None, day=TODAY):
    return visitor.put(f"{day}/plays/{id or play_id()}", json={"scores": scores})


def test_a_day_nobody_played_is_empty(visitor):
    reply = visitor.get(TODAY)
    assert reply.status_code == 200
    assert reply.json() == {"date": "2026-12-28", "players": 0, "totals": {}, "perfect": [0] * 3}


def test_scores_are_counted_by_total_and_by_perfect_story(world, visitor):
    send(world.signed_in("x"), ALL)
    send(world.signed_in("y"), ALL)
    reply = send(visitor, MIXED)
    assert reply.status_code == 200
    assert reply.json() == {"date": "2026-12-28", "players": 3, "totals": {"300": 2, "120": 1}, "perfect": [3, 2, 2]}
    assert visitor.get(TODAY).json() == reply.json()


def test_a_score_of_zero_is_a_player_too(visitor):
    assert send(visitor, [0] * 3).json() == {"date": "2026-12-28", "players": 1, "totals": {"0": 1}, "perfect": [0] * 3}


def test_sending_the_same_play_again_changes_nothing(visitor):
    id = play_id()
    first = send(visitor, ALL, id).json()
    assert send(visitor, ALL, id).json() == first
    assert send(visitor, [0] * 3, id).json() == first


def test_the_same_play_sent_many_times_at_once_counts_once(world, visitor):
    id = play_id()
    with ThreadPoolExecutor(8) as pool:
        codes = list(pool.map(lambda _: send(visitor, ALL, id).status_code, range(8)))
    assert codes == [200] * 8
    assert visitor.get(TODAY).json()["players"] == 1


def test_one_player_counts_once_a_day_whatever_they_send(world, visitor):
    first = send(visitor, MIXED).json()
    assert first["players"] == 1
    phone = world.signed_in(ip="10.0.0.2")  # the same account, signed in again
    for player in (phone, phone, phone):
        reply = send(player, ALL)  # a new play id every time
        assert reply.status_code == 200 and reply.json() == first
    assert send(world.signed_in("someone-else"), ALL).json()["players"] == 2


def test_one_player_sending_at_the_same_moment_counts_once(visitor):
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(lambda _: send(visitor), range(20)))
    assert visitor.get(TODAY).json()["players"] == 1


def test_a_restarted_server_still_counts_a_player_once(world, visitor):
    send(visitor)
    world.app = create_app(world.settings, world.store, clock=lambda: world.now, google=world.google)
    assert send(world.signed_in(ip="10.0.0.2")).json()["players"] == 1


def test_a_deleted_and_returning_player_does_not_count_again(world, visitor):
    send(visitor)
    assert visitor.delete("/api/v1/me").status_code == 204
    assert send(world.signed_in(ip="10.0.0.2")).json()["players"] == 1


def test_players_at_the_same_moment_are_all_counted(world, visitor):
    crowd = [world.signed_in(f"player-{i}", ip=f"10.0.0.{i}") for i in range(30)]
    with ThreadPoolExecutor(10) as pool:
        codes = list(pool.map(lambda i: send(crowd[i]).status_code, range(30)))
    assert codes == [200] * 30
    assert visitor.get(TODAY).json()["players"] == 30


def test_days_are_counted_apart(visitor):
    send(visitor)
    assert send(visitor, day="/api/v1/days/2026-12-27").json()["players"] == 1


def test_only_today_and_yesterday_in_india_are_open(world, visitor):
    for day in ("2026-12-26", "2026-12-29", "2000-01-01"):
        assert send(visitor, day=f"/api/v1/days/{day}").status_code == 404
        assert visitor.get(f"/api/v1/days/{day}").status_code == 404
    world.now = datetime(2026, 12, 29, 0, 1, tzinfo=INDIA)  # still 28 December in London
    assert send(visitor, day="/api/v1/days/2026-12-29").status_code == 200


@pytest.mark.parametrize("day", ["2026-02-30", "2026-1-2", "today", "20261228", "2026-W53-1", "２０２６-12-28"])
def test_a_date_that_is_not_real_is_refused(visitor, day):
    assert send(visitor, day=f"/api/v1/days/{day}").status_code in (404, 422)


@pytest.mark.parametrize("scores", [
    [100] * 2, [100] * 6, [100] * 7, [], [101] * 3, [-40] * 3, [50] * 3, [60] * 3, [70] * 3, ["100"] * 3, [100.0] * 3, [True] * 3, [None] * 3,
    "100", None, {"0": 100}, [[100]] * 3, [10**400] * 3,
])
def test_bad_scores_are_refused_and_not_counted(visitor, scores):
    assert send(visitor, scores).status_code == 422
    assert visitor.get(TODAY).json()["players"] == 0


@pytest.mark.parametrize("id", ["1", "g" * 32, "A" * 32, "a" * 33, "..", "a" * 31 + "%2F", "__x__"])
def test_a_play_id_must_be_32_random_looking_characters(visitor, id):
    assert send(visitor, id=id).status_code in (404, 405, 422)


def test_unknown_fields_are_refused(visitor):
    assert visitor.put(f"{TODAY}/plays/{play_id()}", json={"scores": ALL, "admin": True}).status_code == 422


def test_a_player_with_no_perfect_story_does_not_wipe_the_counts(world):
    world.store.add_play("2026-12-28", "a" * 32, [100, 0, 40])
    counts = world.store.add_play("2026-12-28", "b" * 32, [0] * 3)
    assert counts["players"] == 2 and counts["perfect"] == [1, 0, 0]


def test_a_day_of_five_stories_counts_all_five_and_a_day_of_three_stays_at_three(world):
    five = world.store.add_play("2026-12-30", "a" * 32, [100, 100, 100, 0, 100])
    assert five["totals"] == {"400": 1} and five["perfect"] == [1, 1, 1, 0, 1]
    assert world.store.add_play("2026-12-29", "b" * 32, [100] * 3)["perfect"] == [1, 1, 1]
