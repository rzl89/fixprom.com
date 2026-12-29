/**
 * Fixprom — Shared Category Template Ideas & Archetype-Specific Variation Engine
 * Pure ES Module (Browser + Node Serverless: Web Studio, /api/generate, /api/mcp, Quick Studio Widget).
 *
 * Guarantees:
 * 1. Strict per-category isolation (no template from category A ever appears in category B).
 * 2. Archetype-specific variation axes (storytelling != howto_education != kids != what_if != visual_sensory != commercial).
 * 3. Every call can generate a fresh variationSeed so two users picking the same template receive distinct storyboards
 *    while staying locked to the selected template's core context.
 */

import {
  FANTASY_IDEA_GROUPS,
  FANTASY_MYTHOLOGY_IDEAS,
} from '../../data/fantasy-mythology-ideas.mjs';
import {
  MYSTERY_HORROR_IDEA_GROUPS,
  MYSTERY_HORROR_IDEAS,
} from '../../data/mystery-horror-ideas.mjs';
import {
  EDUCATIONAL_FACTS_IDEA_GROUPS,
  EDUCATIONAL_FACTS_IDEAS,
} from '../../data/educational-facts-ideas.mjs';
import {
  WHAT_IF_IDEA_GROUPS,
  WHAT_IF_IDEAS,
} from '../../data/what-if-ideas.mjs';
import { animalHumanlikeTheme, isAnimalHumanlike } from './animal-humanlike.mjs';
import { webSubcategories } from './web-subcategories.mjs';

