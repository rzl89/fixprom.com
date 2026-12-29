"""Runs as seluser inside a networkless, disposable Selenium container."""

import asyncio
import json
import os
import socket
import sys
import time
import urllib.request
from pathlib import Path

folder = Path("/home/seluser/Downloads")
base = "http://127.0.0.1:4444"


def webdriver(path, data=None):
    request = urllib.request.Request(
        base + path,
        headers={"Content-Type": "application/json"},
        data=json.dumps(data).encode() if data is not None else None,
    )
    with urllib.request.urlopen(request, timeout=45) as response:
        return json.load(response)["value"]


async def pipe(reader, writer):
    try:
        while chunk := await reader.read(65536):
            writer.write(chunk)
            await writer.drain()
    finally:
        writer.close()


async def proxy(reader, writer):
    upstream, stream = await asyncio.open_unix_connection("/relay/out")
    await asyncio.gather(
        pipe(reader, stream), pipe(upstream, writer), return_exceptions=True
    )


async def start():
    server = await asyncio.start_server(proxy, "127.0.0.1", 8123)
    async with server:
        await server.serve_forever()


def launch():
    for _ in range(40):
        try:
            if webdriver("/status")["ready"]:
                break
        except OSError:
            pass
        time.sleep(1)
    options = {
        "browserName": "chrome",
        "goog:chromeOptions": {
            "binary": os.path.realpath("/usr/bin/chromium") + "-base",
            "args": [
                "--proxy-server=http://127.0.0.1:8123",
                "--disable-quic",
                "--start-maximized",
                "--disable-background-networking",
            ],
            "prefs": {
                "download.default_directory": str(folder),
                "download.prompt_for_download": False,
                "credentials_enable_service": False,
                "profile.password_manager_enabled": False,
            },
        },
    }
    sid = webdriver("/session", {"capabilities": {"alwaysMatch": options}})["sessionId"]
    processes = []
    for path in Path("/proc").glob("[0-9]*/cmdline"):
        try:
            processes.append(path.read_bytes().split(b"\0"))
        except (FileNotFoundError, PermissionError, ProcessLookupError):
            continue
    if not any(b"--proxy-server=http://127.0.0.1:8123" in p for p in processes) or any(
        b"--no-sandbox" in p
        for p in processes
        if b"--proxy-server=http://127.0.0.1:8123" in p
    ):
        raise RuntimeError("Sandbox required")
    webdriver("/session/" + sid + "/url", {"url": "https://muse.ai/"})
    if not webdriver("/session/" + sid + "/url").startswith("https://"):
        raise RuntimeError("Muse navigation failed")
    with socket.create_connection(("127.0.0.1", 5900), timeout=5) as screen:
        if not screen.recv(12).startswith(b"RFB"):
            raise RuntimeError("VNC unavailable")
    print(sid)


def collect():
    import stat

    for item in folder.iterdir():
        if item.suffix.lower() != ".mp4" or item.is_symlink():
            continue
        info = item.lstat()
        if not stat.S_ISREG(info.st_mode) or time.time() - info.st_mtime < 3:
            continue
        with os.fdopen(
            os.open(item, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb"
        ) as f:
            if f.read(8)[4:] != b"ftyp" or not 8 < info.st_size <= 512 * 1024**2:
                continue
            f.seek(0)
            import shutil

            sys.stdout.buffer.write(info.st_size.to_bytes(8, "big"))
            shutil.copyfileobj(f, sys.stdout.buffer)
            sys.stdout.buffer.flush()
            if sys.stdin.readline().strip() == "saved":
                item.unlink(missing_ok=True)
            return


if __name__ == "__main__":
    action = sys.argv[1]
    if action == "proxy":
        asyncio.run(start())
    elif action == "launch":
        launch()
    elif action == "collect":
        collect()
    elif action == "keep":
        webdriver("/session/" + sys.argv[2] + "/title")
    elif action == "screen":
        import socket
        import threading

        stream = socket.create_connection(("127.0.0.1", 5900))

        def send():
            while data := os.read(0, 65536):
                stream.sendall(data)
            stream.shutdown(socket.SHUT_WR)

        threading.Thread(target=send, daemon=True).start()
        while data := stream.recv(65536):
            sys.stdout.buffer.write(data)
            sys.stdout.buffer.flush()
