import asyncio
import base64
import ipaddress
import json
import os
import re
import secrets
import shutil
import time
from pathlib import Path
from aiohttp import web, ClientSession, ClientTimeout, WSMsgType

ROOT = Path(__file__).resolve().parent
DATA = Path("/var/lib/fixprom-muse")
CONFIG = json.loads((ROOT / "config.json").read_text())
ORIGINS = {"https://fixprom.com", "https://www.fixprom.com"}
SESSIONS = {}
TICKETS = {}
LIMIT = 512 * 1024**2
DOMAIN = re.compile(r"[a-z0-9.-]{1,253}")


def endpoint(p):
    if not isinstance(p, dict) or not all(
        isinstance(p.get(k, ""), str) for k in ("host", "user", "password")
    ):
        raise ValueError()
    ip = ipaddress.IPv4Address(p["host"])
    port = int(p["port"])
    if (
        not ip.is_global
        or ip.is_multicast
        or ip.is_reserved
        or str(ip) in CONFIG["blocked"]
        or not 1 <= port <= 65535
    ):
        raise ValueError()
    auth = ""
    if p.get("user"):
        token = base64.b64encode((p["user"] + ":" + p["password"]).encode()).decode()
        auth = f"Proxy-Authorization: Basic {token}\r\n"
    return str(ip), port, auth


async def copy_stream(reader, writer):
    try:
        while data := await reader.read(65536):
            writer.write(data)
            await writer.drain()
    finally:
        writer.close()


async def relay(reader, writer, proxy):
    upstream = None
    try:
        async with asyncio.timeout(15):
            head = await reader.readuntil(b"\r\n\r\n")
            method, target, _ = head.split(b"\r\n")[0].decode("ascii").split(" ")
            domain, port = target.lower().rsplit(":", 1)
            allowed = any(
                domain == d or domain.endswith("." + d) for d in CONFIG["domains"]
            )
            if (
                method != "CONNECT"
                or port != "443"
                or not DOMAIN.fullmatch(domain)
                or not allowed
            ):
                writer.write(b"HTTP/1.1 403 Forbidden\r\n\r\n")
                return
            host, number, credentials = proxy
            source, upstream = await asyncio.open_connection(host, number)
            upstream.write(
                f"CONNECT {target} HTTP/1.1\r\nHost: {target}\r\n{credentials}\r\n".encode()
            )
            await upstream.drain()
            response = await source.readuntil(b"\r\n\r\n")
            if response.split()[1] != b"200":
                writer.write(b"HTTP/1.1 502 Bad Gateway\r\n\r\n")
                return
            writer.write(b"HTTP/1.1 200 Connection Established\r\n\r\n")
        await asyncio.gather(copy_stream(reader, upstream), copy_stream(source, writer))
    except (
        OSError,
        ValueError,
        asyncio.IncompleteReadError,
        asyncio.LimitOverrunError,
        IndexError,
    ):
        pass
    finally:
        writer.close()
        if upstream:
            upstream.close()


async def docker(*args, interactive=False):
    return await asyncio.create_subprocess_exec(
        "docker",
        *args,
        stdout=asyncio.subprocess.PIPE,
        stdin=asyncio.subprocess.PIPE if interactive else asyncio.subprocess.DEVNULL,
    )


async def run(*args):
    proc = await docker(*args)
    try:
        output, _ = await asyncio.wait_for(proc.communicate(), 100)
        if proc.returncode:
            raise RuntimeError("Docker command failed")
        return output.decode().strip()
    finally:
        if proc.returncode is None:
            proc.kill()
            await proc.wait()


def videos(uid):
    now = time.time()
    files = []
    for path in (DATA / uid).glob("*.mp4"):
        info = path.stat()
        expires = info.st_mtime + 86400
        if expires > now:
            files.append(dict(id=path.stem, size=info.st_size, expires=int(expires)))
    return sorted(files, key=lambda v: -v["expires"])


async def collect(uid, session):
    if sum(item["size"] for item in videos(uid)) > 4 * LIMIT - LIMIT:
        session["warning"] = "Kuota video hampir penuh. Unduh dan hapus video lama."
        return
    folder = DATA / uid
    folder.mkdir(mode=0o700, exist_ok=True)
    temp = folder / (secrets.token_hex(16) + ".part")
    proc = await docker(
        "exec",
        "-i",
        session["name"],
        "python3",
        "/agent.py",
        "collect",
        interactive=True,
    )
    try:
        async with asyncio.timeout(100):
            try:
                size = int.from_bytes(await proc.stdout.readexactly(8), "big")
            except asyncio.IncompleteReadError:
                if await proc.wait():
                    raise RuntimeError("Browser exited")
                return
            if not 8 < size <= LIMIT:
                raise ValueError()
            with temp.open("xb") as f:
                while size:
                    buf = await proc.stdout.read(min(65536, size))
                    if not buf:
                        raise ValueError()
                    f.write(buf)
                    size -= len(buf)
                f.flush()
                os.fsync(f.fileno())
            temp.rename(temp.with_suffix(".mp4"))
            proc.stdin.write(b"saved\n")
            await proc.stdin.drain()
            await proc.wait()
            session["warning"] = ""
    finally:
        temp.unlink(missing_ok=True)
        if proc.returncode is None:
            proc.kill()
            await proc.wait()


