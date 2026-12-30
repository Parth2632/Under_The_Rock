import hmac
import logging
import os
import threading
from datetime import date as Date
from datetime import datetime, timedelta, timezone
from typing import Annotated, Literal, get_args

from fastapi import Depends, FastAPI, HTTPException, Path, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from google.api_core.exceptions import GoogleAPICallError, RetryError
from pydantic import AfterValidator, BaseModel, ConfigDict, Field
from starlette.exceptions import HTTPException as AnyHTTPException

from .guard import SAYS, Guard, Limits
from .login import GoogleLogin, KeysUnavailable, looks_real, new_token, play_key, player_key, player_tag
from .pages import Pages
from .settings import Settings, from_environment
from .store import CHOICES, FEWEST, LONGEST, MOST_TALES, STORIES, Session, Store, key_from

INDIA = timezone(timedelta(hours=5, minutes=30))
# One story: 10 for each card in its place, 100 for all six, 80 if a hint helped. 70 is from the older quiz.
POINTS = {0, 10, 20, 30, 40, 80, 100}
OLD_POINTS = POINTS | {70}
FIRST_DAY = "2026-12-26"
MOST_DAYS = 60  # in one call. More would not fit in the biggest body.
COOKIE = "__session"
GOOGLES_DAY = timezone(timedelta(hours=-8))  # Firestore's free limits start again at midnight in California
Topic = Literal[
    "Fun", "India", "Money and you", "World", "Politics and civics", "Science and tech", "This day in history",  # the older quiz. Its days stay in players' accounts.
    "Story 1", "Story 2", "Story 3", "Story 4", "Story 5",
]
TOPICS = get_args(Topic)


def _one_of(allowed: set[int]):
    def check(value: int) -> int:
        if value not in allowed:
            raise ValueError("not a score")
        return value
    return AfterValidator(check)


Points = Annotated[int, Field(strict=True), _one_of(POINTS)]
SavedPoints = Annotated[int, Field(strict=True), _one_of(OLD_POINTS)]
PlayId = Annotated[str, Path(pattern=r"^[0-9a-f]{32}\z")]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Play(Strict):
    scores: Annotated[list[Points], Field(min_length=FEWEST, max_length=STORIES)]


# One picture story: which of the two answers was picked, five times. -1 when the time ran out.
Pick = Annotated[int, Field(strict=True, ge=-1, le=1)]
StoryPicks = Annotated[list[Pick], Field(min_length=CHOICES, max_length=CHOICES)]


class Picks(Strict):
    picks: Annotated[list[StoryPicks], Field(min_length=1, max_length=MOST_TALES)]


class GoogleCredential(Strict):
    credential: Annotated[str, Field(min_length=1, max_length=4096)]


class Days(Strict):
    days: Annotated[list[str], Field(max_length=MOST_DAYS)]
    scores: Annotated[dict[str, dict[Topic, SavedPoints]], Field(max_length=MOST_DAYS)]


def _is_date(text: str) -> bool:
    try:
        return Date.fromisoformat(text).isoformat() == text
    except ValueError:
        return False


