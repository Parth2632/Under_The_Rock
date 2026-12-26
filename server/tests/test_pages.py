"""The server also delivers the built game, so the game and its login share one address."""
import pytest

from app.settings import from_environment
from conftest import World


@pytest.fixture
def game(tmp_path):
    pages = tmp_path / "pages"
    (pages / "assets").mkdir(parents=True)
    (pages / "days").mkdir()
    (pages / "index.html").write_text("<title>Under the Rock</title>")
    (pages / "privacy.html").write_text("privacy")
    (pages / "assets" / "index-abc123.js").write_text("game()")
    (pages / "days" / "2026-12-28.json").write_text("{}")
    (tmp_path / "secret.txt").write_text("private")
    return pages


def test_the_game_is_delivered_with_safe_headers(game):
    visitor = World(pages=str(game)).visitor()
    for path, text in (("/", "Under the Rock"), ("/privacy.html", "privacy"), ("/assets/index-abc123.js", "game()"), ("/days/2026-12-28.json", "{}")):
        reply = visitor.get(path)
        assert reply.status_code == 200 and text in reply.text
        assert reply.headers["x-content-type-options"] == "nosniff"
        assert reply.headers["content-security-policy"] == "frame-ancestors 'none'"
        assert reply.headers["strict-transport-security"] == "max-age=31536000"
        # Google's sign-in window must be able to answer our page, and it needs to know our address.
        assert reply.headers["cross-origin-opener-policy"] == "same-origin-allow-popups"
        assert reply.headers["referrer-policy"] == "strict-origin-when-cross-origin"


def test_only_files_with_a_fingerprint_in_their_name_are_kept_for_long(game):
    visitor = World(pages=str(game)).visitor()
    assert visitor.get("/assets/index-abc123.js").headers["cache-control"] == "public, max-age=31536000, immutable"
    for path in ("/", "/days/2026-12-28.json", "/assets/gone.js", "/days/2026-12-29.json"):
        assert visitor.get(path).headers["cache-control"] == "no-cache"


@pytest.mark.parametrize("path", ["/../secret.txt", "/%2e%2e/secret.txt", "/..%2fsecret.txt", "/..%5csecret.txt", "/assets/../../secret.txt", "/%00", "/.env", "/nothing", "/assets"])
def test_nothing_outside_the_game_is_delivered(game, path):
    reply = World(pages=str(game)).visitor().get(path)
    assert reply.status_code == 404 and "private" not in reply.text


def test_pages_can_only_be_read(game):
    visitor = World(pages=str(game)).visitor()
    for method in ("POST", "PUT", "DELETE", "PATCH", "OPTIONS"):
        assert visitor.request(method, "/").status_code == 405
    assert visitor.head("/").status_code == 200


def test_the_calls_keep_their_own_strict_rules(game):
    visitor = World(pages=str(game)).visitor()
    for path in ("/api/v1/days/2026-12-28", "/api", "/api/nothing"):
        reply = visitor.get(path)
        assert reply.headers["content-security-policy"] == "default-src 'none'; frame-ancestors 'none'"
        assert reply.headers["cache-control"] == "no-store"
    assert World(pages=str(game)).visitor(origin="https://evil.test").put("/api/v1/days/2026-12-28/plays/" + "a" * 32, json={}).status_code == 403


def test_the_game_still_opens_when_the_server_is_off_or_busy(game):
    off = World(pages=str(game), off=True).visitor()
    assert off.get("/").status_code == 200 and off.get("/api/v1/days/2026-12-28").status_code == 503
    busy = World(pages=str(game), per_minute_visitor=1).visitor()
    assert [busy.get("/api/v1/days/2026-12-28").status_code for _ in range(2)] == [200, 429]
    assert busy.get("/").status_code == 200


def test_without_pages_it_answers_calls_only():
    assert World().visitor().get("/").status_code == 404


def test_a_missing_game_stops_the_server_from_starting(tmp_path):
    with pytest.raises(ValueError, match="PAGES"):
        World(pages=str(tmp_path / "gone"))


def test_a_broken_database_key_stops_the_start_and_is_never_shown(monkeypatch):
    from app.store import key_from
    for text in ("private-words", "{}", '{"type": "service_account", "private_key": "private-words"}'):
        with pytest.raises(ValueError, match="FIRESTORE_KEY") as problem:
            key_from(text)
        assert "private-words" not in str(problem.value) and problem.value.__cause__ is None and problem.value.__suppress_context__
    assert key_from("") is None
    monkeypatch.setenv("FIRESTORE_KEY", "private-words")
    for name, value in {"ORIGIN": "https://a.test", "GOOGLE_CLIENT_ID": "x", "PLAYER_KEY": "k" * 32}.items():
        monkeypatch.setenv(name, value)
    assert "private-words" not in repr(from_environment()) and "k" * 32 not in repr(from_environment())


@pytest.mark.parametrize("wanted, status", [("bytes=0-3", 206), ("bytes=9999-", 416), ("bytes=x", 400), ("nonsense", 400)])
def test_asking_for_part_of_a_file_keeps_the_safe_headers(game, wanted, status):
    reply = World(pages=str(game)).visitor().get("/privacy.html", headers={"range": wanted})
    assert reply.status_code == status and reply.headers["x-content-type-options"] == "nosniff"
    assert reply.headers["cache-control"] == "no-cache" and reply.headers["content-security-policy"] == "frame-ancestors 'none'"


@pytest.mark.parametrize("path", ["/assets/..%2findex.html", "/assets/%2e%2e/privacy.html"])
def test_a_detour_through_assets_is_not_kept_for_a_year(game, path):
    assert World(pages=str(game)).visitor().get(path).headers["cache-control"] == "no-cache"


@pytest.mark.parametrize("path", ["/a%7Cb", "/*", "/%3Cx%3E", "/" + "a" * 5000])
def test_names_no_file_can_have_are_just_not_found(game, path):
    reply = World(pages=str(game)).visitor().get(path)
    assert reply.status_code == 404 and reply.headers["x-content-type-options"] == "nosniff"
