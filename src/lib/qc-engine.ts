import type { Scene, QCResult, QCIssue, QCStatus } from '@/types';
import { getModelCapability } from './model-catalog';
import { normalizeCategoryId } from '@/lib/flowstoryboard/category-aliases.mjs';

interface QCValidationOptions {
  scenes: Scene[];
  expectedSceneCount?: number;
  targetModelId?: string;
  categoryId?: string;
}

const DIALOGUE_STOPWORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'aku', 'kamu', 'gue', 'lo',
  'saya', 'kita', 'kami', 'dia', 'mau', 'akan', 'sudah', 'udah', 'belum', 'ada',
  'dengan', 'untuk', 'karena', 'tapi', 'kalau', 'bisa', 'tidak', 'nggak', 'gak',
  'aja', 'deh', 'sih', 'kok', 'ya', 'eh', 'kan', 'lah', 'pun', 'pada', 'juga',
  'sangat', 'lebih', 'lagi', 'sama', 'the', 'and', 'you', 'your', 'with', 'that',
]);

const DIALOGUE_RESPONSE_MARKERS =
  /\b(eh|tapi|jadi|makanya|kok|kenapa|gimana|serius|tunggu|sebentar|denger|dengar|lihat|liat|bukan|nggak|gak|tidak|belum|iya|ya|siap|oke|ok|baik|hati|jangan|awas|nanti|makasih)\b/i;

const CAMERA_IN_DIALOGUE =
  /\b(kamera|close[ -]?up|medium shot|wide shot|cut to|zoom|pan to|angle|frame)\b/i;

