from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import pytest
from conftest import INDIA

DAY = "/api/v1/tales/2026-12-28"
A, B = [1, 0, 1, 1, 0], [0, 0, 1, -1, 0]


def send(visitor, picks, day=DAY, **more):
    return visitor.put(f"{day}/picks", json={"picks": picks, **more})


def test_every_answer_is_counted(world):
    assert world.visitor().get(DAY).json() == {"date": "2026-12-28", "players": 0, "chose": [], "right": []}
    send(world.signed_in("x"), [A, B])
    reply = send(world.signed_in("y"), [B, B])
    assert reply.json() == {"date": "2026-12-28", "players": 2, "chose": [
        [[1, 1], [2, 0], [0, 2], [0, 1], [2, 0]], [[2, 0], [2, 0], [0, 2], [0, 0], [2, 0]]], "right": []}
    assert world.visitor().get(DAY).json() == reply.json()


def test_one_player_counts_once_and_the_first_picks_stay(world):
    first = send(world.signed_in("x"), [A]).json()
    assert send(world.signed_in("x", ip="10.0.0.2"), [B]).json() == first
    world.restart()  # the server forgot, the database did not
    assert send(world.signed_in("x"), [B]).json() == first


def test_many_at_once_count_once(world):
    visitor = world.signed_in()
    with ThreadPoolExecutor(8) as pool:
        assert list(pool.map(lambda _: send(visitor, [A]).status_code, range(8))) == [200] * 8
    assert visitor.get(DAY).json()["players"] == 1


def test_players_at_the_same_moment_are_all_counted(world):
    crowd = [world.signed_in(f"player-{i}", ip=f"10.0.0.{i}") for i in range(30)]
    with ThreadPoolExecutor(10) as pool:
        assert list(pool.map(lambda i: send(crowd[i], [A]).status_code, range(30))) == [200] * 30
    counts = world.visitor().get(DAY).json()
    assert counts["players"] == 30 and counts["chose"] == [[[0, 30], [30, 0], [0, 30], [0, 30], [30, 0]]]


def test_a_deleted_and_returning_player_does_not_count_again(world):
    visitor = world.signed_in()
    send(visitor, [A])
    assert visitor.delete("/api/v1/me").status_code == 204
    assert send(world.signed_in(ip="10.0.0.2"), [A]).json()["players"] == 1


def test_days_are_counted_apart_and_only_today_and_yesterday_in_india_are_open(world):
    visitor = world.signed_in()
    send(visitor, [A])
    assert send(visitor, [A], "/api/v1/tales/2026-12-27").json()["players"] == 1
    for day in ("2026-12-26", "2026-12-29", "2000-01-01"):
        assert send(visitor, [A], f"/api/v1/tales/{day}").status_code == 404 and visitor.get(f"/api/v1/tales/{day}").status_code == 404
    world.now = datetime(2026, 12, 29, 0, 1, tzinfo=INDIA)  # still 28 December in London
    assert send(visitor, [A], "/api/v1/tales/2026-12-29").status_code == 200


@pytest.mark.parametrize("day", ["2026-02-30", "2026-1-2", "today", "20261228", "2026-W53-1", "２０２６-12-28"])
def test_a_date_that_is_not_real_is_refused(world, day):
    assert send(world.signed_in(), [A], f"/api/v1/tales/{day}").status_code in (404, 422)


def test_unknown_fields_are_refused(world):
    assert world.signed_in().put(f"{DAY}/picks", json={"picks": [A], "admin": True}).status_code == 422


def test_the_old_game_has_no_calls_left(world):
    visitor = world.signed_in()
    assert visitor.get("/api/v1/days/2026-12-28").status_code == 404
    assert visitor.put(f"/api/v1/days/2026-12-28/plays/{'a' * 32}", json={"scores": [100] * 3}).status_code == 404


def test_no_play_says_what_was_picked(world):
    send(world.signed_in(), [A])
    assert [d.to_dict() for d in world.store.db.collection("plays").stream()] == [{"date": "2026-12-28"}]


@pytest.mark.parametrize("picks", [[], [[0] * 4], [[0] * 6], [[2, 0, 0, 0, 0]], [[-2, 0, 0, 0, 0]], [[True, 0, 0, 0, 0]], [["0", 0, 0, 0, 0]], [[0.0, 0, 0, 0, 0]], [A] * 4, "x", None])
def test_only_real_picks_are_taken(world, picks):
    assert send(world.signed_in(), picks).status_code == 422
    assert world.visitor().get(DAY).json()["players"] == 0


def test_strangers_other_days_and_other_sites_are_refused(world):
    assert send(world.visitor(), [A]).status_code == 401
    assert send(world.signed_in(), [A], "/api/v1/tales/2026-12-30").status_code == 404
    assert send(world.signed_in(), [A], "/api/v1/tales/2026-12-26").status_code == 404
    visitor = world.signed_in()
    visitor.headers["origin"] = "https://elsewhere.test"
    assert send(visitor, [A]).status_code == 403


def test_the_graph_counts_how_many_got_each_score(world):
    send(world.signed_in("x"), [A, B], right=7)
    send(world.signed_in("x", ip="10.0.0.2"), [A, B], right=9)  # the same player again changes nothing
    send(world.signed_in("z"), [A, B])  # an older page sends no score
    counts = send(world.signed_in("y"), [B, B], right=0).json()
    assert counts["players"] == 3 and counts["right"] == [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]


@pytest.mark.parametrize("right", [-1, 5, 16, True, "3", 2.0])
def test_a_score_that_cannot_be_is_refused(world, right):
    assert send(world.signed_in(), [B], right=right).status_code == 422  # B has four answers and one timeout
    assert world.visitor().get(DAY).json()["players"] == 0
