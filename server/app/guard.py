"""What every call passes through first: the off switch, limits, the sender's address, size, and safe errors."""
import ipaddress
import json
import logging
import threading
import time

log = logging.getLogger("under-the-rock")

BIGGEST_BODY = 16 * 1024
SAFETY = [
    (b"cache-control", b"no-store"),
    (b"x-content-type-options", b"nosniff"),
    (b"content-security-policy", b"default-src 'none'; frame-ancestors 'none'"),
    (b"strict-transport-security", b"max-age=31536000"),
]
SAYS = {
    401: "Please sign in again.",
    403: "That call must come from the game.",
    404: "Nothing here.",
    405: "Nothing here.",
    409: "Someone else is signed in now.",
    413: "That's too big.",
    415: "Send JSON.",
    422: "That request isn't in the right shape.",
    429: "Too many tries. Wait a minute.",
    500: "Something went wrong on our side.",
    503: "Not available right now. The game still works.",
}


class Limits:
    """Counts calls in the current minute, or another stretch of time. It lives in memory, so addresses are never saved."""

    def __init__(self, clock, seconds=60):
        self._clock, self._seconds, self._lock = clock, seconds, threading.Lock()
        self._minute, self._counts = None, {}

    def allow(self, who: str, most: int) -> bool:
        minute = int(self._clock().timestamp() // self._seconds)
        with self._lock:
            if minute != self._minute:
                self._minute, self._counts = minute, {}
            self._counts[who] = self._counts.get(who, 0) + 1
            return self._counts[who] <= most

    def used(self, who: str) -> int:
        with self._lock:
            return self._counts.get(who, 0) if self._minute == int(self._clock().timestamp() // self._seconds) else 0


class Guard:
    def __init__(self, app, settings, limits):
        self.app, self.settings, self.limits = app, settings, limits

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        began, status = time.perf_counter(), 0

        async def safe_send(message):
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
                message = {**message, "headers": [*message.get("headers", []), *SAFETY]}
            await send(message)

        try:
            refused, body = await self._check(scope, receive)
            if refused:
                await self._say(refused, safe_send)
            else:
                await self.app(scope, _replay(body, receive), safe_send)
        except Exception as problem:
            # The kind of problem and the line it came from, never its words: they can hold a login token.
            at = problem.__traceback__
            while at.tb_next:
                at = at.tb_next
            log.error("crash %s at %s:%s", type(problem).__name__, at.tb_frame.f_code.co_name, at.tb_lineno)
            if not status:
                await self._say(500, safe_send)
        finally:
            route = getattr(scope.get("route"), "path", "-")
            log.info("%s %s %s %.0fms", scope["method"], route, status, (time.perf_counter() - began) * 1000)

    async def _check(self, scope, receive) -> tuple[int, bytes]:
        headers = {name.decode("latin-1").lower(): value.decode("latin-1") for name, value in scope["headers"]}
        if self.settings.off:
            return 503, b""
        # One visitor is checked first, so a loud one can't use up everybody's share.
        scope["visitor"] = self._address(scope)
        if not self.limits.allow(f"visitor {scope['visitor']}", self.settings.per_minute_visitor):
            return 429, b""
        if not self.limits.allow("all", self.settings.per_minute_all):
            return 429, b""
        if scope["method"] not in ("GET", "HEAD"):
            # A browser sends exactly one. Two means somebody is trying to confuse us.
            if [value for name, value in scope["headers"] if name.lower() == b"origin"] != [self.settings.origin.encode()]:
                return 403, b""
            if scope["method"] != "DELETE" and headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
                return 415, b""
        if headers.get("content-length", "0").isdigit() and int(headers.get("content-length", "0")[:12]) > BIGGEST_BODY:
            return 413, b""
        body = b""
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return 0, body
            body += message.get("body", b"")
            if len(body) > BIGGEST_BODY:
                return 413, b""
            if not message.get("more_body"):
                return 0, body

    @staticmethod
    def _address(scope) -> str:
        """Railway writes the visitor's address in X-Real-IP. X-Forwarded-For there changes from call to call."""
        said = [value.decode("latin-1").strip() for name, value in scope["headers"] if name.lower() == b"x-real-ip"]
        # Two means the sender added one, so neither is believed.
        address = said[0] if len(said) == 1 else (scope.get("client") or ("unknown",))[0]
        try:
            ip = ipaddress.ip_address(address)
        except ValueError:
            return address
        if ip.version == 4:
            return str(ip)
        if ip.ipv4_mapped:
            return str(ip.ipv4_mapped)
        # One home or phone owns every address with the same first half.
        return str(ipaddress.ip_network((int(ip) >> 64 << 64, 64)))

    @staticmethod
    async def _say(status, send):
        body = json.dumps({"error": SAYS[status]}).encode()
        headers = [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]
        if status in (429, 503):
            headers.append((b"retry-after", b"60"))
        await send({"type": "http.response.start", "status": status, "headers": headers})
        await send({"type": "http.response.body", "body": body})


def _replay(body, receive):
    sent = False

    async def again():
        nonlocal sent
        if sent:
            return await receive()
        sent = True
        return {"type": "http.request", "body": body, "more_body": False}
    return again
