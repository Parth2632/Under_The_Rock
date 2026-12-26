"""Delivers the built game from the same address as the calls, so the login can sit in a cookie that page scripts can't read."""
from pathlib import Path

from starlette.exceptions import HTTPException
from starlette.responses import PlainTextResponse
from starlette.staticfiles import StaticFiles

SAFETY = {
    "x-content-type-options": "nosniff",
    # The full content policy sits in each page. A page can't set this part itself: nobody may show the game inside their own site.
    "content-security-policy": "frame-ancestors 'none'",
    "strict-transport-security": "max-age=31536000",
    # Google's sign-in window has to answer our page, and it checks our address.
    "cross-origin-opener-policy": "same-origin-allow-popups",
    "referrer-policy": "strict-origin-when-cross-origin",
}


class Pages:
    """Everything outside /api. It uses no database, so it works when the calls are off or busy."""

    def __init__(self, app, folder: str):
        if not (Path(folder) / "index.html").is_file():
            raise ValueError("PAGES must be the folder of the built game")
        self.app, self.files = app, StaticFiles(directory=folder)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["path"] == "/api" or scope["path"].startswith("/api/"):
            return await self.app(scope, receive, send)
        reply = await self._find(scope)
        # Vite puts a fingerprint in these names, so a changed file always has a new name.
        long = reply.status_code in (200, 206, 304) and scope["path"].startswith("/assets/")
        reply.headers.update(SAFETY | {"cache-control": "public, max-age=31536000, immutable" if long else "no-cache"})
        await reply(scope, receive, send)

    async def _find(self, scope):
        if scope["method"] not in ("GET", "HEAD"):
            return PlainTextResponse("Nothing here.", 405, {"allow": "GET, HEAD"})
        try:
            path = "index.html" if scope["path"] == "/" else self.files.get_path(scope)
            return await self.files.get_response(path, scope)
        except (HTTPException, ValueError):  # not a file of the game, or not a name a file can have
            return PlainTextResponse("Nothing here.", 404)
