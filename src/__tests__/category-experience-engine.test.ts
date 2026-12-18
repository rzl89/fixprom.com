import { describe, expect, it } from 'vitest';
import {
  buildCategoryQualityDirective,
  buildTimeTravelDialogueDirective,
  getIdeaResultPresentation,
  getTimeTravelDialogueReviewCandidates,
  keepReviewedTimeTravelIdeas,
  parseTimeTravelSpokenBeat,
  resolveIdeaCategoryFamily,
  validateGeneratedIdeaStructure,
} from '../lib/flowstoryboard/category-experience-engine.mjs';
import { CONTENT_CATEGORIES } from '../context-engine';

const MAIN_CATEGORIES = CONTENT_CATEGORIES.map((category) => category.id);

describe('Category-adaptive idea result presentation', () => {
  it('provides Indonesian labels for all main Fixprom categories', () => {
    for (const categoryId of MAIN_CATEGORIES) {
      const view = getIdeaResultPresentation(categoryId, 'id');
      expect(view.noun.length).toBeGreaterThan(2);
      expect(view.hookLabel.length).toBeGreaterThan(2);
      expect(view.summaryLabel.length).toBeGreaterThan(2);
      expect(view.sequenceLabel.length).toBeGreaterThan(2);
      expect(view.detailsLabel.length).toBeGreaterThan(2);
      expect(view.actionLabel.length).toBeGreaterThan(2);
      expect(view.intro.length).toBeGreaterThan(8);
      expect(buildCategoryQualityDirective(categoryId)).toContain('CATEGORY-SPECIFIC QUALITY GATE');
      expect(resolveIdeaCategoryFamily(categoryId)).not.toBe('generic');
    }
  });

  it('gives product-story a buyer-focused ad presentation and strict claim rules', () => {
    const view = getIdeaResultPresentation('product-story', 'id');
    const directive = buildCategoryQualityDirective('product-story');
    expect(view.summaryLabel).toBe('Sudut Iklan & Pesan Utama');
    expect(view.sequenceLabel).toBe('Urutan Adegan & Narasi Produk');
    expect(directive).toContain('STRICT PRODUCT FACTUALITY');
    expect(directive).toContain('NATURAL SPOKEN COPY');
    expect(directive).toContain('NO FALSE PROOF');
    expect(directive).toContain('must not merely narrate the camera action');
  });

  it('adds spoken-dialogue, cause-and-effect, and Moon-environment rules to storytelling quality gates', () => {
    const timeTravelRules = buildCategoryQualityDirective('time-travel');
    expect(timeTravelRules).toContain('NATURAL SPOKEN INDONESIAN');
    expect(timeTravelRules).toContain('STORY CAUSE AND EFFECT');
    expect(timeTravelRules).toContain('MOON ENVIRONMENT RULE');
  });

  it('uses linked dialogue and optional silent scenes only for Time Travel', () => {
    const directive = buildTimeTravelDialogueDirective('time-travel-historical');
    expect(directive).toContain('immediately preceding spoken line');
    expect(directive).toContain('A silent scene never resets the chain');
    expect(directive).toContain('reaction only to a new visual event does not count');
    expect(directive).toContain('Plant evidence before a reveal');
    expect(directive).toContain('not every scene should speak');
    expect(directive).toContain('no empty speaker label');
    expect(buildTimeTravelDialogueDirective('time-travel', 'story')).toContain('leave dialogue, narration, voiceoverLine, and voiceTag empty');
    expect(buildTimeTravelDialogueDirective('microdrama')).toBe('');
  });

  it('separates the named Time Travel speaker and leaves visual-only beats alone', () => {
    expect(parseTimeTravelSpokenBeat('Pembeli membalik kain — Pembeli: “Ini motif di kain saya?”')).toEqual({
      visualDesc: 'Pembeli membalik kain',
      speakerLabel: 'Pembeli',
      spokenLine: 'Ini motif di kain saya?',
    });
    expect(parseTimeTravelSpokenBeat('Nara mundur saat canting terangkat.')).toBeNull();
    expect(parseTimeTravelSpokenBeat('Nara mundur — Nara: ""')).toBeNull();
  });

  it('accepts a mix of dialogue and visual reactions without removing the voiced-mode minimum', () => {
    const visualBeats = [
      'Panel 1: Nara keluar dari lorong dan melihat gerobak melintas.',
      'Panel 2: Siti menutup sudut kain dengan telapak tangan.',
      'Panel 3: Nara mundur saat canting bergerak sendiri.',
      'Panel 4: Canting meninggalkan motif daun di sudut kain.',
      'Panel 5: Pembeli membuka lipatan kain lama dan mendekatkannya.',
      'Panel 6: Siti menunjuk motif daun di kedua kain.',
      'Panel 7: Siti menunjukkan buku berisi pola aslinya.',
      'Panel 8: Pembeli meletakkan kain pesanannya di depan Siti.',
    ];
    const idea = {
      title: 'Batik yang Membocorkan Rahasia',
      hook: 'Nara keluar dari lorong dan tiba di sebuah pasar lama.',
      premise: 'Siti menyembunyikan bahwa dialah pembuat motif yang dicari pembeli.',
      conflict: 'Siti takut mengaku kalau dia yang menggambar dan membatik motif itu.',
      ending: 'Pembeli mengenali motif Siti dan memesan langsung kepadanya.',
      storyBeats: visualBeats.map((beat, i) => i === 4
        ? beat + ' — Pembeli: "Ini motif di kain saya?"'
        : i === 5 ? beat + ' — Siti: "Iya, Bu. Yang itu saya yang bikin."' : beat),
    };
    expect(validateGeneratedIdeaStructure(idea, 'time-travel', 8, { requireSpokenLines: true }).valid).toBe(true);
    expect(validateGeneratedIdeaStructure(idea, 'microdrama', 8, { requireSpokenLines: true }).issues).toContain('spoken_dialogue_coverage_low');
    expect(validateGeneratedIdeaStructure({ ...idea, storyBeats: visualBeats }, 'time-travel', 8, { requireSpokenLines: true }).issues).toContain('spoken_dialogue_coverage_low');
    expect(validateGeneratedIdeaStructure({ ...idea, storyBeats: visualBeats }, 'time-travel', 8).valid).toBe(true);
  });

  it('enforces the immediate prior spoken beat across silence without touching other categories', () => {
    const idea = {
      title: 'Siapa yang Menyusun Lontar Raja?',
      hook: 'Vlogger melihat Wira dihentikan di depan pendapa.',
      premise: 'Wira harus menunjukkan cara mengenali urutan daun lontar.',
      conflict: 'Petugas menahan Wira setelah tali bundelnya terlepas.',
      ending: 'Petugas melihat tanda urutan dan mengizinkan Wira masuk.',
      storyBeats: [
        'Panel 1: Vlogger menunjuk bundel — Vlogger: "Daunnya masih urut, Mas?"',
        'Panel 2: Wira membuka bundel di hadapan petugas.',
        'Panel 3: Wira membalik dua daun — Wira: "Ada dua yang tertukar. Lihat tandanya."',
        'Panel 4: Petugas mendekat — Petugas: "Tanda ini yang duluan?"',
      ],
      timeTravelDialogueLinks: [
        { beat: 3, previousBeat: 1, anchor: 'daunnya masih urut', relation: 'answer' },
        { beat: 4, previousBeat: 3, anchor: 'lihat tandanya', relation: 'clarify' },
      ],
    };
    const verify = (candidate = idea, category = 'time-travel') =>
      validateGeneratedIdeaStructure(candidate, category, 4, { requireSpokenLines: true, requireDialogueChain: true });
    expect(verify().valid).toBe(true);
    const [first, second] = idea.timeTravelDialogueLinks;
    for (const badLinks of [
      [],
      [first],
      [{ ...first, previousBeat: 2 }, second],
      [first, { ...second, previousBeat: 1, anchor: 'daunnya masih urut' }],
      [{ ...first, anchor: 'pendapa kerajaan' }, second],
      [first, { ...second, relation: 'same_topic' }],
    ]) {
      expect(verify({ ...idea, timeTravelDialogueLinks: badLinks }).issues)
        .toContain('time_travel_dialogue_chain_invalid');
    }
    expect(verify({ ...idea, timeTravelDialogueLinks: [] }, 'microdrama').valid).toBe(true);
    expect(verify({ ...idea, storyBeats: idea.storyBeats.map((beat, i) => i === 2 ? beat.replace(' — Wira:', '. Wira:') : beat) }).issues)
      .toContain('time_travel_dialogue_chain_invalid');
    expect(validateGeneratedIdeaStructure({
      ...idea,
      storyBeats: idea.storyBeats.map((beat) => beat.split(' — ')[0]),
      timeTravelDialogueLinks: undefined,
    }, 'time-travel', 4, { requireSpokenLines: false, requireDialogueChain: true }).valid).toBe(true);
  });

  it('sends only speech in order to the reviewer and does not approve a missing or ambiguous verdict', () => {
    const first = { storyBeats: [
      'Vlogger menunjukkan lontar — Vlogger: "Daunnya masih urut, Mas?"',
      'Wira meratakan daun di meja.',
      'Wira menunjuk nomor — Wira: "Saya harus segera ke pendapa."',
    ] };
    const second = { storyBeats: [
      first.storyBeats[0], first.storyBeats[1],
      'Wira menunjuk nomor — Wira: "Ada dua yang tertukar."',
    ] };
    const solo = { storyBeats: ['Wira mengangkat lontar — Wira: "Ini dia."'] };
    const ideas = [first, second, solo];
    const candidates = getTimeTravelDialogueReviewCandidates(ideas);
    expect(candidates.map(({ index, lines }) => [index, lines.map(({ beat }) => beat)])).toEqual([[0, [1, 3]], [1, [1, 3]]]);
    expect(candidates[1].lines[1]).toEqual({ beat: 3, speaker: 'Wira', line: 'Ada dua yang tertukar.' });
    expect(keepReviewedTimeTravelIdeas(ideas, candidates, { verdicts: [
      { index: 0, connected: false }, { index: 1, connected: true },
    ] })).toEqual([second, solo]);
    expect(keepReviewedTimeTravelIdeas(ideas, candidates, { verdicts: [
      { index: 1, connected: true }, { index: 1, connected: true },
    ] })).toEqual([solo]);
    expect(keepReviewedTimeTravelIdeas(ideas, candidates)).toEqual([solo]);
  });

  it('rejects Moon scenes that incorrectly attribute movement to wind', () => {
    const lunarIdea = {
      title: 'Bendera Kecil di Bulan',
      hook: 'Dua penjelajah waktu menemukan bendera mereka tersangkut dekat modul pendarat.',
      premise: 'Mereka harus membetulkan bendera tanpa merusak tiang penyangga dan kamera.',
      synopsis: 'Keduanya menemukan kain bendera yang kusut, lalu memeriksa batang penyangga dan tali kamera sebelum memperbaikinya.',
      conflict: 'Tali kamera tersangkut pada tiang sehingga bendera bisa roboh jika ditarik.',
      ending: 'Mereka melepaskan tali, memasang ulang kain, lalu melihat modul pendarat mulai turun.',
      storyBeats: [
        'Panel 1: Dina melihat bendera kecil di dekat modul pendarat. Dina: "Rak, lihat bendera kita!"',
        'Panel 2: Raka memeriksa batang penyangga yang menahan kain. Raka: "Bagian atasnya terpasang terbalik."',
        'Panel 3: Dina melihat tali kamera melilit tiang. Dina: "Eh, tali kameraku nyangkut di sini."',
        'Panel 4: Raka menahan tiang sambil Dina membuka pengait. Raka: "Pegang dulu, aku lepas talinya."',
        'Panel 5: Pengait terlepas dan tiang kembali tegak. Dina: "Sudah! Tiangnya aman."',
        'Panel 6: Mereka memasang kain pada batang horizontal. Raka: "Sekarang masukkan ujung kainnya ke sini."',
        'Panel 7: Bendera kembali terpasang rapi dan Dina mengambil foto. Dina: "Nah, sekarang sudah benar."',
        'Panel 8: Modul pendarat mulai terlihat mendekat dari kejauhan. Raka: "Lihat ke belakang, modulnya mulai turun!"',
      ],
    };
    expect(validateGeneratedIdeaStructure(lunarIdea, 'time-travel', 8, { requireSpokenLines: true }).valid).toBe(true);

    const contradictoryIdea = {
      ...lunarIdea,
      storyBeats: lunarIdea.storyBeats.map((beat, index) =>
        index === 2 ? beat.replace('tali kamera melilit tiang', 'bendera berkibar tertiup angin') : beat
      ),
    };
    const report = validateGeneratedIdeaStructure(contradictoryIdea, 'time-travel', 8, { requireSpokenLines: true });
    expect(report.valid).toBe(false);
    expect(report.issues).toContain('moon_environment_wind_contradiction');
  });

  it('rejects sparse, duplicated, and mechanically phrased spoken dialogue', () => {
    const idea = {
      title: 'Kunci yang Hilang',
      hook: 'Pintu studio terkunci saat semua orang sudah harus pulang.',
      premise: 'Dua rekan harus mencari kunci cadangan sebelum penjaga menutup gedung.',
      synopsis: 'Mereka memeriksa meja, mengingat siapa yang terakhir memakai kunci, lalu menemukan kunci tertinggal di tas kamera.',
      conflict: 'Pintu terkunci dan kunci cadangan tidak ada di tempat biasanya.',
      ending: 'Mereka menemukan kunci di tas kamera dan bisa meninggalkan studio bersama-sama.',
      storyBeats: [
        'Panel 1: Dina menarik gagang pintu yang terkunci. Dina: "Lho, kok nggak bisa dibuka?"',
        'Panel 2: Raka memeriksa saku dan meja. Raka: "Kunci cadangannya nggak ada."',
        'Panel 3: Dina melihat tas kamera tergeletak. Dina: "Mungkin tadi masuk ke tas."',
        'Panel 4: Raka membuka tas dan mengeluarkan kunci. Raka: "Ketemu! Ada di kantong depan."',
        'Panel 5: Dina memeriksa gagang pintu. Dina: "Coba sekarang, ya."',
        'Panel 6: Raka memasukkan kunci ke lubang pintu. Raka: "Aku lepasan kuncinya."',
        'Panel 7: Pintu akhirnya terbuka dan mereka tersenyum lega. Dina: "Akhirnya bisa pulang."',
        'Panel 8: Mereka berjalan keluar dan mematikan lampu studio. Raka: "Ayo, sebelum gedung dikunci."',
      ],
    };
    const report = validateGeneratedIdeaStructure(idea, 'microdrama', 8, { requireSpokenLines: true });
    expect(report.valid).toBe(false);
    expect(report.issues).toContain('unnatural_spoken_indonesian');
  });

  it('adapts subcategories using their parent category family', () => {
    expect(resolveIdeaCategoryFamily('affiliate-before-after')).toBe('affiliate');
    expect(resolveIdeaCategoryFamily('edu-history')).toBe('education');
    expect(resolveIdeaCategoryFamily('repair-home-drywall')).toBe('howto');
    expect(resolveIdeaCategoryFamily('microdrama-thriller')).toBe('drama');
    expect(resolveIdeaCategoryFamily('stickman-comedy')).toBe('comedy');
  });

  it('provides English labels when the UI language is English', () => {
    expect(getIdeaResultPresentation('howto-cooking', 'en').noun).toBe('Tutorial & Practical Ideas');
  });
});

