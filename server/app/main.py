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

from .checker import LONGEST_ANSWER, Checker, tidy
from .guard import SAYS, Guard, Limits
from .login import GoogleLogin, KeysUnavailable, looks_real, new_token, play_key, player_key, player_tag
from .pages import Pages
from .settings import Settings, from_environment
from .store import LONGEST, QUESTIONS, Session, Store, key_from

INDIA = timezone(timedelta(hours=5, minutes=30))
POINTS = {0, 40, 70, 100}
FIRST_DAY = "2026-12-26"
MOST_DAYS = 60  # in one call. More would not fit in the biggest body.
COOKIE = "__session"
Topic = Literal[
    "Fun", "India", "Money and you", "World", "Politics and civics", "Science and tech", "This day in history",
]
TOPICS = get_args(Topic)


def _points(value: int) -> int:
    if value not in POINTS:
        raise ValueError("not a score")
    return value


Points = Annotated[int, Field(strict=True), AfterValidator(_points)]
PlayId = Annotated[str, Path(pattern=r"^[0-9a-f]{32}\z")]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Play(Strict):
    scores: Annotated[list[Points], Field(min_length=QUESTIONS, max_length=QUESTIONS)]


class GoogleCredential(Strict):
    credential: Annotated[str, Field(min_length=1, max_length=4096)]


class Days(Strict):
    days: Annotated[list[str], Field(max_length=MOST_DAYS)]
    scores: Annotated[dict[str, dict[Topic, Points]], Field(max_length=MOST_DAYS)]


class Answer(Strict):
    day: Annotated[str, Field(max_length=10)]
    question: Annotated[int, Field(strict=True, ge=0, lt=QUESTIONS)]
    said: Annotated[str, Field(min_length=1, max_length=LONGEST_ANSWER)]


def _is_date(text: str) -> bool:
    try:
        return Date.fromisoformat(text).isoformat() == text
    except ValueError:
        return False


def create_app(settings: Settings, store: Store, clock=lambda: datetime.now(INDIA), google=None, groq=None) -> FastAPI:
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    limits = Limits(clock)
    google_login = GoogleLogin(settings.google_client_id, clock, google)
    app.state.checker = checker = Checker(settings.groq_key, settings.pages, store, lambda: clock().astimezone(INDIA), groq)
    checks = Limits(clock, 86400)
    lock, plays_today, counted = threading.Lock(), {}, set()

    def open_day(date: str) -> str:
        """Only today and yesterday, in India, can be read or played."""
        today = clock().astimezone(INDIA).date()
        if date not in (today.isoformat(), (today - timedelta(days=1)).isoformat()):
            raise HTTPException(404)
        return date

    def room_for_a_play() -> bool:
        today = clock().astimezone(INDIA).date()
        with lock:
            if today not in plays_today:
                plays_today.clear()
                counted.clear()
            count = plays_today.get(today, 0) + 1
            plays_today[today] = count
            return count <= settings.plays_a_day

    def logged_in(request: Request) -> Session:
        """Who this is comes only from the cookie. No call takes a player's id."""
        token = request.cookies.get(COOKIE)
        session = store.open_session(token, clock()) if looks_real(token) else None
        if not session:
            raise HTTPException(401)
        if not limits.allow(f"login {session.id}", settings.per_minute_login):
            raise HTTPException(429)
        return session

    # These are plain functions, so FastAPI runs each in its own thread while the database answers.
    @app.get("/api/v1/days/{date}")
    def read_day(date: str):
        return store.counts(open_day(date))

    # Only a signed-in player can add a score, once a day. The score itself is never saved next to who sent it.
    # The game's own play id is still checked, but it no longer decides anything: a player could make up a new one each time.
    @app.put("/api/v1/days/{date}/plays/{id}")
    def save_play(date: str, id: PlayId, play: Play, session: Annotated[Session, Depends(logged_in)]):
        open_day(date)
        key = play_key(settings.player_key, session.player, date)
        with lock:
            again = key in counted
        if again:  # repeats must not use up the room that other players need
            return store.counts(date)
        if not room_for_a_play():
            raise HTTPException(503)
        counts = store.add_play(date, key, play.scores)
        with lock:
            counted.add(key)
        return counts

    # An answer that isn't on the list. The words go to Groq without who typed them.
    @app.post("/api/v1/check")
    def check(sent: Answer, session: Annotated[Session, Depends(logged_in)]):
        question = checker.question(sent.day if sent.day == "backup" else open_day(sent.day), sent.question)
        if not question:
            raise HTTPException(404)
        if not tidy(sent.said):
            raise HTTPException(422)
        if not checks.allow(session.player, settings.checks_a_day):
            raise HTTPException(429)
        verdict = checker.check(question, sent.said)
        if not verdict:
            raise HTTPException(503)
        return verdict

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
        old, token = request.cookies.get(COOKIE), new_token()
        if looks_real(old):
            store.end_session(old)
        player = player_key(settings.player_key, google_id)
        store.start_session(token, player, clock())
        return cookie(token, int(LONGEST.total_seconds()), {"player": tag(player)})

    @app.delete("/api/v1/session")
    def sign_out(request: Request):
        token = request.cookies.get(COOKIE)
        if looks_real(token):
            store.end_session(token)
        return cookie("", 0)

    @app.put("/api/v1/me/days")
    def sync_days(sent: Days, session: Annotated[Session, Depends(signed_in)]):
        today = clock().astimezone(INDIA).date().isoformat()
        if not all(_is_date(d) and FIRST_DAY <= d <= today for d in (*sent.days, *sent.scores)):
            raise HTTPException(422)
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