function normalizeDialogueLine(line: string): string {
  return line
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function significantDialogueWords(line: string): Set<string> {
  return new Set(
    normalizeDialogueLine(line)
      .split(' ')
      .filter((word) => word.length > 2 && !DIALOGUE_STOPWORDS.has(word))
  );
}

/** Heuristik khusus microdrama: dialog berantai, tidak berulang, dan mudah diucapkan. */
function checkMicrodramaDialogue(scenes: Scene[], issues: QCIssue[]): void {
  const seenLines = new Map<string, number>();
  let previous: { words: Set<string>; sceneNumber: number; wasQuestion: boolean } | null = null;

  for (const scene of scenes) {
    const rawDialogue = String(scene.dialogue || '').trim();
    if (!rawDialogue) {
      previous = null;
      continue;
    }

    const lines = rawDialogue.split(/\n+/).map((line) => line.trim()).filter(Boolean);
    if (lines.length > 3) {
      issues.push({
        field: `scenes[${scene.sceneNumber - 1}].dialogue`,
        severity: 'REVIEW',
        message: `Adegan ${scene.sceneNumber}: dialog menumpuk (${lines.length} baris).`,
        suggestion: 'Pecah ke beberapa panel atau pertahankan maksimal 3 baris per adegan.',
      });
    }

    for (const line of lines) {
      const wordCount = line.split(/\s+/).filter(Boolean).length;
      if (wordCount > 12) {
        issues.push({
          field: `scenes[${scene.sceneNumber - 1}].dialogue`,
          severity: 'REVIEW',
          message: `Adegan ${scene.sceneNumber}: satu baris dialog ${wordCount} kata, terlalu panjang.`,
          suggestion: 'Pecah menjadi kalimat 4-10 kata agar mudah diucapkan dan di-lip-sync.',
        });
      }

      const normalized = normalizeDialogueLine(line);
      const repeatedIn = seenLines.get(normalized);
      if (repeatedIn !== undefined) {
        issues.push({
          field: `scenes[${scene.sceneNumber - 1}].dialogue`,
          severity: 'REVIEW',
          message: `Adegan ${scene.sceneNumber}: dialog mengulang baris dari adegan ${repeatedIn}.`,
          suggestion: 'Ganti dengan reaksi baru atau hapus baris yang mengulang informasi.',
        });
      } else {
        seenLines.set(normalized, scene.sceneNumber);
      }

      if (CAMERA_IN_DIALOGUE.test(line) || /^\(.+\)$/.test(line)) {
        issues.push({
          field: `scenes[${scene.sceneNumber - 1}].dialogue`,
          severity: 'REVIEW',
          message: `Adegan ${scene.sceneNumber}: dialog berisi arahan kamera/gerakan, bukan ucapan.`,
          suggestion: 'Pindahkan arahan kamera ke summary atau field aksi; dialog hanya berisi ucapan.',
        });
      }

      const words = significantDialogueWords(line);
      if (
        previous &&
        previous.sceneNumber !== scene.sceneNumber &&
        words.size >= 2 &&
        previous.words.size >= 2
      ) {
        const sharesSubject = [...words].some((word) => previous?.words.has(word));
        const reacts =
          DIALOGUE_RESPONSE_MARKERS.test(line) || line.includes('?') || previous.wasQuestion;
        if (!sharesSubject && !reacts) {
          issues.push({
            field: `scenes[${scene.sceneNumber - 1}].dialogue`,
            severity: 'REVIEW',
            message: `Adegan ${scene.sceneNumber}: dialog tampak tidak menyambung dengan baris sebelumnya.`,
            suggestion:
              'Pastikan baris ini menjawab, membantah, atau bereaksi terhadap baris sebelumnya; satu fakta baru per baris.',
          });
        }
      }
      previous = { words, sceneNumber: scene.sceneNumber, wasQuestion: line.includes('?') };
    }
  }
}

export function runQualityControl(options: QCValidationOptions): QCResult {
  const { scenes, expectedSceneCount, targetModelId = 'universal-neutral', categoryId = '' } = options;
  const issues: QCIssue[] = [];

  // Check 1: Scene Count exact match
  if (expectedSceneCount && scenes.length !== expectedSceneCount) {
    issues.push({
      field: 'sceneCount',
      severity: 'FAIL',
      message: `Jumlah adegan (${scenes.length}) tidak sesuai target storyboard yang diminta (${expectedSceneCount}).`,
      suggestion: `Tambahkan atau pangkas adegan hingga tepat ${expectedSceneCount} scene.`,
    });
  }

  // Check 2: Sequential numbering and no duplicates
  const seenNumbers = new Set<number>();
  scenes.forEach((scene, index) => {
    const expectedNum = index + 1;
    if (scene.sceneNumber !== expectedNum) {
      issues.push({
        field: `scenes[${index}].sceneNumber`,
        severity: 'REVIEW',
        message: `Nomor adegan (${scene.sceneNumber}) tidak berurutan (ekspektasi: ${expectedNum}).`,
        suggestion: `Urutkan nomor scene secara bertahap mulai dari 1.`,
      });
    }
    if (seenNumbers.has(scene.sceneNumber)) {
      issues.push({
        field: `scenes[${index}].duplicate`,
        severity: 'FAIL',
        message: `Ditemukan nomor adegan duplikat: ${scene.sceneNumber}.`,
        suggestion: `Pastikan setiap adegan memiliki nomor unik.`,
      });
    }
    seenNumbers.add(scene.sceneNumber);

    // Check 3: Mandatory fields
    if (!scene.beatTitle?.trim()) {
      issues.push({
        field: `scenes[${index}].beatTitle`,
        severity: 'FAIL',
        message: `Adegan ${scene.sceneNumber}: Beat title tidak boleh kosong.`,
      });
    }
    if (!scene.summary?.trim()) {
      issues.push({
        field: `scenes[${index}].summary`,
        severity: 'FAIL',
        message: `Adegan ${scene.sceneNumber}: Summary cerita tidak boleh kosong.`,
      });
    }
    if (!scene.imagePrompt?.trim()) {
      issues.push({
        field: `scenes[${index}].imagePrompt`,
        severity: 'FAIL',
        message: `Adegan ${scene.sceneNumber}: Image prompt tidak boleh kosong.`,
      });
    }
    if (!scene.videoPrompt?.trim()) {
      issues.push({
        field: `scenes[${index}].videoPrompt`,
        severity: 'FAIL',
        message: `Adegan ${scene.sceneNumber}: Video prompt tidak boleh kosong.`,
      });
    }

    // Check 4: Location clarity
    if (!scene.location?.description?.trim() || !scene.location?.environmentType) {
      issues.push({
        field: `scenes[${index}].location`,
        severity: 'REVIEW',
        message: `Adegan ${scene.sceneNumber}: Detail lokasi atau tipe lingkungan belum lengkap.`,
        suggestion: 'Tentukan tipe lokasi (indoor/outdoor/urban) dan pencahayaan spesifik.',
      });
    }

    // Check 5: Continuity anchors
    if (!scene.continuityAnchors || scene.continuityAnchors.length === 0) {
      issues.push({
        field: `scenes[${index}].continuityAnchors`,
        severity: 'REVIEW',
        message: `Adegan ${scene.sceneNumber}: Tidak memiliki continuity anchors (penjaga konsistensi kostum/karakter).`,
        suggestion: 'Tambahkan jangkar konsistensi visual (misal: "karakter memakai jaket denim yang sama").',
      });
    }

    // Check 6: Prompt Contradiction Check (Image vs Video)
    const imgPromptLower = (scene.imagePrompt || '').toLowerCase();
    const vidPromptLower = (scene.videoPrompt || '').toLowerCase();

    const isNightInImg = imgPromptLower.includes('night') || imgPromptLower.includes('midnight') || imgPromptLower.includes('dark evening');
    const isDayInVid = vidPromptLower.includes('bright sunny noon') || vidPromptLower.includes('midday sun');

    if (isNightInImg && isDayInVid) {
      issues.push({
        field: `scenes[${index}].promptContradiction`,
        severity: 'FAIL',
        message: `Adegan ${scene.sceneNumber}: Kontradiksi waktu antara Image Prompt (Malam) dan Video Prompt (Siang).`,
        suggestion: 'Sinkronkan waktu pencahayaan (time of day) antara image prompt dan video prompt.',
      });
    }

    // Check 7: Dialogue reasonable length check
    if (scene.dialogue && scene.dialogue.length > 250) {
      issues.push({
        field: `scenes[${index}].dialogue`,
        severity: 'REVIEW',
        message: `Adegan ${scene.sceneNumber}: Dialog cukup panjang (${scene.dialogue.length} karakter) untuk adegan video pendek.`,
        suggestion: 'Pertimbangkan meringkas dialog agar pas dengan estimasi durasi scene 5-10 detik.',
      });
    }
  });

  // Check 8: Model Capability compliance check
  const modelCap = getModelCapability(targetModelId);
  if (modelCap.dialogueLipSync === false) {
    const hasDialogue = scenes.some((s) => s.dialogue && s.dialogue.trim().length > 0);
    if (hasDialogue) {
      issues.push({
        field: 'modelCapability.dialogue',
        severity: 'REVIEW',
        message: `Model target "${modelCap.displayName}" belum mendukung native dialogue lip-sync secara resmi.`,
        suggestion: 'Dialog akan diproduksi sebagai audio terpisah atau overlay caption narasi.',
      });
    }
  }

  // Check 9: Microdrama dialogue chain, repetition, and readability
  if (normalizeCategoryId(categoryId) === 'microdrama') {
    checkMicrodramaDialogue(scenes, issues);
  }

  // Derive overall status
  let overallStatus: QCStatus = 'PASS';
  if (issues.some((i) => i.severity === 'FAIL')) {
    overallStatus = 'FAIL';
  } else if (issues.some((i) => i.severity === 'REVIEW')) {
    overallStatus = 'REVIEW';
  }

  return {
    overallStatus,
    issues,
    checkedAt: new Date().toISOString(),
  };
}