describe('Category-aware generated idea structure gate', () => {
  const goodIdea = {
    title: 'Cara Membersihkan Kerak pada Panci',
    hook: 'Lihat perubahan panci ini setelah dibersihkan dengan cara yang tepat.',
    premise: 'Membersihkan kerak membandel dengan langkah yang praktis.',
    synopsis: 'Mulai dari kondisi panci, alat yang diperlukan, langkah pembersihan, hingga hasil akhir yang dapat diperiksa.',
    storyBeats: Array.from({ length: 8 }, (_, i) => `Panel ${i + 1}: Langkah dan perubahan yang terlihat jelas pada proses.`),
  };

  it('accepts a complete idea with the requested beat count', () => {
    expect(validateGeneratedIdeaStructure(goodIdea, 'howto-cooking', 8).valid).toBe(true);
  });

  it('rejects an idea missing required structure instead of showing incomplete filler', () => {
    const report = validateGeneratedIdeaStructure({ title: 'x', hook: '', storyBeats: [] }, 'microdrama', 8);
    expect(report.valid).toBe(false);
    expect(report.issues).toContain('missing_opening_hook');
    expect(report.issues).toContain('wrong_beat_count');
  });

  it('requires natural voiceover coverage for product-story ad concepts', () => {
    const productIdea = {
      title: 'Detail Gaun yang Terlihat Anggun',
      hook: 'Model gaun panjang yang tampil rapi untuk acara spesial.',
      premise: 'Iklan menonjolkan tampilan utuh, detail kancing, dan pilihan styling yang relevan.',
      synopsis: 'Gaun panjang ini punya tampilan yang mudah dipadukan untuk acara pilihanmu. Detail kancing dan motifnya terlihat jelas dari dekat. Cek informasi bahan serta ukuran pada deskripsi produk sebelum memilih.',
      storyBeats: Array.from({ length: 9 }, (_, i) =>
        `Panel ${i + 1} [Adegan ${i + 1}]: Visual: tampilan produk dengan sudut yang berbeda — VO: "Pilih detail yang paling sesuai dengan gayamu."`
      ),
    };
    expect(validateGeneratedIdeaStructure(productIdea, 'product-story', 9).valid).toBe(true);
    const missingVoiceover = validateGeneratedIdeaStructure({
      ...productIdea,
      storyBeats: productIdea.storyBeats.map((beat, i) => i < 3 ? beat.replace(/ — VO: "[^"]+"/, '') : beat),
    }, 'product-story', 9);
    expect(missingVoiceover.issues).toContain('product_story_voiceover_incomplete');
  });

  it('allows product-story concepts to remain visual-only when audio is disabled', () => {
    const report = validateGeneratedIdeaStructure({
      title: 'Tampilan Produk Minimalis',
      hook: 'Perlihatkan bentuk produk dengan cepat.',
      premise: 'Fokus pada tampilan produk dan detail yang terlihat.',
      synopsis: 'Ringkasan konsep visual tanpa narasi suara.',
      storyBeats: Array.from({ length: 4 }, (_, i) => `Panel ${i + 1}: Visual produk yang jelas.`),
    }, 'product-story', 4, { requireVoiceover: false });
    expect(report.valid).toBe(true);
  });

  it('requires a usable full script for affiliate promotion', () => {
    const report = validateGeneratedIdeaStructure({ ...goodIdea, synopsis: 'Singkat.' }, 'affiliate-marketing', 8);
    expect(report.issues).toContain('affiliate_script_too_short');
  });
});
