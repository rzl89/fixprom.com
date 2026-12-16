/**
 * Fixprom — Alias id kategori lama ke kategori yang masih aktif.
 *
 * Kategori yang dihentikan tetap harus bisa dibuka dari proyek/ide lama:
 * id lamanya dipetakan ke kategori terdekat yang masih punya System Prompt.
 * Alias ini hanya untuk kompatibilitas data lama; katalog publik tidak
 * menampilkan id lama.
 */
export const LEGACY_CATEGORY_ALIASES = Object.freeze({
  'pov-experience': 'time-travel',
  'challenges-journey': 'howto-productivity',
  'social-relationship': 'relatable-animated',
  'howto-outdoor': 'howto-survival',
  'howto-home-hacks': 'howto-diy',
  'howto-repair': 'howto-diy',
  'howto-art': 'howto-diy',
});

/** Kembalikan id kategori aktif untuk id lama, atau id aslinya bila sudah aktif. */
export function normalizeCategoryId(categoryId = '') {
  const id = String(categoryId || '').trim().toLowerCase();
  return LEGACY_CATEGORY_ALIASES[id] || id;
}
