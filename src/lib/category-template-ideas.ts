import { getCategoryById } from '@/context-engine';
import {
  FANTASY_IDEA_GROUPS,
  FANTASY_MYTHOLOGY_IDEAS,
} from '@/data/fantasy-mythology-ideas.mjs';

export interface CategoryTemplateItem {
  id: string;
  groupId: string;
  groupLabel: string;
  label: string;
  description: string;
  badge?: string;
}

export interface CategoryTemplateGroup {
  id: string;
  label: string;
  items: CategoryTemplateItem[];
}

export type VariationArchetype =
  | 'storytelling'
  | 'howto_education'
  | 'kids'
  | 'what_if'
  | 'visual_sensory'
  | 'commercial';

const VARIATION_AXES: Record<VariationArchetype, Record<string, readonly string[]>> = {
  storytelling: {
    'Sudut pandang / karakter': [
      'sudut pandang tokoh pendamping yang polos',
      'tokoh utama dengan kebiasaan kecil yang unik',
      'dua tokoh dengan tujuan berbeda yang terpaksa bekerja sama',
      'tokoh utama yang meragukan pilihannya sendiri',
    ],
    'Latar spesifik': [
      'ruang sempit saat hujan sore',
      'tempat ramai menjelang pergantian waktu',
      'sudut kota atau desa yang tenang di pagi hari',
      'lorong atau halaman terbuka dengan pencahayaan kontras',
    ],
    'Pemicu konflik': [
      'benda kecil yang tertukar atau hilang',
      'janji sederhana yang tiba-tiba sulit ditepati',
      'kesalahpahaman dari satu kalimat singkat',
      'batas waktu mendadak yang memaksa keputusan cepat',
    ],
    'Arah penutup': [
      'twist ringan yang membalik dugaan awal',
      'penyelesaian hangat yang mengubah sikap tokoh',
      'akhir tak terduga namun masuk akal secara emosional',
      'momen lega kecil setelah ketegangan memuncak',
    ],
  },
  howto_education: {
    'Masalah harian': [
      'kendala yang sering dialami pemula saat waktu terbatas',
      'kesalahan umum yang bikin hasil berantakan atau gagal',
      'cara sederhana tanpa peralatan mahal atau rumit',
      'tips praktis agar hasil lebih tahan lama dan rapi',
    ],
    'Urutan penyampaian': [
      'mulai dari hasil akhir lalu bongkar langkah singkatnya',
      'bandingkan cara keliru vs cara yang benar secara langsung',
      'tantangan cepat dalam beberapa tahap ringkas',
      'bongkar satu trik kunci yang jarang disadari orang',
    ],
    'Detail bahan / objek': [
      'gunakan bahan atau barang rumahan yang berbeda',
      'sorot satu detail tekstur atau ukuran sebagai pembuktian',
      'ubah skala pengerjaan agar langsung mudah ditiru',
      'tambahkan satu trik pengganti yang hemat dan realistis',
    ],
    'Hasil akhir / bukti': [
      'uji langsung hasil akhirnya di depan kamera',
      'tunjukkan perbandingan sebelum dan sesudah secara jelas',
      'sorot detail keberhasilan di jarak dekat',
      'tutup dengan satu pengingat singkat agar tidak gagal',
    ],
  },
  kids: {
    'Sifat tokoh cilik': [
      'tokoh kecil yang sangat penasaran dan ceria',
      'tokoh pemalu yang belajar berani mencoba hal baru',
      'sahabat yang suka berbagi ide lucu dan kreatif',
      'tokoh ceroboh yang malah menemukan solusi pintar',
    ],
    'Kejadian lucu ramah anak': [
      'benda sehari-hari yang berubah jadi kejutan menggemaskan',
      'salah kira kecil yang berakhir tawa bersama',
      'petualangan mini mencari sesuatu yang hilang di sekitar rumah atau taman',
      'permainan sederhana yang memicu kejar-kejaran ceria',
    ],
    'Latar penuh warna': [
      'taman bunga cerah dengan hewan-hewan kecil ramah',
      'kamar mainan hangat dengan warna pastel lembut',
      'kebun belakang atau pinggir sungai kecil yang aman',
      'halaman sekolah ceria di bawah langit pagi biru',
    ],
    'Pesan baik': [
      'pentingnya jujur dan meminta maaf dengan tulus',
      'serunya berbagi dan membantu teman',
      'percaya diri mencoba meski awalnya takut',
      'menjaga kebersihan dan menyayangi sekitar',
    ],
  },
  what_if: {
    'Skala dampak': [
      'dampak langsung pada satu orang di aktivitas harian',
      'perubahan mengejutkan di satu lingkungan kota',
      'efek berantai yang terasa dalam 24 jam pertama',
      'perbandingan kehidupan sebelum dan sesudah perubahan',
    ],
    'Skenario pemicu': [
      'muncul tepat di tengah rutinitas pagi biasa',
      'mulai dari gejala kecil yang awalnya diabaikan',
      'terjadi serentak di tempat umum yang penuh orang',
      'disadari pertama kali lewat satu benda sederhana',
    ],
    'Konsekuensi tak terduga': [
      'aturan lama mendadak tidak berlaku lagi',
      'kebutuhan sepele berubah jadi sangat berharga',
      'kebiasaan baru yang lucu tapi masuk akal terbentuk',
      'tantangan baru muncul justru dari efek samping positifnya',
    ],
    'Penutup reflektif': [
      'akhir yang membuka pertanyaan seru bagi penonton',
      'gambaran ironis yang mudah diingat',
      'skenario masa depan dekat yang terasa nyata',
      'kilas balik singkat betapa berharganya kondisi normal',
    ],
  },
  visual_sensory: {
    'Waktu & pencahayaan': [
      'cahaya emas pagi yang lembut dan bersih',
      'suasana teduh mendung dengan pantulan sejuk',
      'sinar senja hangat dengan bayangan panjang',
      'lampu hangat malam yang tenang dan intim',
    ],
    'Fokus tekstur & gerak': [
      'gerakan lambat menyorot detail permukaan dan kilau',
      'kontras bagian kasar dan bagian yang sudah halus/bersih',
      'ritme tetesan, uap, atau serbuk halus di jarak dekat',
      'transisi mulus dari berantakan menuju simetris rapi',
    ],
    'Nuansa suara / atmosfer': [
      'suara gesekan, klik, atau aliran air yang tajam dan jernih',
      'hening alami dengan bunyi latar lembut yang menenangkan',
      'perpaduan ritme ketukan kerja yang teratur',
      'suasana ruang hangat dengan gema ringan',
    ],
    'Sudut pengambilan': [
      'macro close-up sebagai pembuka lalu melebar perlahan',
      'sudut atas simetris (top-down) yang memanjakan mata',
      'kamera sejajar permukaan menyusuri detail objek',
      'bingkai statis tenang dengan perubahan visual utama di tengah',
    ],
  },
  commercial: {
    'Sudut kebutuhan pembeli': [
      'masalah kecil sehari-hari yang bikin jengkel lalu teratasi',
      'momen pembuktian cepat saat dipakai langsung',
      'perbandingan praktis sebelum dan sesudah memakai produk',
      'ulasan jujur satu keunggulan yang paling terasa',
    ],
    'Suasana pemakaian': [
      'aktivitas rumah tangga pagi yang sibuk',
      'perjalanan atau pemakaian di luar ruangan',
      'meja kerja atau ruang santai sehari-hari',
      'persiapan cepat sebelum pergi',
    ],
    'Bukti visual': [
      'close-up tekstur, bahan, atau ukuran produk di tangan',
      'demo fungsi utama dalam satu gerakan jelas',
      'detail kerapian atau hasil akhir setelah dipakai',
      'uji ketahanan sederhana yang relevan dengan produk',
    ],
    'Penutup': [
      'ajak penonton mengecek sendiri detail produknya',
      'sorot kepuasan setelah masalah terselesaikan',
      'tampilkan tampilan akhir produk secara rapi',
      'ringkas satu manfaat utama dalam kalimat natural',
    ],
  },
};

