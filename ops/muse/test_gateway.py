import asyncio
import json
import os
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch, AsyncMock
from aiohttp.test_utils import TestClient, TestServer

with patch.object(Path, "read_text", return_value=json.dumps({"blocked": ["8.8.8.8"]})):
    import gateway as g


class Gateway(unittest.IsolatedAsyncioTestCase):
    async def test_transfer(self):
        with tempfile.TemporaryDirectory() as temp:
            g.DATA = Path(temp)
            downloads = g.DATA / "incoming"
            downloads.mkdir()
            original = Path(sys.argv_fixture).read_bytes()
            video = downloads / "movie.mp4"
            video.write_bytes(original)
            os.utime(video, (time.time() - 5,) * 2)
            (downloads / "link.mp4").symlink_to(video)
            (downloads / "other.crdownload").write_bytes(original)

            async def fake_docker(*args, **kwargs):
                return await asyncio.create_subprocess_exec(
                    sys.executable,
                    "-c",
                    f"import agent; agent.folder=agent.Path({str(downloads)!r}); agent.collect()",
                    stdin=asyncio.subprocess.PIPE,
                    stdout=asyncio.subprocess.PIPE,
                )

            with patch.object(g, "docker", fake_docker):
                await g.collect("alice", {"name": "session"})
            self.assertFalse(video.exists())
            self.assertTrue((downloads / "link.mp4").is_symlink())
            key = g.videos("alice")[0]["id"]
            url = "/video/" + key
            async with TestClient(TestServer(g.app)) as client:
                headers = {"Origin": "https://fixprom.com"}
                self.assertEqual((await client.get(url)).status, 403)
                self.assertEqual((await client.get(url, headers=headers)).status, 401)
                with patch.object(g, "verify", AsyncMock(return_value="bob")):
                    for method in ("GET", "DELETE"):
                        self.assertEqual(
                            (await client.request(method, url, headers=headers)).status,
                            404,
                        )
                with patch.object(g, "verify", AsyncMock(return_value="alice")):
                    ticket = await (await client.get(url, headers=headers)).json()
                    r = await client.post("/download", headers=headers, data=ticket)
                    self.assertEqual(await r.read(), original)
                    self.assertEqual(
                        (
                            await client.post("/download", headers=headers, data=ticket)
                        ).status,
                        403,
                    )
                    os.utime(
                        g.DATA / "alice" / (key + ".mp4"), (time.time() - 86401,) * 2
                    )
                    self.assertEqual(
                        (await client.get(url, headers=headers)).status, 404
                    )

    def test_network(self):
        for host in (
            "127.0.0.1",
            "169.254.169.254",
            "10.0.0.1",
            "8.8.8.8",
            "::1",
            "100.64.1.1",
        ):
            with self.assertRaises(ValueError):
                g.endpoint(dict(host=host, port=8080))


if __name__ == "__main__":
    sys.argv_fixture = sys.argv.pop(1)
    unittest.main()