async def supervise(uid, session, proxy):
    name = session["name"]
    directory = DATA / name
    directory.mkdir(mode=0o755, exist_ok=True)
    directory.chmod(0o755)
    sock = directory / "out"
    server = None
    try:
        server = await asyncio.start_unix_server(
            lambda r, w: relay(r, w, proxy), path=sock
        )
        sock.chmod(0o666)
        await run(
            "run",
            "-d",
            "--name",
            name,
            "--label",
            "fixprom.muse=1",
            "--network",
            "none",
            "--memory",
            "3g",
            "--cpus",
            "2",
            "--pids-limit",
            "512",
            "--shm-size",
            "1g",
            "--security-opt",
            "no-new-privileges",
            "--security-opt",
            f"seccomp={ROOT}/seccomp.json",
            "--cap-drop",
            "ALL",
            "--tmpfs",
            "/home/seluser/Downloads:uid=1200,gid=1201,size=640m,noexec,nosuid,nodev",
            "-v",
            f"{ROOT}/policy.json:/etc/chromium/policies/managed/fixprom.json:ro",
            "-v",
            f"{directory}:/relay:ro",
            "-v",
            f"{ROOT}/agent.py:/agent.py:ro",
            "-e",
            "SE_VNC_NO_PASSWORD=true",
            "-e",
            "SE_START_NO_VNC=false",
            "-e",
            "SE_NODE_SESSION_TIMEOUT=1800",
            CONFIG["image"],
        )
        await run("exec", "-d", name, "python3", "/agent.py", "proxy")
        sid = await run("exec", name, "python3", "/agent.py", "launch")
        session.update(state="active", last=time.monotonic())
        refresh = time.monotonic()
        while time.monotonic() - session["last"] < 600:
            if time.monotonic() - refresh >= 60:
                await run("exec", name, "python3", "/agent.py", "keep", sid)
                refresh = time.monotonic()
            await collect(uid, session)
            await asyncio.sleep(4)
    except Exception:
        import traceback

        traceback.print_exc()
        session["state"] = "failed"
    finally:
        if server:
            server.close()
        if session.get("socket"):
            await session["socket"].close()
        await run("rm", "-f", name)
        shutil.rmtree(directory, ignore_errors=True)
        if session["state"] != "failed":
            SESSIONS.pop(uid, None)


async def verify(token):
    if not token.startswith("Bearer "):
        raise web.HTTPUnauthorized()
    async with ClientSession(timeout=ClientTimeout(total=8)) as client:
        async with client.get(
            "https://uoxoljiucezwdpqfnuga.supabase.co/auth/v1/user",
            headers={"apikey": CONFIG["key"], "Authorization": token},
            allow_redirects=False,
        ) as response:
            if response.status != 200:
                raise web.HTTPUnauthorized()
            uid = (await response.json())["id"]
    if uid not in CONFIG["uids"] or not re.fullmatch("[0-9a-f-]{36}", uid):
        raise web.HTTPForbidden()
    return uid


async def screen(request):
    ws = web.WebSocketResponse(heartbeat=25, max_msg_size=1024**2)
    await ws.prepare(request)
    try:
        token = await ws.receive_str(timeout=8)
        uid = await verify(token)
        session = SESSIONS.get(uid)
        if not session or session["state"] != "active" or session.get("socket"):
            return ws
        session["socket"] = ws
        try:
            proc = await docker(
                "exec",
                "-i",
                session["name"],
                "python3",
                "/agent.py",
                "screen",
                interactive=True,
            )

            async def output():
                while buf := await proc.stdout.read(65536):
                    await ws.send_bytes(buf)

            async def inputs():
                async for msg in ws:
                    if msg.type == WSMsgType.BINARY:
                        proc.stdin.write(msg.data)
                        await proc.stdin.drain()
                    elif msg.type == WSMsgType.TEXT:
                        if await verify(msg.data) != uid:
                            break
                        session["last"] = time.monotonic()

            async def check():
                session["last"] = time.monotonic()
                while time.monotonic() - session["last"] < 150:
                    await asyncio.sleep(15)

            tasks = [asyncio.create_task(fn()) for fn in (inputs, output, check)]
            try:
                await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            finally:
                for task in tasks:
                    task.cancel()
                await asyncio.gather(*tasks, return_exceptions=True)
                proc.stdin.close()
                if proc.returncode is None:
                    proc.kill()
                    await proc.wait()
        finally:
            session.pop("socket", None)
            session["last"] = time.monotonic()
    finally:
        await ws.close()
    return ws