export const VARIATION_AXES = Object.freeze({
  storytelling: Object.freeze({
    'Sudut pandang / karakter': Object.freeze([
      'sudut pandang tokoh pendamping yang polos',
      'tokoh utama dengan kebiasaan kecil yang unik',
      'dua tokoh dengan tujuan berbeda yang terpaksa bekerja sama',
      'tokoh utama yang meragukan pilihannya sendiri',
    ]),
    'Latar spesifik': Object.freeze([
      'ruang sempit saat hujan sore',
      'tempat ramai menjelang pergantian waktu',
      'sudut kota atau desa yang tenang di pagi hari',
      'lorong atau halaman terbuka dengan pencahayaan kontras',
    ]),
    'Pemicu konflik': Object.freeze([
      'benda kecil yang tertukar atau hilang',
      'janji sederhana yang tiba-tiba sulit ditepati',
      'kesalahpahaman dari satu kalimat singkat',
      'batas waktu mendadak yang memaksa keputusan cepat',
    ]),
    'Arah penutup': Object.freeze([
      'twist ringan yang membalik dugaan awal',
      'penyelesaian hangat yang mengubah sikap tokoh',
      'akhir tak terduga namun masuk akal secara emosional',
      'momen lega kecil setelah ketegangan memuncak',
    ]),
  }),
  howto_education: Object.freeze({
    'Masalah harian': Object.freeze([
      'kendala yang sering dialami pemula saat waktu terbatas',
      'kesalahan umum yang bikin hasil berantakan atau gagal',
      'cara sederhana tanpa peralatan mahal atau rumit',
      'tips praktis agar hasil lebih tahan lama dan rapi',
    ]),
    'Urutan penyampaian': Object.freeze([
      'mulai dari hasil akhir lalu bongkar langkah singkatnya',
      'bandingkan cara keliru vs cara yang benar secara langsung',
      'tantangan cepat dalam beberapa tahap ringkas',
      'bongkar satu trik kunci yang jarang disadari orang',
    ]),
    'Detail bahan / objek': Object.freeze([
      'gunakan bahan atau barang rumahan yang berbeda',
      'sorot satu detail tekstur atau ukuran sebagai pembuktian',
      'ubah skala pengerjaan agar langsung mudah ditiru',
      'tambahkan satu trik pengganti yang hemat dan realistis',
    ]),
    'Hasil akhir / bukti': Object.freeze([
      'uji langsung hasil akhirnya di depan kamera',
      'tunjukkan perbandingan sebelum dan sesudah secara jelas',
      'sorot detail keberhasilan di jarak dekat',
      'tutup dengan satu pengingat singkat agar tidak gagal',
    ]),
  }),
  kids: Object.freeze({
    'Sifat tokoh cilik': Object.freeze([
      'tokoh kecil yang sangat penasaran dan ceria',
      'tokoh pemalu yang belajar berani mencoba hal baru',
      'sahabat yang suka berbagi ide lucu dan kreatif',
      'tokoh ceroboh yang malah menemukan solusi pintar',
    ]),
    'Kejadian lucu ramah anak': Object.freeze([
      'benda sehari-hari yang berubah jadi kejutan menggemaskan',
      'salah kira kecil yang berakhir tawa bersama',
      'petualangan mini mencari sesuatu yang hilang di sekitar rumah atau taman',
      'permainan sederhana yang memicu kejar-kejaran ceria',
    ]),
    'Latar penuh warna': Object.freeze([
      'taman bunga cerah dengan hewan-hewan kecil ramah',
      'kamar mainan hangat dengan warna pastel lembut',
      'kebun belakang atau pinggir sungai kecil yang aman',
      'halaman sekolah ceria di bawah langit pagi biru',
    ]),
    'Pesan baik': Object.freeze([
      'pentingnya jujur dan meminta maaf dengan tulus',
      'serunya berbagi dan membantu teman',
      'percaya diri mencoba meski awalnya takut',
      'menjaga kebersihan dan menyayangi sekitar',
    ]),
  }),
  what_if: Object.freeze({
    'Skala dampak': Object.freeze([
      'dampak langsung pada satu orang di aktivitas harian',
      'perubahan mengejutkan di satu lingkungan kota',
      'efek berantai yang terasa dalam 24 jam pertama',
      'perbandingan kehidupan sebelum dan sesudah perubahan',
    ]),
    'Skenario pemicu': Object.freeze([
      'muncul tepat di tengah rutinitas pagi biasa',
      'mulai dari gejala kecil yang awalnya diabaikan',
      'terjadi serentak di tempat umum yang penuh orang',
      'disadari pertama kali lewat satu benda sederhana',
    ]),
    'Konsekuensi tak terduga': Object.freeze([
      'aturan lama mendadak tidak berlaku lagi',
      'kebutuhan sepele berubah jadi sangat berharga',
      'kebiasaan baru yang lucu tapi masuk akal terbentuk',
      'tantangan baru muncul justru dari efek samping positifnya',
    ]),
    'Penutup reflektif': Object.freeze([
      'akhir yang membuka pertanyaan seru bagi penonton',
      'gambaran ironis yang mudah diingat',
      'skenario masa depan dekat yang terasa nyata',
      'kilas balik singkat betapa berharganya kondisi normal',
    ]),
  }),
  visual_sensory: Object.freeze({
    'Waktu & pencahayaan': Object.freeze([
      'cahaya emas pagi yang lembut dan bersih',
      'suasana teduh mendung dengan pantulan sejuk',
      'sinar senja hangat dengan bayangan panjang',
      'lampu hangat malam yang tenang dan intim',
    ]),
    'Fokus tekstur & gerak': Object.freeze([
      'gerakan lambat menyorot detail permukaan dan kilau',
      'kontras bagian kasar dan bagian yang sudah halus/bersih',
      'ritme tetesan, uap, atau serbuk halus di jarak dekat',
      'transisi mulus dari berantakan menuju simetris rapi',
    ]),
    'Nuansa suara / atmosfer': Object.freeze([
      'suara gesekan, klik, atau aliran air yang tajam dan jernih',
      'hening alami dengan bunyi latar lembut yang menenangkan',
      'perpaduan ritme ketukan kerja yang teratur',
      'suasana ruang hangat dengan gema ringan',
    ]),
    'Sudut pengambilan': Object.freeze([
      'macro close-up sebagai pembuka lalu melebar perlahan',
      'sudut atas simetris (top-down) yang memanjakan mata',
      'kamera sejajar permukaan menyusuri detail objek',
      'bingkai statis tenang dengan perubahan visual utama di tengah',
    ]),
  }),
  commercial: Object.freeze({
    'Sudut kebutuhan pembeli': Object.freeze([
      'masalah kecil sehari-hari yang bikin jengkel lalu teratasi',
      'momen pembuktian cepat saat dipakai langsung',
      'perbandingan praktis sebelum dan sesudah memakai produk',
      'ulasan jujur satu keunggulan yang paling terasa',
    ]),
    'Suasana pemakaian': Object.freeze([
      'aktivitas rumah tangga pagi yang sibuk',
      'perjalanan atau pemakaian di luar ruangan',
      'meja kerja atau ruang santai sehari-hari',
      'persiapan cepat sebelum pergi',
    ]),
    'Bukti visual': Object.freeze([
      'close-up tekstur, bahan, atau ukuran produk di tangan',
      'demo fungsi utama dalam satu gerakan jelas',
      'detail kerapian atau hasil akhir setelah dipakai',
      'uji ketahanan sederhana yang relevan dengan produk',
    ]),
    Penutup: Object.freeze([
      'ajak penonton mengecek sendiri detail produknya',
      'sorot kepuasan setelah masalah terselesaikan',
      'tampilkan tampilan akhir produk secara rapi',
      'ringkas satu manfaat utama dalam kalimat natural',
    ]),
  }),
});

