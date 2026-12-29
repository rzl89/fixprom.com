#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ $EUID == 0 ]] || { echo 'Jalankan sudo bash install.sh'; exit 1; }
docker info >/dev/null
python3 -c 'import sys; assert sys.version_info >= (3,11), "Perlu Python 3.11+ (Ubuntu 24.04)"'
if ss -Hltn '( sport = :80 or sport = :443 )' | grep -q . && ! docker inspect fixprom-muse-https >/dev/null 2>&1; then
  echo 'Port 80/443 terpakai. Pasang reverse proxy pada server web yang sudah ada.'; exit 1
fi
apt-get update
apt-get install -y python3-venv curl
dest=/opt/fixprom-muse
id fixmuse >/dev/null 2>&1 || useradd -r -M -s /usr/sbin/nologin fixmuse
install -d -m 755 "$dest"
install -d -m 700 -o fixmuse /var/lib/fixprom-muse
install -m 644 gateway.py agent.py policy.json "$dest/"
curl -fsSL https://raw.githubusercontent.com/microsoft/playwright/main/utils/docker/seccomp_profile.json -o "$dest/seccomp.json"
echo "cc3e61cabda6bbc1e53e54d27ba4d55a9d3be829b6dd1a596f4a7b31b1cc7849  $dest/seccomp.json" | sha256sum -c -
python3 -m venv "$dest/venv"
"$dest/venv/bin/pip" install 'aiohttp>=3.13.4,<4'
docker pull selenium/standalone-chromium:latest
docker pull caddy:2-alpine
export MUSE_IMAGE
MUSE_IMAGE=$(docker image inspect --format '{{index .RepoDigests 0}}' selenium/standalone-chromium:latest)
export MUSE_PUBLIC_IP
MUSE_PUBLIC_IP=$(curl -4fsS --max-time 10 https://api.ipify.org)
cd "$dest"
umask 077
python3 - <<'PY'
import os, json, uuid, getpass, subprocess
def ask(prompt):
    with open('/dev/tty') as t:
        print(prompt, flush=True)
        return t.readline().strip()
uids=[str(uuid.UUID(i.strip())) for i in ask('UUID akun admin dan penguji dari Settings, pisahkan dengan koma').split(',')]
key=getpass.getpass('Supabase publishable/anon key Fixprom (bukan service role): ')
assert key.startswith(('sb_publishable_', 'eyJ'))
if key.startswith('eyJ'):
    import base64
    assert json.loads(base64.urlsafe_b64decode(key.split('.')[1]+'==='))['role']=='anon'
proxy=dict(host=ask('IPv4 proxy HTTP admin'),port=int(ask('Port proxy')),user=ask('Username proxy atau kosong jika memakai IP authorization'),password=getpass.getpass('Password proxy baru atau kosong: '))
blocked=[os.environ['MUSE_PUBLIC_IP'],*subprocess.check_output(['hostname','-I'],text=True).split()]
data=dict(uids=uids,key=key,proxy=proxy,image=os.environ['MUSE_IMAGE'],slots=1,blocked=blocked,
          domains=['muse.ai','meta.com','facebook.com','fbcdn.net','fbsbx.com','accounts.google.com','gstatic.com','googleusercontent.com'])
with open('config.json.new','x') as file:
    json.dump(data,file)
os.replace('config.json.new','config.json')
PY
chown root:fixmuse config.json
chmod 640 config.json
umask 022
cat >/etc/systemd/system/fixprom-muse.service <<'UNIT'
[Unit]
After=docker.service network-online.target
Requires=docker.service
[Service]
User=fixmuse
SupplementaryGroups=docker
WorkingDirectory=/opt/fixprom-muse
ExecStartPre=/bin/sh -c 'docker ps -aq --filter label=fixprom.muse=1 | xargs -r docker rm -f'
ExecStart=/opt/fixprom-muse/venv/bin/python gateway.py
Restart=on-failure
RestartSec=5
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/fixprom-muse
PrivateTmp=yes
ProtectHome=yes
[Install]
WantedBy=multi-user.target
UNIT
cat >Caddyfile <<'CADDY'
muse-gateway.fixprom.com {
    request_body {
        max_size 4KB
    }
    reverse_proxy 127.0.0.1:9174
}
CADDY
systemctl daemon-reload
systemctl enable fixprom-muse
systemctl restart fixprom-muse
if ! docker inspect fixprom-muse-https >/dev/null 2>&1; then
  docker run -d --restart unless-stopped --name fixprom-muse-https --network host -v "$dest/Caddyfile:/etc/caddy/Caddyfile:ro" -v fixprom-muse-tls:/data caddy:2-alpine
else
  docker restart fixprom-muse-https
fi
sleep 3
systemctl is-active fixprom-muse
code=$(curl -sS -o /dev/null -w '%{http_code}' -H 'Origin: https://fixprom.com' http://127.0.0.1:9174/status)
echo "Gateway lokal tanpa login: $code (diharapkan 401)"
[[ "$code" == 401 ]]
echo 'Menjalankan uji sesi terisolasi...'
runuser -u fixmuse -g docker -G fixmuse -- ./venv/bin/python - <<'PY'
import asyncio, gateway as g
async def check():
    uid='selftest'
    s=g.SESSIONS[uid]={'state':'starting','name':'fp-muse-selftest'}
    job=asyncio.create_task(g.supervise(uid,s,g.endpoint(g.CONFIG['proxy'])))
    try:
        while not job.done() and s['state']=='starting':
            await asyncio.sleep(1)
        assert s['state']=='active', 'Chromium gagal dibuka'
        print('Sesi Chromium berhasil dibuat. Login dan unduhan perlu diuji di Fixprom.')
    finally:
        job.cancel()
        await asyncio.gather(job,return_exceptions=True)
asyncio.run(check())
PY
curl -sS -o /dev/null -w 'HTTPS tanpa login (diharapkan 401): %{http_code}\n' -H 'Origin: https://fixprom.com' https://muse-gateway.fixprom.com/status
