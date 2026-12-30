from concurrent.futures import ThreadPoolExecutor

import pytest

DAY = "/api/v1/tales/2026-12-28"
A, B = [1, 0, 1, 1, 0], [0, 0, 1, -1, 0]


def send(visitor, picks, day=DAY):
    return visitor.put(f"{day}/picks", json={"picks": picks})


def test_every_answer_is_counted(world):
    assert world.visitor().get(DAY).json() == {"date": "2026-12-28", "players": 0, "chose": []}
    send(world.signed_in("x"), [A, B])
    reply = send(world.signed_in("y"), [B, B])
    assert reply.json() == {"date": "2026-12-28", "players": 2, "chose": [
        [[1, 1], [2, 0], [0, 2], [0, 1], [2, 0]], [[2, 0], [2, 0], [0, 2], [0, 0], [2, 0]]]}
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


def test_picks_and_scores_are_counted_apart(world):
    visitor = world.signed_in()
    send(visitor, [A])
    assert visitor.put(f"/api/v1/days/2026-12-28/plays/{'a' * 32}", json={"scores": [100] * 3}).json()["players"] == 1
    assert visitor.get(DAY).json()["players"] == 1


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