export function resolveVariationArchetype(categoryId = '') {
  const id = String(categoryId || '').trim().toLowerCase();
  if (id === 'product-story' || id === 'affiliate-marketing') return 'commercial';
  if (id.includes('kids') || id === 'kids-animation') return 'kids';
  if (id === 'what-if') return 'what_if';
  if (
    id.startsWith('howto-') ||
    id.includes('education') ||
    id.includes('science') ||
    id.includes('productivity')
  ) {
    return 'howto_education';
  }
  if (
    id === 'scenic-aesthetic' ||
    id === 'satisfying-restoration' ||
    id === 'ai-transformation' ||
    id.includes('asmr') ||
    id.includes('food')
  ) {
    return 'visual_sensory';
  }
  return 'storytelling';
}

export function makeVariationSeed() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Returns strictly category-isolated template groups for Node/MCP and Web runtimes.
 */
export function getSharedTemplateIdeasForCategory(categoryId = '', lang = 'id') {
  const id = String(categoryId || '').trim();
  if (!id) return [];

  if (id === 'fantasy-mythology') {
    return FANTASY_IDEA_GROUPS.map((group) => ({
      id: group.id,
      label: lang === 'en' ? group.labelEn : group.labelId,
      items: FANTASY_MYTHOLOGY_IDEAS.filter((item) => item.group === group.id).map((item) => ({
        id: item.id,
        groupId: group.id,
        groupLabel: lang === 'en' ? group.labelEn : group.labelId,
        label: lang === 'en' ? item.titleEn : item.titleId,
        description: item.storyIdeaId,
        badge: item.eraBadge,
      })),
    })).filter((g) => g.items.length > 0);
  }

  if (id === 'mystery-horror') {
    return MYSTERY_HORROR_IDEA_GROUPS.map((group) => ({
      id: group.id,
      label: lang === 'en' ? group.labelEn : group.labelId,
      items: MYSTERY_HORROR_IDEAS.filter((item) => item.group === group.id).map((item) => ({
        id: item.id,
        groupId: group.id,
        groupLabel: lang === 'en' ? group.labelEn : group.labelId,
        label: lang === 'en' ? item.titleEn : item.titleId,
        description: item.storyIdeaId,
        badge: item.badge,
      })),
    })).filter((g) => g.items.length > 0);
  }

  if (id === 'educational-facts') {
    return EDUCATIONAL_FACTS_IDEA_GROUPS.map((group) => ({
      id: group.id,
      label: lang === 'en' ? group.labelEn : group.labelId,
      items: EDUCATIONAL_FACTS_IDEAS.filter((item) => item.group === group.id).map((item) => ({
        id: item.id,
        groupId: group.id,
        groupLabel: lang === 'en' ? group.labelEn : group.labelId,
        label: lang === 'en' ? item.titleEn : item.titleId,
        description: item.storyIdeaId,
        badge: item.badge,
      })),
    })).filter((g) => g.items.length > 0);
  }

  if (id === 'what-if') {
    return WHAT_IF_IDEA_GROUPS.map((group) => ({
      id: group.id,
      label: lang === 'en' ? group.labelEn : group.labelId,
      items: WHAT_IF_IDEAS.filter((item) => item.group === group.id).map((item) => ({
        id: item.id,
        groupId: group.id,
        groupLabel: lang === 'en' ? group.labelEn : group.labelId,
        label: lang === 'en' ? item.titleEn : item.titleId,
        description: item.storyIdeaId,
        badge: item.badge,
      })),
    })).filter((g) => g.items.length > 0);
  }

  const subMap = webSubcategories[id];
  if (!subMap || typeof subMap !== 'object') return [];
  const entries = Object.entries(subMap);
  if (!entries.length) return [];

  return [
    {
      id: `${id}__subcategories`,
      label: lang === 'en' ? 'Category Themes' : 'Tema Kategori',
      items: entries.map(([subId, subName]) => ({
        id: `${id}::sub::${subId}`,
        groupId: `${id}__subcategories`,
        groupLabel: id,
        label: isAnimalHumanlike(id, subId) && lang === 'en' ? animalHumanlikeTheme.nameEn : String(subName),
        description: isAnimalHumanlike(id, subId) ? (lang === 'en' ? animalHumanlikeTheme.descriptionEn : animalHumanlikeTheme.description) : String(subName),
      })),
    },
  ];
}

