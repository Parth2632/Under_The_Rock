import os
import re
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    origin: str  # the game's own address, such as https://example.com
    google_client_id: str
    player_key: str = field(repr=False)  # scrambles Google's account ids. If it leaks or changes, saved players can't be matched safely.
    off: bool = False
    per_minute_visitor: int = 60
    per_minute_all: int = 600
    per_minute_sign_in: int = 10
    per_minute_login: int = 30
    plays_a_day: int = 8000  # each play is 2 of Firestore's 20,000 free writes a day
    groq_key: str = field(default="", repr=False)  # judges answers that aren't on the list. Empty: only the list counts.
    checks_a_day: int = 25  # for one player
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
        groq_key=env.get("GROQ_API_KEY", "").strip(),
    )
