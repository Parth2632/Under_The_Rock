"""Who is this? Google's library checks the login. We keep only a scrambled id."""
import hashlib
import hmac
import re
import secrets
import threading
import time
from datetime import timedelta

import requests
from google.auth.exceptions import GoogleAuthError, TransportError
from google.auth.transport.requests import Request
from google.oauth2 import id_token

FRESH = 600  # seconds. An older Google login is refused, even if Google would still accept it.
TOKEN = re.compile(r"[A-Za-z0-9_-]{43}")


class KeysUnavailable(Exception):
    """Google's public keys can't be read, so nobody can be checked."""


class GoogleLogin:
    def __init__(self, client_id: str, clock, google=None):
        self._client_id, self._clock = client_id, clock
        self._google = google or Request(session=requests.Session())
        self._lock, self._kept, self._until = threading.Lock(), None, None

    def _keys(self, url, method="GET", **_):
        """Google's public keys, kept for as long as Google says."""
        with self._lock:
            if self._kept is None or self._clock() >= self._until:
                reply = self._google(url, method=method, timeout=3)
                if reply.status != 200:
                    raise TransportError("no keys")
                headers = {name.lower(): value for name, value in reply.headers.items()}
                age = re.search(r"max-age=(\d+)", headers.get("cache-control", ""))
                self._kept, self._until = reply, self._clock() + timedelta(seconds=int(age[1]) if age else 0)
            return self._kept

    def google_id(self, credential: str) -> str | None:
        """The account's id, or None when the login isn't real, isn't for this game, or is old."""
        try:
            claims = id_token.verify_oauth2_token(credential, self._keys, self._client_id, clock_skew_in_seconds=10)
        except TransportError as problem:
            raise KeysUnavailable from problem
        except (GoogleAuthError, ValueError):
            return None
        sub = claims.get("sub")
        if claims.get("aud") != self._client_id or claims.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
            return None
        if time.time() - claims["iat"] > FRESH:
            return None
        return sub if isinstance(sub, str) and 0 < len(sub) <= 255 else None


def player_key(secret: str, google_id: str) -> str:
    """The same account always gives the same key, and the key can't be turned back without our secret."""
    return hmac.new(secret.encode(), google_id.encode(), hashlib.sha256).hexdigest()


def play_key(secret: str, player: str, date: str) -> str:
    """One name for each player and day, so the database can refuse a second score. Without our secret it says nothing about whose it is."""
    return hmac.new(secret.encode(), f"play {date} {player}".encode(), hashlib.sha256).hexdigest()


def player_tag(secret: str, player: str) -> str:
    """Tells the game whose days it is holding, without saying who. It opens nothing by itself."""
    return hmac.new(secret.encode(), f"tag {player}".encode(), hashlib.sha256).hexdigest()[:32]


def new_token() -> str:
    return secrets.token_urlsafe(32)


def looks_real(token: str | None) -> bool:
    return bool(token and TOKEN.fullmatch(token))
