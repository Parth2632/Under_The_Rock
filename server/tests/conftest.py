import json
import os
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from google.auth import crypt, jwt

import emulator
from app.main import create_app
from app.settings import Settings
from app.store import Store

ORIGIN = "https://game.test"
CLIENT_ID = "game.apps.googleusercontent.com"
INDIA = timezone(timedelta(hours=5, minutes=30))


@pytest.fixture(scope="session", autouse=True)
def firestore_copy():
    port = emulator.free_port()
    process = emulator.start(port)
    os.environ["FIRESTORE_EMULATOR_HOST"] = f"127.0.0.1:{port}"
    yield
    emulator.stop(process)


def _key_pair():
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    private = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL, serialization.NoEncryption())
    public = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo)
    return crypt.RSASigner.from_string(private, "key-1"), public.decode()


SIGNER, PUBLIC = _key_pair()
STRANGER, _ = _key_pair()


class FakeGoogle:
    """Stands in for the page where Google publishes its public keys. The checking itself is Google's real library."""

    def __init__(self):
        self.status, self.headers = 200, {"cache-control": "max-age=3600"}
        self.data = json.dumps({"key-1": PUBLIC}).encode()
        self.calls, self.down = 0, False

    def __call__(self, url, method="GET", **_):
        self.calls += 1
        if self.down:
            from google.auth.exceptions import TransportError
            raise TransportError("no network")
        return self


class World:
    """One test's own server, empty database and clock."""

    def __init__(self, groq=None, **changes):
        self.groq = groq
        self.now = datetime(2026, 12, 28, 10, 0, tzinfo=INDIA)
        self.google = FakeGoogle()
        self.store = Store(project=f"test-{uuid.uuid4().hex[:12]}")
        self.settings = Settings(**{"origin": ORIGIN, "google_client_id": CLIENT_ID, "player_key": "k" * 32, **changes})
        self.restart()

    def restart(self):
        self.app = create_app(self.settings, self.store, clock=lambda: self.now, google=self.google, groq=self.groq)

    def visitor(self, ip="10.0.0.1", origin=ORIGIN):
        headers = {"x-real-ip": ip, **({"origin": origin} if origin else {})}
        return TestClient(self.app, base_url=ORIGIN, headers=headers, raise_server_exceptions=False)

    def google_token(self, sub="player-a", signer=SIGNER, **changes):
        now = int(datetime.now(timezone.utc).timestamp())  # Google's library reads the real clock
        claims = {"iss": "https://accounts.google.com", "aud": CLIENT_ID, "sub": sub, "iat": now, "exp": now + 3600,
                  "email": "someone@example.com", "name": "Some One", **changes}
        return jwt.encode(signer, claims).decode()

    def signed_in(self, sub="player-a", **who):
        visitor = self.visitor(**who)
        reply = visitor.post("/api/v1/session", json={"credential": self.google_token(sub)})
        assert reply.status_code == 200, reply.text
        visitor.headers["x-player"] = reply.json()["player"]
        return visitor


@pytest.fixture
def world():
    return World()


@pytest.fixture
def visitor(world):
    return world.visitor()


def play_id() -> str:
    return uuid.uuid4().hex
