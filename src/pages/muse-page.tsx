import { useEffect, useRef, useState } from "react";
import { Download, Maximize, Trash2 } from "lucide-react";
import RFB from "@novnc/novnc";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";

const base = "https://muse-gateway.fixprom.com";
type Status = {
  state: string;
  warning: string;
  videos: { id: string; size: number; expires: number }[];
};
const labels: Record<string, string> = {
  idle: "Belum terhubung",
  starting: "Menyiapkan Chromium…",
  active: "Sesi aktif",
  stopping: "Menutup sesi…",
  failed: "Gagal membuka browser. Periksa konfigurasi VPS.",
};

async function token(uid: string) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session || session.user.id !== uid)
    throw Error("Silakan masuk kembali.");
  return "Bearer " + session.access_token;
}

async function request(
  uid: string,
  path: string,
  method = "GET",
  body?: unknown,
) {
  const response = await fetch(base + path, {
    method,
    headers: {
      Authorization: await token(uid),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok)
    throw Error(
      (
        {
          401: "Silakan masuk kembali.",
          403: "Akses hanya untuk akun uji yang terdaftar.",
          404: "Video sudah tidak tersedia.",
          400: "Periksa IP publik dan port proxy.",
          503: "Semua slot sedang digunakan.",
        } as Record<number, string>
      )[response.status] || "Permintaan gagal. Coba lagi.",
    );
  return response;
}

export default function MusePage() {
  const uid = useAuthStore((s) => s.user?.id);
  return uid ? <Panel key={uid} uid={uid} /> : null;
}

function Panel({ uid }: { uid: string }) {
  const [status, setStatus] = useState<Status>();
  const [custom, setCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState("");
  const [attempt, retry] = useState(0);
  const [lost, setLost] = useState(false);
  const display = useRef<HTMLDivElement>(null);
  const active = status?.state === "active";
  useEffect(() => {
    let disposed = false;
    async function poll() {
      try {
        const data = await (await request(uid, "/status")).json();
        if (!disposed) {
          setStatus(data);
          setOffline("");
        }
      } catch (e) {
        if (!disposed) {
          setOffline(
            e instanceof TypeError
              ? "Gateway belum terhubung. Periksa koneksi."
              : (e as Error).message,
          );
          setStatus(undefined);
        }
      }
    }
    void poll();
    const timer = setInterval(poll, 5000);
    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [uid]);
  useEffect(() => {
    if (!active || !display.current) return;
    let disposed = false;
    setLost(false);
    const socket = new WebSocket("wss://muse-gateway.fixprom.com/screen");
    function authenticate() {
      token(uid)
        .then((t) => {
          if (socket.readyState === 1) socket.send(t);
        })
        .catch(() => socket.close());
    }
    socket.addEventListener("open", authenticate);
    socket.addEventListener("close", () => {
      if (!disposed) setLost(true);
    });
    const client = new RFB(display.current, socket);
    client.scaleViewport = true;
    const timer = setInterval(authenticate, 45000);
    return () => {
      disposed = true;
      clearInterval(timer);
      client.disconnect();
      socket.close();
    };
  }, [active, attempt, uid]);

  async function action(path: string, method: string, body?: unknown) {
    setBusy(true);
    setError("");
    try {
      const response = await request(uid, path, method, body);
      if (method === "GET") {
        const { ticket } = await response.json();
        const form = document.createElement("form");
        form.action = base + "/download";
        form.method = "POST";
        const field = document.createElement("input");
        field.type = "hidden";
        field.name = "ticket";
        field.value = ticket;
        form.append(field);
        document.body.append(form);
        form.submit();
        form.remove();
      } else setStatus(await response.json());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const button =
    "rounded-xl bg-neutral-900 px-4 py-3 text-white font-medium disabled:opacity-50";
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-8 text-neutral-900">
      <header className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-3xl font-bold">Muse.ai</h1>
        <span role="status">
          {offline || (status ? labels[status.state] : "Memeriksa akses…")}
        </span>
      </header>
      {status &&
        (["idle", "failed"].includes(status.state) ? (
          <form
            className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const body = custom
                ? Object.fromEntries(new FormData(form))
                : { mode: "admin" };
              if (custom)
                (
                  form.elements.namedItem("password") as HTMLInputElement
                ).value = "";
              void action("/start", "POST", body);
            }}
          >
            <label className="block font-medium">
              Koneksi
              <select
                className="ml-3 rounded-lg border p-2"
                value={custom ? "custom" : "admin"}
                onChange={(e) => setCustom(e.target.value === "custom")}
              >
                <option value="admin">Proxy Fixprom</option>
                <option value="custom">Proxy HTTP pribadi</option>
              </select>
            </label>
            {custom && (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["host", "Alamat IPv4"],
                  ["port", "Port"],
                  ["user", "Username (opsional)"],
                  ["password", "Password (opsional)"],
                ].map(([name, label]) => (
                  <label key={name}>
                    {label}
                    <input
                      className="block w-full rounded-lg border p-2"
                      name={name}
                      autoComplete="off"
                      type={name === "password" ? "password" : "text"}
                      required={["host", "port"].includes(name)}
                    />
                  </label>
                ))}
              </div>
            )}
            <p className="text-sm">
              Kamu akan login di browser jarak jauh yang dikelola Fixprom.
              Pengelola server secara teknis dapat mengakses sesi ini. Profil
              dihapus saat sesi berakhir.
            </p>
            <button className={button} disabled={busy}>
              Buka Muse.ai
            </button>
          </form>
        ) : (
          <section>
            <div className="mb-3 flex justify-between gap-2">
              <button
                disabled={!active}
                onClick={() => display.current?.requestFullscreen()}
                className="flex items-center gap-2"
              >
                <Maximize size={16} />
                Layar penuh
              </button>
              <button
                className={button}
                disabled={busy || !active}
                onClick={() => {
                  if (
                    confirm(
                      "Akhiri sesi? Unduhan yang masih berjalan akan terhenti.",
                    )
                  )
                    void action("/stop", "POST");
                }}
              >
                Akhiri sesi
              </button>
            </div>
            {active && (
              <div
                ref={display}
                className="aspect-video w-full overflow-hidden rounded-xl bg-black"
              />
            )}
            {active && lost && (
              <button className={button} onClick={() => retry((v) => v + 1)}>
                Sambungkan kembali
              </button>
            )}
          </section>
        ))}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {status && (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="text-xl font-semibold">Video saya</h2>
          <p className="my-2 text-sm">
            Klik Download di Muse.ai. Tunggu video muncul di sini sebelum
            menutup sesi. MP4 hingga 512 MiB tersedia selama 24 jam.
          </p>
          {status.warning && <p role="alert">{status.warning}</p>}
          {status.videos.map((file) => (
            <div
              key={file.id}
              className="flex flex-wrap items-center gap-3 border-t border-neutral-200 py-4"
            >
              <div className="mr-auto">
                Muse-{file.id.slice(0, 8)}.mp4 ·{" "}
                {(file.size / 1048576).toFixed(1)} MiB
                <p className="text-sm">
                  Berakhir{" "}
                  {new Date(file.expires * 1000).toLocaleString("id-ID")}
                </p>
              </div>
              <button
                className={button}
                disabled={busy}
                onClick={() => action("/video/" + file.id, "GET")}
              >
                <Download className="mr-2 inline" size={16} />
                Unduh ke perangkat
              </button>
              <button
                aria-label="Hapus video"
                disabled={busy}
                onClick={() => {
                  if (confirm("Hapus video ini dari Fixprom?"))
                    void action("/video/" + file.id, "DELETE");
                }}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