export function findSharedCategoryTemplateById(categoryId = '', templateId = '', lang = 'id') {
  if (!categoryId || !templateId) return null;
  const groups = getSharedTemplateIdeasForCategory(categoryId, lang);
  for (const group of groups) {
    const found = group.items.find((item) => item.id === templateId);
    if (found) return found;
  }
  return null;
}

function hashSeed(seed = '') {
  let h = 2166136261;
  const str = String(seed || '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function buildTemplateVariationDirective(categoryId = '', template = null, seed = '') {
  if (!template || typeof template !== 'object' || !template.label) return '';
  if (categoryId === 'animal-pet' && template.id === 'animal-pet::sub::' + animalHumanlikeTheme.id) {
    const choices = ['komedi profesi sehari-hari', 'drama emosional dan persahabatan', 'tarian dan gestur lucu', 'kegiatan rumah yang aman', 'peran profesi yang kreatif', 'kisah inspiratif atau haru'];
    const focus = choices[hashSeed(seed || makeVariationSeed()) % choices.length];
    return 'KONTEKS TEMPLATE WAJIB (animal-pet): ' + animalHumanlikeTheme.name + '. ' + animalHumanlikeTheme.description +
      '\nARAHAN VARIASI UNIK [animal-humanlike]: Jika belum ada premis pengguna, eksplorasi satu aksi dalam ' + focus + '. Awali dengan aksi atau emosi yang langsung terlihat, kembangkan situasi secara koheren dan tutup sesuai mood cerita (lucu, sedih, haru atau inspiratif); jangan memaksakan dialog atau konflik antar manusia.';
  }
  const archetype = resolveVariationArchetype(categoryId);
  const axes = VARIATION_AXES[archetype];
  const entries = Object.entries(axes);
  const effectiveSeed = String(seed || '').trim() || makeVariationSeed();
  const baseHash = hashSeed(`${categoryId}|${template.id || template.label}|${effectiveSeed}`);

  const picked = entries.map(([axisName, options], idx) => {
    const pickIdx = (baseHash + idx * 7 + Math.floor(baseHash / (idx + 3))) % options.length;
    return `- ${axisName}: ${options[pickIdx]}`;
  });

  return [
    `KONTEKS TEMPLATE WAJIB (${categoryId}): "${template.label}".`,
    template.description && template.description !== template.label
      ? `Gambaran inti template: ${template.description}`
      : '',
    `ARAHAN VARIASI UNIK [${archetype} · seed ${effectiveSeed}]:`,
    'Tetap setia pada kategori dan konteks inti template di atas, tetapi hasilkan eksekusi yang segar dan berbeda dari hasil lain (jangan menyalin pola atau contoh baku):',
    ...picked,
  ]
    .filter(Boolean)
    .join('\n');
}
