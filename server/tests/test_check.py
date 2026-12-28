import json

import pytest
from conftest import CLIENT_ID, World

DAY = {"date": "2026-12-28", "questions": [
    {"text": f"Name something in room {n}.", "hook": {"text": "A room was found."}, "accepted": [{"name": "Chair"}, {"name": "Old lamp"}]} for n in range(7)]}
URL = "/api/v1/check"


class FakeGroq:
    """Stands in for Groq. Each model can answer, fail or be out of free requests."""

    def __init__(self):
        self.asked, self.says, self.broken = [], {"counts": True, "same": "", "rare": False}, {}

    def __call__(self, url, headers, json, timeout):
        self.asked.append((json["model"], headers, json, timeout))
        return self.broken.get(json["model"]) or Reply(200, {"choices": [{"message": {"content": __import__("json").dumps(self.says)}}]})


class Reply:
    def __init__(self, status_code, data=None, headers=None):
        self.status_code, self.data, self.headers = status_code, data, headers or {}

    def json(self):
        return self.data


@pytest.fixture
def pages(tmp_path):
    (tmp_path / "index.html").write_text("game")
    (tmp_path / "days").mkdir()
    for name in ("2026-12-28", "backup"):
        (tmp_path / "days" / f"{name}.json").write_text(json.dumps(DAY), encoding="utf8")
    return str(tmp_path)


@pytest.fixture
def groq():
    return FakeGroq()


@pytest.fixture
def world(pages, groq):
    return World(groq=groq, pages=pages, groq_key="gsk_secret")


@pytest.fixture
def player(world):
    return world.signed_in()


def check(who, said="wooden stool", day="2026-12-28", question=0, **more):
    return who.post(URL, json={"day": day, "question": question, "said": said, **more})


def test_a_fair_answer_counts(player, groq):
    reply = check(player)
    assert reply.status_code == 200
    assert reply.json() == {"counts": True, "same": "", "category": "Uncommon"}
    sent = json.loads(groq.asked[0][2]["messages"][1]["content"])
    assert sent == {"news": "A room was found.", "question": "Name something in room 0.", "listed": ["Chair", "Old lamp"], "player": "wooden stool"}


def test_a_rare_one_is_rare_and_an_unfair_one_does_not_count(player, groq):
    groq.says = {"counts": True, "same": "", "rare": True}
    assert check(player, "a").json()["category"] == "Rare"
    groq.says = {"counts": False, "same": "", "rare": True}
    assert check(player, "b").json()["counts"] is False


def test_a_listed_answer_in_other_words_is_that_answer(player, groq):
    groq.says = {"counts": True, "same": "Old lamp", "rare": False}
    assert check(player, "purana lamp").json()["same"] == "Old lamp"
    groq.says = {"counts": True, "same": "<b>Hack</b>", "rare": False}  # only names from our own list are passed on
    assert check(player, "kursi").json()["same"] == ""


def test_the_same_answer_is_asked_once_for_everybody_also_after_a_restart(world, player, groq):
    first = check(player, "Wooden  Stool!").json()
    assert check(world.signed_in("other"), "wooden stool").json() == first
    world.restart()
    assert check(world.signed_in("third"), "WOODEN STOOL").json() == first
    assert len(groq.asked) == 1
    check(player, question=1)  # another question is another matter
    assert len(groq.asked) == 2


def test_the_words_a_player_typed_are_never_saved(world, player):
    check(player, "my secret stool")
    saved = [(d.id, d.to_dict()) for d in world.store.db.collection("verdicts").stream()]
    assert len(saved) == 1 and "secret" not in str(saved)


def test_groq_never_hears_who_is_asking(player, groq):
    check(player)
    assert player.headers["x-player"] not in str(groq.asked) and "10.0.0.1" not in str(groq.asked) and CLIENT_ID not in str(groq.asked)


def test_when_the_first_model_is_out_the_second_answers_and_the_first_rests(player, groq, world):
    groq.broken = {world.app.state.checker.models[0].name: Reply(429, headers={"retry-after": "600"})}
    assert check(player, "a").json()["counts"] and check(player, "b").json()["counts"]
    assert [a[0] for a in groq.asked] == [m.name for m in (*world.app.state.checker.models, world.app.state.checker.models[1])]


@pytest.mark.parametrize("bad", [Reply(500), Reply(200, {}), Reply(200, {"choices": [{"message": {"content": "sure!"}}]}), Reply(200, {"choices": [{"message": {"content": '{"counts":"yes"}'}}]})])
def test_when_nobody_can_say_the_game_is_told_so_and_nothing_is_saved(player, groq, world, bad):
    groq.broken = {m.name: bad for m in world.app.state.checker.models}
    assert check(player).status_code == 503
    groq.broken, world.app.state.checker.resting = {}, {}  # a minute later
    assert check(player).status_code == 200


def test_a_day_has_a_limit_for_everybody_and_saved_verdicts_still_work_after_it(world, groq, player):
    most = sum(m.a_day for m in world.app.state.checker.models)
    for m in world.app.state.checker.models:
        world.app.state.checker.used[m.name] = m.a_day - 1
    codes = [check(player, f"thing {i}").status_code for i in range(4)]
    assert codes == [200, 200, 503, 503] and most < 200
    assert check(player, "thing 0").status_code == 200


def test_one_player_cannot_use_up_everybodys_share(world, groq):
    player = world.signed_in()
    codes = []
    for i in range(40):
        if i % 8 == 0:
            world.now = world.now.replace(minute=world.now.minute + 1)
        codes.append(check(player, f"thing {i}").status_code)
    assert codes.count(200) == world.settings.checks_a_day == 25 and codes[-1] == 429
    assert check(world.signed_in("other"), "new thing").status_code == 200


def test_only_signed_in_players_may_ask(world, groq):
    assert check(world.visitor()).status_code == 401 and groq.asked == []


@pytest.mark.parametrize("change", [
    {"day": "2026-12-20"}, {"day": "../index"}, {"day": "2026-12-27"}, {"question": 7}, {"question": -1}, {"question": "0"},
    {"said": ""}, {"said": "!!"}, {"said": "a" * 41}, {"said": 5}, {"extra": 1},
])
def test_odd_requests_are_refused_and_never_reach_groq(player, groq, change):
    assert check(player, **change).status_code in (404, 422)
    assert groq.asked == []


def test_the_backup_day_can_be_checked_too(player):
    assert check(player, day="backup").status_code == 200


def test_a_question_about_facts_is_never_judged_by_ai(player, groq, pages):
    old = {"date": "2026-12-28", "questions": [{"text": "What is it?", "accepted": [{"name": "Petrol"}]}] * 7}
    with open(f"{pages}/days/backup.json", "w") as f:
        json.dump(old, f)
    assert check(player, day="backup").status_code == 404 and groq.asked == []


def test_without_a_key_the_game_goes_on_without_it(pages):
    world = World(pages=pages)
    assert check(world.signed_in()).status_code == 503


def test_the_key_stays_out_of_sight(world, player, groq, caplog):
    def broken(*_, **__):
        raise RuntimeError("gsk_secret")
    world.app.state.checker.post = broken
    reply = check(player)
    assert reply.status_code == 503 and "gsk_secret" not in reply.text + caplog.text + repr(world.settings)