def create_app(settings: Settings, store: Store, clock=lambda: datetime.now(INDIA), google=None) -> FastAPI:
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    limits = Limits(clock)
    google_login = GoogleLogin(settings.google_client_id, clock, google)
    lock, counted = threading.Lock(), set()
    budget = {"day": clock().astimezone(GOOGLES_DAY).date(), "before": store.writes}

    def open_day(date: str) -> str:
        """Only today and yesterday, in India, can be read or played."""
        today = clock().astimezone(INDIA).date()
        if date not in (today.isoformat(), (today - timedelta(days=1)).isoformat()):
            raise HTTPException(404)
        return date

    def room_to_write(most: int) -> bool:
        """Kept in memory, so a restart starts the count again. The database's own limit still stands behind it."""
        today = clock().astimezone(GOOGLES_DAY).date()
        with lock:
            if today != budget["day"]:
                budget.update(day=today, before=store.writes)
                counted.clear()
            return store.writes - budget["before"] + 2 <= most

    def logged_in(request: Request) -> Session:
        """Who this is comes only from the cookie. No call takes a player's id."""
        token, unknown = request.cookies.get(COOKIE), f"unknown {request.scope['visitor']}"
        if limits.used(unknown) >= settings.per_minute_unknown:
            raise HTTPException(429)
        session = store.open_session(token, clock()) if looks_real(token) else None
        if not session:
            limits.allow(unknown, settings.per_minute_unknown)
            raise HTTPException(401)
        if not limits.allow(f"login {session.id}", settings.per_minute_login):
            raise HTTPException(429)
        return session

    # These are plain functions, so FastAPI runs each in its own thread while the database answers.
    @app.get("/api/v1/days/{date}")
    def read_day(date: str):
        return store.counts(open_day(date))

    # An alert service asks this every few minutes. The crowd counts are remembered for a moment, so asking often costs little.
    @app.api_route("/api/v1/health", methods=["GET", "HEAD"])
    def health():
        store.counts(clock().astimezone(INDIA).date().isoformat())
        return {"ok": True}

    # Only a signed-in player can add a score, once a day. The score itself is never saved next to who sent it.
    # The game's own play id is still checked, but it no longer decides anything: a player could make up a new one each time.
    @app.put("/api/v1/days/{date}/plays/{id}")
    def save_play(date: str, id: PlayId, play: Play, session: Annotated[Session, Depends(logged_in)]):
        open_day(date)
        return count_once(play_key(settings.player_key, session.player, date), lambda: store.counts(date), lambda key: store.add_play(date, key, play.scores))

    def count_once(key: str, look, add):
        with lock:
            again = key in counted
        if again:  # repeats must not use up the room that other players need
            return look()
        if not room_to_write(settings.writes_for_scores):
            raise HTTPException(503)
        counts = add(key)
        with lock:
            counted.add(key)
        return counts

    # The picture stories: how many players picked each answer. The same rules as for scores.
    @app.get("/api/v1/tales/{date}")
    def read_tales(date: str):
        return store.chosen(open_day(date))

    @app.put("/api/v1/tales/{date}/picks")
    def save_picks(date: str, sent: Picks, session: Annotated[Session, Depends(logged_in)]):
        open_day(date)
        return count_once(f"tale-{play_key(settings.player_key, session.player, date)}", lambda: store.chosen(date), lambda key: store.add_picks(date, key, sent.picks))

    def signed_in(request: Request, session: Annotated[Session, Depends(logged_in)]) -> Session:
        # An old tab can still belong to the last person on this device, while the browser sends the new one's cookie.
        if not hmac.compare_digest(request.headers.get("x-player", "").encode(), tag(session.player).encode()):
            raise HTTPException(409)
        return session

    def tag(player: str) -> str:
        return player_tag(settings.player_key, player)

    def cookie(token: str, seconds: int, body: dict | None = None) -> Response:
        reply = JSONResponse(body) if body else Response(status_code=204)
        reply.set_cookie(COOKIE, token, max_age=seconds, path="/api", secure=True, httponly=True, samesite="lax")
        return reply

    @app.post("/api/v1/session")
    def sign_in(request: Request, sent: GoogleCredential):
        if not limits.allow(f"sign-in {request.scope['visitor']}", settings.per_minute_sign_in):
            raise HTTPException(429)
        google_id = google_login.google_id(sent.credential)
        if not google_id:
            raise HTTPException(401)
        player = player_key(settings.player_key, google_id)
        if not limits.allow(f"account {player}", settings.per_minute_account):
            raise HTTPException(429)
        old, token = request.cookies.get(COOKIE), new_token()
        if looks_real(old):
            store.end_session(old)
        store.start_session(token, player, clock())
        return cookie(token, int(LONGEST.total_seconds()), {"player": tag(player)})

    @app.delete("/api/v1/session")
    def sign_out(request: Request):
        token = request.cookies.get(COOKIE)
        if looks_real(token):
            if not limits.allow(f"sign-out {request.scope['visitor']}", settings.per_minute_unknown):
                raise HTTPException(429)
            store.end_session(token)
        return cookie("", 0)

    @app.put("/api/v1/me/days")
    def sync_days(sent: Days, session: Annotated[Session, Depends(signed_in)]):
        today = clock().astimezone(INDIA).date().isoformat()
        if not all(_is_date(d) and FIRST_DAY <= d <= today for d in (*sent.days, *sent.scores)):
            raise HTTPException(422)
        if not room_to_write(settings.writes_for_streaks):
            raise HTTPException(503)  # the days stay on the player's device, and are sent again next time
        joined = store.merge_days(session, sent.days, sent.scores, clock())
        if joined is None:
            raise HTTPException(401)
        return joined

    @app.delete("/api/v1/me")
    def delete_me(session: Annotated[Session, Depends(signed_in)]):
        store.delete_player(session.player)
        return cookie("", 0)

    def say(status: int) -> JSONResponse:
        return JSONResponse({"error": SAYS.get(status, SAYS[500])}, status, {"retry-after": "60"} if status in (429, 503) else None)

    app.add_exception_handler(AnyHTTPException, lambda _, e: say(422 if e.status_code == 400 else e.status_code))
    app.add_exception_handler(RequestValidationError, lambda *_: say(422))
    for problem in (GoogleAPICallError, RetryError, KeysUnavailable):
        app.add_exception_handler(problem, lambda *_: say(503))
    app.add_middleware(Guard, settings=settings, limits=limits)
    if settings.pages:
        app.add_middleware(Pages, folder=settings.pages)
        Pages(app, settings.pages)  # Starlette builds its layers at the first call, so check the folder now
    return app


def serve() -> FastAPI:
    """How the real server starts: `uvicorn app.main:serve --factory`."""
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    settings = from_environment()
    return create_app(settings, Store(key=key_from(os.environ.get("FIRESTORE_KEY", ""))))
