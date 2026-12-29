import os
import re
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    origin: str  # the game's own address, such as https://example.com
    google_client_id: str
    player_key: str = field(repr=False)  # scrambles Google's account ids. If it leaks or changes, saved players can't be matched safely.
    off: bool = False
    # An office, a college or a mobile network can share one address, so these leave room for a crowd behind it.
    per_minute_visitor: int = 300
    per_minute_sign_in: int = 60
    per_minute_unknown: int = 20  # made-up logins from one address. Each costs a database read.
    per_minute_account: int = 10  # sign-ins of one Google account
    per_minute_login: int = 30
    per_minute_all: int = 1500
    # Firestore gives 20,000 free writes a day. Past these, scores stop first and then streaks, so new players can still sign in.
    writes_for_scores: int = 15_000
    writes_for_streaks: int = 18_000
    pages: str = ""  # the folder of the built game. Empty: answer calls only.

    def __post_init__(self):
        # Plain http is only for this computer.
        if not re.fullmatch(r"https://[a-z0-9.-]+|http://localhost:\d+", self.origin):
            raise ValueError("ORIGIN must be the game's https address, with no path or slash at the end")
        if not self.google_client_id:
            raise ValueError("GOOGLE_CLIENT_ID is missing")
        if len(self.player_key) < 32:
            raise ValueError("PLAYER_KEY must be at least 32 characters")


def from_environment() -> Settings:
    env = os.environ
    return Settings(
        origin=env.get("ORIGIN", ""),
        google_client_id=env.get("GOOGLE_CLIENT_ID", ""),
        player_key=env.get("PLAYER_KEY", ""),
        off=env.get("SERVER_OFF", "") not in ("", "0"),
        pages=env.get("PAGES", ""),
    )
