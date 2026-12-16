import { describe, it, expect } from 'vitest';
import {
  buildStoryDNA,
  scoreStorySimilarity,
  resolveStoryEpisodeCount,
  buildStoryCreativityDirective,
  storyDnaToText,
} from '../lib/flowstoryboard/story-novelty-engine.mjs';

describe('Dynamic Story Engine and persistent Story DNA', () => {
  it('creates a multi-axis Story DNA fingerprint from generated story fields', () => {
    const dna = buildStoryDNA({
      title: 'Surat dari Kamar Kos Nomor Tujuh',
      premise: 'Mahasiswi menemukan pesan suara dari penghuni lama yang menghilang.',
      conflict: 'Mencari kebenaran sambil melindungi teman sekamarnya.',
      protagonistDrive: 'Membuktikan teman tidak bersalah.',
      characterDynamics: ['sahabat sekamar', 'pemilik kos dan penyewa'],
      twistMechanism: 'Pesan suara ternyata direkam oleh tokoh yang masih berada di lokasi.',
      suggestedLocation: 'Rumah kos di kota kecil Jawa Tengah',
      ending: 'Open ending dengan petunjuk baru.',
      genreMix: ['misteri', 'thriller', 'drama persahabatan'],
      themes: ['kepercayaan', 'rasa bersalah'],
    }, { storyFormat: 'mini_series', totalEpisodes: 5 });

    expect(dna.version).toBe(1);
    expect(dna.storyFormat).toBe('mini_series');
    expect(dna.totalEpisodes).toBe(5);
    expect(dna.genreMix).toContain('misteri');
    expect(dna.twistMechanism).toContain('Pesan suara');
    expect(storyDnaToText(dna)).toContain('Rumah kos');
    expect(dna.fingerprint.length).toBeGreaterThan(20);
  });

  it('scores a repeated premise higher than a story using different causal mechanics', () => {
    const original = {
      title: 'Uang Kas Hilang di Warung',
      premise: 'Dua saudara berselisih tentang uang kas warung keluarga.',
      storyDNA: {
        genreMix: ['drama keluarga', 'misteri'],
        conflictEngine: 'Dua saudara berselisih tentang uang kas warung keluarga.',
        protagonistDrive: 'Menjaga warung peninggalan ibu.',
        characterDynamics: ['dua saudara'],
        twistMechanism: 'Buku catatan memperlihatkan transaksi dilakukan untuk biaya obat ibu.',
        setting: 'Warung keluarga di kampung kota',
        endingType: 'rekonsiliasi keluarga',
      },
    };
    const similar = {
      title: 'Catatan Kas Ibu',
      premise: 'Dua saudara berdebat tentang uang kas warung keluarga.',
      storyDNA: original.storyDNA,
    };
    const different = {
      title: 'Siaran Radio Tengah Malam',
      premise: 'Teknisi radio desa menerima panggilan dari masa depan saat listrik padam.',
      storyDNA: {
        genreMix: ['science fiction', 'thriller'],
        conflictEngine: 'Siaran radio mengirim pesan yang mengubah kejadian berikutnya.',
        protagonistDrive: 'Mencegah kecelakaan sebelum terjadi.',
        characterDynamics: ['teknisi dan penelepon anonim'],
        twistMechanism: 'Penelepon adalah versi masa depan sang teknisi.',
        setting: 'Studio radio komunitas di pesisir',
        endingType: 'bittersweet',
      },
    };

    expect(scoreStorySimilarity(original, similar)).toBeGreaterThan(0.72);
    expect(scoreStorySimilarity(original, different)).toBeLessThan(0.35);
  });

  it('auto-selects the Short Drama Studio season presets (4/8/12) for microdrama and keeps legacy manual counts', () => {
    const simple = 'Seorang penjaga warung harus memilih antara menutup usaha atau menolong pelanggan yang tertinggal dompet.';
    const layered = Array(210).fill('keluarga tetangga sekolah pekerjaan rahasia hubungan pilihan konsekuensi penyelidikan').join(' ');

    expect(resolveStoryEpisodeCount({ storyFormat: 'microdrama', episodeCountMode: 'auto', premise: simple })).toBe(4);
    expect(resolveStoryEpisodeCount({ storyFormat: 'microdrama', episodeCountMode: 'auto', premise: layered })).toBe(12);
    expect(resolveStoryEpisodeCount({ storyFormat: 'mini_series', episodeCountMode: 'auto', premise: simple })).toBe(4);
    expect(resolveStoryEpisodeCount({ storyFormat: 'mini_series', episodeCountMode: 'auto', premise: layered })).toBe(12);
    expect(resolveStoryEpisodeCount({ storyFormat: 'microdrama', episodeCountMode: 'manual', totalEpisodes: 12 })).toBe(12);
    expect(resolveStoryEpisodeCount({ storyFormat: 'mini_series', episodeCountMode: 'manual', totalEpisodes: 7 })).toBe(7);
    expect(resolveStoryEpisodeCount({ storyFormat: 'microdrama', episodeCountMode: 'manual', totalEpisodes: 1 })).toBe(1);
  });

  it('builds format-specific creative rules with recognizable Indonesian social settings', () => {
    const micro = buildStoryCreativityDirective({ storyFormat: 'microdrama', totalEpisodes: 2, episodeCountMode: 'manual' });
    const series = buildStoryCreativityDirective({ storyFormat: 'mini_series', totalEpisodes: 7, episodeCountMode: 'manual' });

    expect(micro).toContain('MICRODRAMA');
    expect(micro).toContain('warung');
    expect(micro).toContain('twist mechanism');
    expect(series).toContain('MINI SERIES');
    expect(series).toContain('A/B storylines');
    expect(series).toContain('7');
  });
});
