import { useState } from 'react';
import {
  productFields,
  productModes,
  productPlan,
  productDraft,
} from '../lib/flowstoryboard/product-production.mjs';

const choice = 'rounded-lg border px-4 py-2 text-sm font-medium focus-visible:ring-2 ';
const primary = choice + 'bg-ink text-white disabled:opacity-40';
const secondary = choice + 'border-paper-line bg-white text-ink hover:border-ink';
const input = 'block mt-2 w-full border border-paper-line rounded-lg p-3 text-sm font-normal';

export function ProductStudio({ modes, onBack }: { modes: string[]; onBack: () => void }) {
  const [id, setId] = useState(modes.length === 1 ? modes[0] : '');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [product, setProduct] = useState<File>();
  const [model, setModel] = useState<File>();
  const [name, setName] = useState('');
  const [benefits, setBenefits] = useState('');
  const [notice, setNotice] = useState('');
  const fields = productFields(id);
  const ready =
    id && modes.includes(id) && fields.every((f) => f.options.some((o) => answers[f.id] === o.id));
  const plan = ready ? productPlan(id, answers) : null;
  const files = [product, model].filter((f): f is File => !!f);
  const draft = plan && step === 3 ? productDraft(plan, name.trim(), benefits.trim()) : null;
  const prompt =
    plan && product
      ? plan.instructions +
        '\n' +
        JSON.stringify(
          {
            productName: name.trim(),
            photo: product.name,
            model: model?.name,
            benefits,
            ...plan,
            instructions: undefined,
          },
          null,
          2,
        )
      : '';
  function go(n: number) {
    setStep(n);
    setNotice('');
    window.scrollTo(0, 0);
  }
  async function copy(text: string, message = 'Tersalin.') {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(message);
    } catch {
      setNotice('Pilih dan salin teks di bawah secara manual.');
    }
  }
  return (
    <main className="mx-auto max-w-3xl space-y-5 pb-12 text-ink">
      <button className="text-sm font-semibold" onClick={onBack}>
        ← Ganti kategori
      </button>
      <section className="rounded-xl border border-paper-line bg-white p-5 sm:p-8 space-y-6">
        <header className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-cinema-accent">
            Produk Affiliate &amp; Iklan
          </p>
          <h1 className="text-2xl font-bold">
            {['Pengaturan video', 'Detail produk', 'Ringkasan', 'Lanjutkan di akun AI Anda'][step]}
          </h1>
          <p className="text-sm text-ink-secondary">
            Fixprom menyiapkan arahan di perangkat ini. Gambar, Video JSON dan prompt per segmen dibuat di
            ChatGPT, Gemini atau Claude sesuai fitur akun Anda.
          </p>
        </header>
        {step === 0 && (
          <>
            <fieldset>
              <legend className="mb-2 font-semibold">Jenis produksi</legend>
              <div className="flex flex-wrap gap-2">
                {modes.map((mode) => (
                  <button
                    key={mode}
                    aria-pressed={id === mode}
                    className={id === mode ? primary : secondary}
                    onClick={() => {
                      if (mode !== id) setAnswers({ ...answers, visualStyleId: '' });
                      setId(mode);
                    }}
                  >
                    {productModes[mode]}
                  </button>
                ))}
              </div>
            </fieldset>
            {id &&
              fields.map((f) => (
                <fieldset key={f.id}>
                  <legend className="mb-2 font-semibold">{f.label}</legend>
                  <div className="flex flex-wrap gap-2">
                    {f.options.map((o) => (
                      <button
                        key={o.id}
                        aria-pressed={answers[f.id] === o.id}
                        onClick={() => setAnswers({ ...answers, [f.id]: o.id })}
                        className={answers[f.id] === o.id ? primary : secondary}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            <button disabled={!ready} className={primary} onClick={() => go(1)}>
              Lanjut ke detail produk →
            </button>
          </>
        )}
        <div hidden={step !== 1}>
          <div className="space-y-5 font-semibold">
            <label className="block">
              Nama produk
              <input
                className={input}
                required
                value={name}
                maxLength={160}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block">
              Foto produk
              <input
                className={input}
                type="file"
                required
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setProduct(e.target.files?.[0])}
              />
            </label>
            <label className="block">
              Foto model (opsional)
              <input
                className={input}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setModel(e.target.files?.[0])}
              />
            </label>
            <label className="block">
              Keunggulan terverifikasi (opsional)
              <textarea
                className={input}
                value={benefits}
                maxLength={1500}
                onChange={(e) => setBenefits(e.target.value)}
              />
            </label>
            <p className="text-sm font-normal">
              Foto tetap di perangkat sampai Anda membagikannya. Tanpa foto model, AI memilih model bila
              diperlukan.
            </p>
            <div className="flex flex-wrap gap-2">
              <button className={secondary} onClick={() => go(0)}>
                Kembali
              </button>
              <button
                className={primary}
                disabled={
                  !name.trim() || !product || files.some((f) => !f.type.startsWith('image/') || !f.size)
                }
                onClick={() => go(2)}
              >
                Lihat ringkasan
              </button>
            </div>
          </div>
        </div>
        {plan && step >= 2 && (
          <>
            <div className="rounded-xl bg-paper p-4 text-sm space-y-2 break-words">
              <h2 className="font-bold">
                {name} · {plan.mode}
              </h2>
              <p>{Object.values(plan.settings).join(' · ')}</p>
              <p>
                {files.map((f) => f.name).join(' · ')}
                {!model && ' · Model pilihan AI'}
              </p>
              {benefits && <p>{benefits}</p>}
              <p className="font-semibold">
                {plan.panelCount} panel · {plan.segments.length} segmen · {plan.duration} detik
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              {step === 2 && (
                <button className={primary} onClick={() => go(3)}>
                  Buat Sekarang
                </button>
              )}
              <button className={secondary} onClick={() => go(0)}>
                Ubah Pengaturan
              </button>
              <button className={secondary} onClick={() => go(1)}>
                Ubah detail
              </button>
            </div>
            {step === 3 && (
              <>
                <p className="text-sm">
                  Salin arahan, tempel di chat pilihan Anda dan lampirkan foto. Jika fitur gambar tidak
                  tersedia, chat akan diminta memberikan prompt gambar pengganti beserta Video JSON dan prompt
                  video.
                </p>
                <div className="flex gap-2 flex-wrap">
                  <button
                    className={primary}
                    onClick={() => copy(prompt, 'Tersalin. Tempel di chat dan lampirkan foto yang dipilih.')}
                  >
                    Salin arahan lengkap
                  </button>
                  {navigator.canShare?.({ files, text: prompt }) && (
                    <button
                      className={secondary}
                      onClick={async () => {
                        try {
                          await navigator.share({ files, text: prompt });
                        } catch {
                          setNotice('Belum dibagikan. Anda bisa menyalin arahan dan melampirkan foto.');
                        }
                      }}
                    >
                      Bagikan arahan dan foto
                    </button>
                  )}
                </div>
                <p role="status" className="text-sm">
                  {notice}
                </p>
                <textarea readOnly aria-label="Arahan lengkap" className={input + ' h-44'} value={prompt} />
                <nav className="flex flex-wrap gap-4 font-semibold">
                  {Object.entries({
                    ChatGPT: 'https://chatgpt.com/',
                    Gemini: 'https://gemini.google.com/app',
                    Claude: 'https://claude.ai/new',
                  }).map(([host, url]) => (
                    <a key={host} target="_blank" rel="noopener noreferrer" href={url}>
                      {host} ↗
                    </a>
                  ))}
                </nav>
                {draft && (
                  <div className="space-y-4 border-t border-paper-line pt-5">
                    <h2 className="font-bold">Draf video sebelum analisis foto</h2>
                    <p className="text-sm">
                      Waktu adegan dihitung dari awal tiap segmen. AI di chat melengkapi detail visual dan
                      naskah sesuai foto.
                    </p>
                    <details>
                      <summary className="font-semibold cursor-pointer">Video JSON</summary>
                      <textarea
                        readOnly
                        className={input + ' h-48'}
                        aria-label="Video JSON"
                        value={JSON.stringify(draft, null, 2)}
                      />
                      <button className={secondary} onClick={() => copy(JSON.stringify(draft, null, 2))}>
                        Salin Video JSON
                      </button>
                    </details>
                    {draft.timeline.map((clip, i) => (
                      <details key={clip.start}>
                        <summary className="cursor-pointer font-semibold">
                          Segmen {i + 1} · {clip.start}–{clip.end} detik
                        </summary>
                        <p className="my-3 text-sm break-words">{clip.prompt}</p>
                        <button className={secondary} onClick={() => copy(clip.prompt)}>
                          Salin prompt segmen {i + 1}
                        </button>
                      </details>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
