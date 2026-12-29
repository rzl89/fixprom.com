export interface VideoTextClip {
  panel: number;
  endPanel?: number;
  time: string;
  durationSeconds: number | null;
  promptText: string;
}
export interface VideoTextExport {
  fullText: string;
  clips: VideoTextClip[];
  warnings: string[];
  editingSpeechText?: string;
}
export function buildVideoTextExport(video: unknown, image?: unknown, options?: {includeVoiceover?: boolean}): VideoTextExport;