async def api(request):
    if request.method == "OPTIONS":
        return web.Response()
    uid = await verify(request.headers.get("Authorization", ""))
    session = SESSIONS.get(uid)
    if request.path == "/start":
        body = await request.json()
        if session is not SESSIONS.get(uid) or session and not session["task"].done():
            raise web.HTTPConflict()
        if sum(not s["task"].done() for s in SESSIONS.values()) >= CONFIG["slots"]:
            raise web.HTTPServiceUnavailable()
        try:
            proxy = endpoint(CONFIG["proxy"] if body == {"mode": "admin"} else body)
        except (ValueError, TypeError, KeyError):
            raise web.HTTPBadRequest()
        session = dict(name="fp-muse-" + secrets.token_hex(12), state="starting")
        SESSIONS[uid] = session
        session["task"] = asyncio.create_task(supervise(uid, session, proxy))
    elif request.path == "/stop" and session:
        if session["state"] == "starting":
            raise web.HTTPConflict()
        if not session["task"].done() and session["state"] != "stopping":
            session["state"] = "stopping"
            session["task"].cancel()
            await asyncio.gather(session["task"], return_exceptions=True)
        if session["task"].done() and SESSIONS.get(uid) == session:
            SESSIONS.pop(uid, None)
    elif request.path.startswith("/video/"):
        key = request.match_info["key"]
        if not any(v["id"] == key for v in videos(uid)):
            raise web.HTTPNotFound()
        path = DATA / uid / (key + ".mp4")
        if request.method == "DELETE":
            path.unlink(missing_ok=True)
        else:
            ticket = secrets.token_urlsafe(32)
            TICKETS[ticket] = (uid, key, time.monotonic() + 45)
            return web.json_response(dict(ticket=ticket))
    current = SESSIONS.get(uid, {})
    return web.json_response(
        dict(
            state=current.get("state", "idle"),
            warning=current.get("warning", ""),
            videos=videos(uid),
        )
    )


async def download(request):
    value = TICKETS.pop((await request.post()).get("ticket", ""), None)
    if not value:
        raise web.HTTPForbidden()
    uid, key, deadline = value
    if deadline <= time.monotonic() or not any(v["id"] == key for v in videos(uid)):
        raise web.HTTPGone()
    return web.FileResponse(
        DATA / uid / (key + ".mp4"),
        headers={
            "Content-Disposition": f'attachment; filename="Muse-{key[:8]}.mp4"',
            "Content-Type": "application/octet-stream",
        },
    )


@web.middleware
async def origin(request, handler):
    source = request.headers.get("Origin")
    if source not in ORIGINS:
        raise web.HTTPForbidden()
    try:
        response = await handler(request)
    except web.HTTPException as error:
        response = web.Response(status=error.status)
    if not response.prepared:
        response.headers.update(
            {
                "Access-Control-Allow-Origin": source,
                "Vary": "Origin",
                "Access-Control-Allow-Headers": "Authorization, Content-Type",
                "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff",
            }
        )
    return response


async def maintenance(app):
    async def sweep():
        while True:
            for ticket, (_, _, deadline) in list(TICKETS.items()):
                if deadline <= time.monotonic():
                    TICKETS.pop(ticket, None)
            for path in DATA.glob("*/*.mp4"):
                if path.stat().st_mtime <= time.time() - 86400:
                    path.unlink(missing_ok=True)
            await asyncio.sleep(30)

    for path in DATA.glob("*/*.part"):
        path.unlink()
    task = asyncio.create_task(sweep())
    yield
    task.cancel()
    jobs = [s["task"] for s in SESSIONS.values()]
    for job in jobs:
        job.cancel()
    await asyncio.gather(task, *jobs, return_exceptions=True)


app = web.Application(middlewares=[origin], client_max_size=4096)
app.cleanup_ctx.append(maintenance)
app.router.add_get("/screen", screen)
app.router.add_get("/status", api)
app.router.add_post("/start", api)
app.router.add_post("/stop", api)
app.router.add_post("/download", download)
app.router.add_get("/video/{key}", api)
app.router.add_delete("/video/{key}", api)
app.router.add_route("OPTIONS", "/{path:.*}", api)
if __name__ == "__main__":
    web.run_app(app, host="127.0.0.1", port=9174, access_log=None)
