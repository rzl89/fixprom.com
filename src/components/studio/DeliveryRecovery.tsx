import { useEffect, useState } from 'react';
import { useProjectStore, waitForStoryboardSave } from '@/stores/project-store';
import { acknowledgeDelivery, activeDeliveries, deliveryQuery } from '@/lib/studio-delivery';
import { developStoryFromIdea, renderStoryboardImageForProject } from '@/lib/ai-generator';
import { compressDataUrlForMaxDim } from '@/lib/image-compress';
import { buildEpisodeStoryboardSnapshot } from '@/lib/flowstoryboard/microdrama-series-engine.mjs';
import { setSessionStoryboardLosslessPng } from './StoryboardResultPanel';

type Job = {
  hasStory?: boolean;
  id: string;
  stage: string;
  project_id?: string;
  message?: string;
  created_at: string;
};
const labels: Record<string, string> = {
  writing: 'Menyusun naskah, adegan dan prompt',
  rendering: 'Naskah dan prompt siap. Gambar sedang dirender.',
  pending: 'Status gambar belum pasti. Tidak ada render otomatis baru.',
  ready: 'Hasil storyboard siap dibuka.',
  error: 'Proses terhenti.',
};

export function DeliveryRecovery({
  onOpen,
  busy,
}: {
  onOpen: (id: string, category: string) => void;
  busy: boolean;
}) {
  const owner = useProjectStore((s) => s.ownerId);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [opening, setOpening] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    setJobs([]);
    if (!owner) return;
    let cancelled = false;
    let timer: number;
    async function refresh() {
      try {
        const data = await deliveryQuery('studio_list');
        const list: Job[] = data.jobs.filter((j: Job) => !activeDeliveries.has(j.id));
        for (const job of list) {
          if (['pending', 'writing', 'rendering', 'queued', 'error'].includes(job.stage)) {
            const status = await deliveryQuery('studio_status', job.id);
            Object.assign(job, status);
          }
        }
        if (cancelled) return;
        setJobs(list);
        if (list.some((j) => ['pending', 'writing', 'rendering', 'queued'].includes(j.stage)))
          timer = window.setTimeout(refresh, 5500);
      } catch {
        if (!cancelled) timer = window.setTimeout(refresh, 15000);
      }
    }
    void refresh();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [owner, busy]);
  async function open(job: Job) {
    setOpening(job.id);
    setError('');
    try {
      const { story, context: c } = await deliveryQuery('studio_status', job.id, 'story', true);
      if (!story?.package || !c?.idea) throw Error(job.message || 'Naskah belum tersedia.');
      const idea = c.idea;
      const ep = c.episodicConfig?.episodeNumber || 1;
      const series = story.seriesBible || c.episodicConfig?.seriesBible || idea.seriesBible;
      const result = await developStoryFromIdea(
        idea,
        story.package.scenes.length,
        c.targetModel,
        c.dialogLanguage,
        { ...c, resumeDelivery: job.id, customTopic: c.timeTravelUserBrief },
      );
      const image =
        job.stage === 'ready' && result.includedImageRender
          ? await renderStoryboardImageForProject({
              imagePromptJson: result.imagePromptJson,
              scenes: result.scenes,
              bundleRenderToken: result.bundleRenderToken,
              categoryId: idea.categoryId,
              aspectRatio: c.aspectRatio,
              quality: 'medium',
            })
          : undefined;
      const compact = image
        ? await compressDataUrlForMaxDim(image.imageDataUrl, 1408, 0.88).catch(() => image.imageDataUrl)
        : undefined;
      const store = useProjectStore.getState();
      if (!owner || store.ownerId !== owner) throw Error('Akun telah berubah.');
      const parent = store.projects.find((p) => p.id === job.project_id && p.categoryId === idea.categoryId);
      const existing = parent && !parent.completedEpisodes?.[ep] ? parent : undefined;
      const project = existing || store.createProject(idea.title, idea.categoryId);
      if (existing) store.setCurrentProject(existing);
      const completed = { ...project.completedEpisodes };
      const prior = project.activeEpisodeNumber || project.episodicConfig?.episodeNumber || 1;
      if (existing && prior !== ep && !completed[prior] && project.scenes?.length) {
        completed[prior] = buildEpisodeStoryboardSnapshot({
          episodeNumber: prior,
          totalEpisodes: series?.totalEpisodes || ep,
          seriesBible: series,
          episodeTitle: series?.episodesOutline?.[prior - 1]?.title || project.name,
          scenes: project.scenes,
          characters: project.characters,
          worldBible: project.worldBible,
          imagePromptJson: project.masterStoryboardImagePrompt,
          videoPromptJson: project.masterStoryboardVideoPrompt,
          planSummary: project.storyboardPlanSummary,
          validationReport: project.storyboardValidationReport,
          publishingPack: project.publishingPack,
          storyboardRenderedImage: project.storyboardRenderedImage,
          storyboardRenderedAt: project.storyboardRenderedAt,
          storyboardRenderedModel: project.storyboardRenderedModel,
          storyboardRenderedSize: project.storyboardRenderedSize,
        });
      }
      const visual = {
        storyboardRenderedImage: compact,
        storyboardRenderedAt: compact ? new Date().toISOString() : undefined,
        storyboardRenderedModel: image?.modelUsed,
        storyboardRenderedSize: image?.size,
      };
      const snapshot = series
        ? buildEpisodeStoryboardSnapshot({
            ...result,
            ...visual,
            episodeNumber: ep,
            totalEpisodes: series.totalEpisodes,
            episodeTitle: series.episodesOutline?.[ep - 1]?.title,
            seriesBible: series,
          })
        : undefined;
      if (image) setSessionStoryboardLosslessPng(project.id, image.imageDataUrl, ep);
      store.updateCurrentProject({
        ...visual,
        selectedIdea: existing?.selectedIdea || idea,
        userBrief: c.timeTravelUserBrief,
        platform: c.platform,
        contextProfile: {
          ...project.contextProfile,
          dialogLanguage: c.dialogLanguage,
          visualStyle: c.visualStyle,
        },
        cameraMode: c.cameraMode,
        dialogueMode: c.dialogueMode,
        targetModel: c.targetModel,
        referenceLockMode: c.referenceLockMode,
        modelReferenceImage: c.modelImage,
        productReferenceImage: c.productImage,
        coStarReferenceImage: c.coStarImage,
        characters: result.characters,
        worldBible: result.worldBible,
        scenes: result.scenes,
        masterStoryboardImagePrompt: result.imagePromptJson,
        masterStoryboardVideoPrompt: result.videoPromptJson,
        storyboardPlanSummary: result.planSummary,
        storyboardValidationReport: result.validationReport,
        publishingPack: result.publishingPack,
        status: job.stage === 'ready' ? 'completed' : 'draft',
        storyboardIncludeImage: Boolean(result.includedImageRender),
        seriesBible: series,
        activeEpisodeNumber: ep,
        episodicConfig: { ...c.episodicConfig, episodeNumber: ep, seriesBible: series },
        completedEpisodes: snapshot ? { ...completed, [ep]: snapshot } : undefined,
      });
      onOpen(project.id, idea.categoryId);
      if (await waitForStoryboardSave(project.id)) {
        acknowledgeDelivery(job.id);
        setJobs((list) => list.filter((j) => j.id !== job.id));
      } else setError('Hasil sudah terbuka. Simpan ulang di Proyek Saya bila koneksi pulih.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Hasil belum tersedia.');
    } finally {
      activeDeliveries.delete(job.id);
      setOpening('');
    }
  }
  if (busy || !jobs.length) return null;
  return (
    <section className="rounded-xl border border-paper-line bg-white p-4 space-y-3" aria-live="polite">
      <h3 className="font-semibold">Pekerjaan terakhir</h3>
      {jobs.map((j) => (
        <div key={j.id} className="flex flex-wrap items-center gap-3 text-sm">
          <span>
            {new Date(j.created_at).toLocaleTimeString('id-ID')} ·{' '}
            {j.stage === 'error' ? j.message : labels[j.stage]}
          </span>
          {(j.stage === 'ready' || (j.stage === 'error' && j.hasStory)) && (
            <button disabled={!!opening} className="font-semibold underline" onClick={() => void open(j)}>
              {opening === j.id ? 'Membuka…' : j.stage === 'ready' ? 'Buka hasil' : 'Buka draf'}
            </button>
          )}
          {j.stage === 'error' && (
            <button
              onClick={() => {
                if (!j.hasStory) acknowledgeDelivery(j.id);
                setJobs((list) => list.filter((job) => job.id !== j.id));
              }}
            >
              Tutup
            </button>
          )}
        </div>
      ))}
      {error && <p>{error}</p>}
    </section>
  );
}