export function resolveVariationArchetype(categoryId: string): VariationArchetype {
  const id = String(categoryId || '').trim().toLowerCase();
  if (id === 'product-story' || id === 'affiliate-marketing') return 'commercial';
  if (id.includes('kids') || id === 'kids-animation') return 'kids';
  if (id === 'what-if') return 'what_if';
  if (id.startsWith('howto-') || id.includes('education') || id.includes('science') || id.includes('productivity')) {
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

export function getTemplateIdeasForCategory(
  categoryId: string,
  lang: 'id' | 'en' = 'id',
): CategoryTemplateGroup[] {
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

  const category = getCategoryById(id, lang);
  if (!category) return [];

  const groups: CategoryTemplateGroup[] = [];

  if (Array.isArray(category.subcategories) && category.subcategories.length > 0) {
    groups.push({
      id: `${id}__subcategories`,
      label: lang === 'en' ? `${category.nameEn} Themes` : `Tema ${category.name}`,
      items: category.subcategories.map((sub) => ({
        id: `${id}::sub::${sub.id}`,
        groupId: `${id}__subcategories`,
        groupLabel: category.name,
        label: lang === 'en' ? sub.nameEn || sub.name : sub.name,
        description: lang === 'en' ? sub.descriptionEn || sub.description : sub.description,
      })),
    });
  }

  const rawExamples =
    lang === 'en' && Array.isArray(category.exampleIdeasEn) && category.exampleIdeasEn.length > 0
      ? category.exampleIdeasEn
      : Array.isArray(category.exampleIdeas)
        ? category.exampleIdeas
        : [];

  if (rawExamples.length > 0) {
    groups.push({
      id: `${id}__examples`,
      label: lang === 'en' ? 'Ready-to-Use Idea Templates' : 'Ide Template Siap Pakai',
      items: rawExamples.map((ideaText, idx) => ({
        id: `${id}::example::${idx}`,
        groupId: `${id}__examples`,
        groupLabel: category.name,
        label: ideaText,
        description: ideaText,
      })),
    });
  }

  return groups;
}

export function findCategoryTemplateById(
  categoryId: string,
  templateId: string,
  lang: 'id' | 'en' = 'id',
): CategoryTemplateItem | null {
  if (!categoryId || !templateId) return null;
  const groups = getTemplateIdeasForCategory(categoryId, lang);
  for (const group of groups) {
    const found = group.items.find((item) => item.id === templateId);
    if (found) return found;
  }
  return null;
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function buildTemplateVariationDirective(
  categoryId: string,
  template: CategoryTemplateItem,
  seed: string,
): string {
  const archetype = resolveVariationArchetype(categoryId);
  const axes = VARIATION_AXES[archetype];
  const entries = Object.entries(axes);
  const baseHash = hashSeed(`${categoryId}|${template.id}|${seed}`);

  const picked = entries.map(([axisName, options], idx) => {
    const pickIdx = (baseHash + idx * 7 + Math.floor(baseHash / (idx + 3))) % options.length;
    return `- ${axisName}: ${options[pickIdx]}`;
  });

  return [
    `KONTEKS TEMPLATE WAJIB (${categoryId}): "${template.label}".`,
    template.description && template.description !== template.label
      ? `Gambaran inti template: ${template.description}`
      : '',
    `ARAHAN VARIASI UNIK [${archetype} · seed ${seed}]:`,
    'Tetap setia pada kategori dan konteks inti template di atas, tetapi hasilkan eksekusi yang segar dan berbeda dari hasil lain (jangan menyalin pola atau contoh baku):',
    ...picked,
  ]
    .filter(Boolean)
    .join('\n');
}
