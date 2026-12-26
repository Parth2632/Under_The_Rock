"""Google's own Firestore copy for this computer. It needs Java 25 or newer, and no account.

Run `uv run python emulator.py` to start it by hand. The tests start their own.
"""
import hashlib
import os
import shutil
import socket
import subprocess
import time
import urllib.request
from pathlib import Path

# From firebase-tools 16.0.1, src/emulator/downloadableEmulatorInfo.json
NAME = "cloud-firestore-emulator-v1.23.0.jar"
URL = f"https://storage.googleapis.com/firebase-preview-drop/emulator/{NAME}"
SHA256 = "05fc86a1b77fd2c2cb145b54a23755a48fdd990699aff2916b8d560bff55867a"
JAR = Path.home() / ".cache" / "firebase" / "emulators" / NAME


def _fingerprint(path: Path) -> str:
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def get_jar() -> Path:
    """Downloads it once. A file with the wrong fingerprint is never run."""
    if not JAR.exists():
        JAR.parent.mkdir(parents=True, exist_ok=True)
        part = JAR.with_suffix(f".{os.getpid()}.part")
        with urllib.request.urlopen(URL, timeout=60) as reply, part.open("wb") as out:
            shutil.copyfileobj(reply, out)
        part.replace(JAR)
    if _fingerprint(JAR) != SHA256:
        raise SystemExit(f"{JAR} does not match Google's fingerprint. Delete it and try again.")
    return JAR


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def start(port: int) -> subprocess.Popen:
    home = os.environ.get("JAVA_HOME_25_X64")  # where GitHub's computers keep Java 25
    java = str(Path(home) / "bin" / "java") if home else "java"
    process = subprocess.Popen(
        [java, "-jar", str(get_jar()), "--host", "127.0.0.1", "--port", str(port)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    for _ in range(300):
        if process.poll() is not None:
            raise RuntimeError("The Firestore emulator stopped. Is Java 25 or newer installed?")
        try:
            socket.create_connection(("127.0.0.1", port), timeout=1).close()
            return process
        except OSError:
            time.sleep(0.1)
    stop(process)
    raise RuntimeError("The Firestore emulator did not start within 30 seconds.")


def stop(process: subprocess.Popen) -> None:
    if os.name == "nt":  # java starts a second java here, and stopping only the first leaves it running
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(process.pid)], capture_output=True)
    process.kill()
    process.wait()


if __name__ == "__main__":
    running = start(8085)
    print("Firestore emulator on 127.0.0.1:8085. Press Ctrl+C to stop.", flush=True)
    try:
        running.wait()
    finally:
        stop(running)
