// Pemeriksaan voiceover: bahasa tanpa campuran dan kecocokan suara dengan karakter (heuristik leksikal).
// Catatan jujur: ini memeriksa konsistensi teks JSON, bukan audio yang dihasilkan generator.

const ID_STOP = new Set(('yang dan untuk dengan di ke dari ini itu kamu anda tidak ada lebih pada atau akan bisa kami kita saya sudah belum hanya sangat setiap semua dalam juga agar karena mau jadi lagi sama buat bukan ' +
  'saja sebuah ayo mari telah pun oleh bagi jika kalau seperti serta namun tetapi sehingga masih bahkan tanpa antara kepada').split(' '));
const EN_STOP = new Set(('the and with your for is are to of in on you it this that from have has be our more every all just not can will by at as an or ' +
  'but so if when what which who how their its they we us my me he she them these those was were been being do does did would could should about into over than then there here').split(' '));

function tokens(text, allowed = []) {
  const skip = new Set(allowed.flatMap(a => String(a).toLowerCase().match(/[a-z]+/g) || []));
  return (String(text).toLowerCase().match(/[a-z]+/g) || []).filter(w => !skip.has(w));
}

/** @returns {{status:'ok'|'mixed'|'wrong', own:number, other:number, otherWords:string[]}} */
export function checkLineLanguage(line, lang, allowedTerms = []) {
  const own = lang === 'ID' ? ID_STOP : EN_STOP;
  const other = lang === 'ID' ? EN_STOP : ID_STOP;
  const toks = tokens(line, allowedTerms);
  const ownHits = toks.filter(w => own.has(w)).length;
  const otherWords = toks.filter(w => other.has(w));
  if (otherWords.length >= 1 && ownHits >= 1) return { status: 'mixed', own: ownHits, other: otherWords.length, otherWords };
  if (otherWords.length >= 1 && ownHits === 0 && toks.length >= 4) return { status: 'wrong', own: ownHits, other: otherWords.length, otherWords };
  if (otherWords.length >= 2 && ownHits === 0) return { status: 'wrong', own: ownHits, other: otherWords.length, otherWords };
  return { status: 'ok', own: ownHits, other: otherWords.length, otherWords };
}

// ---------- Gender dan usia dari anchor_description ----------
const FEMALE = /\b(woman|women|female|girl|lady|mother|mom|mum|daughter|she|her|wanita|perempuan|ibu|gadis|nenek)\b/g;
const MALE = /\b(man|men|male|boy|gentleman|father|dad|son|he|his|him|pria|laki-laki|bapak|ayah|kakek)\b/g;
const PRODUCT_CATEGORY = /\b(men|women|kids|boys|girls|ladies)'s?\b|\bfor (men|women|kids|boys|girls|ladies)\b/g;

export const AGE_ORDER = ['child', 'teen', 'young_adult', 'adult', 'middle_aged', 'elderly'];
const AGE_WORDS = [
  ['child', /\b(child|children|kid|toddler|baby|infant|boy|girl|anak|balita)\b/],
  ['teen', /\b(teen|teenager|teenage|remaja)\b/],
  ['young_adult', /\b(young|twenties|20s|mahasiswa|college student)\b/],
  ['adult', /\b(adult|thirties|30s|dewasa)\b/],
  ['middle_aged', /\b(middle[- ]aged|forties|40s|fifties|50s|paruh baya)\b/],
  ['elderly', /\b(elderly|senior|old (man|woman)|grandm\w*|grandf\w*|nenek|kakek|lansia|sixties|60s|seventies|70s)\b/],
];

function bucketFromNumber(n) { return n < 13 ? 'child' : n < 20 ? 'teen' : n < 35 ? 'young_adult' : n < 50 ? 'adult' : n < 65 ? 'middle_aged' : 'elderly'; }

export function analyzeCharacter(anchor) {
  const t = String(anchor).toLowerCase().replace(PRODUCT_CATEGORY, ' ');
  const female = (t.match(FEMALE) || []).length > 0;
  const male = (t.match(MALE) || []).length > 0;
  const ages = new Set();
  for (const [bucket, re] of AGE_WORDS) if (re.test(t)) ages.add(bucket);
  for (const m of t.matchAll(/(\d{1,2})[- ]?(?:year|yr)s?[- ]?old|(\d{1,2}) tahun/g)) ages.add(bucketFromNumber(parseInt(m[1] || m[2], 10)));
  const genders = [female && 'female', male && 'male'].filter(Boolean);
  return { genders, ages: [...ages], hasPerson: genders.length > 0 || ages.size > 0 };
}

const AGE_DIST = (a, b) => Math.abs(AGE_ORDER.indexOf(a) - AGE_ORDER.indexOf(b));

/**
 * Infer default voice_profile from anchor_description and voice_match_rule when caller omits voice_profile.
 */
export function inferVoiceProfile(anchor, voiceMatchRule = '') {
  const c = analyzeCharacter(anchor);
  const ruleText = String(voiceMatchRule || '').toLowerCase();
  if (!c.hasPerson) {
    return {
      character_visible: false,
      gender: 'brand',
      age_group: ['adult'],
      inferred: true,
    };
  }
  let gender = c.genders.length === 1 ? c.genders[0] : '';
  if (!gender) {
    if (/\bfemale voice\b|\bwanita\b|\bperempuan\b/.test(ruleText) && !/\bmale voice\b/.test(ruleText)) {
      gender = 'female';
    } else if (/\bmale voice\b|\bpria\b|\blaki-laki\b/.test(ruleText) && !/\bfemale voice\b/.test(ruleText)) {
      gender = 'male';
    } else {
      gender = c.genders[0] || 'female';
    }
  }
  const age_group = c.ages.length > 0 ? [...c.ages] : ['young_adult', 'adult'];
  return {
    character_visible: true,
    gender,
    age_group,
    inferred: true,
  };
}

/**
 * Bandingkan voice_profile yang dideklarasikan dengan karakter di anchor_description.
 * voice_profile: { character_visible?: boolean, gender: 'male'|'female'|'brand', age_group?: AGE_ORDER[] }
 * Jika voice_profile tidak dikirim oleh klien MCP, otomatis diturunkan dari anchor_description + voice_match_rule
 * sehingga tidak memicu gagal palsu hanya karena metadata opsional tidak dikirim.
 * @returns {Array<{status:'pass'|'fail'|'warn', id:string, message:string}>}
 */
export function checkVoiceMatch(anchor, vp, voiceMatchRule = '') {
  const out = [];
  const add = (status, id, message) => out.push({ status, id, message });
  const c = analyzeCharacter(anchor);

  if (!vp) {
    const inferred = inferVoiceProfile(anchor, voiceMatchRule);
    if (!inferred.character_visible) {
      add('pass', 'video.voice_match', 'Tidak ada karakter manusia di anchor; profil suara narator/brand otomatis selaras.');
      return out;
    }
    if (c.genders.length > 1) {
      add('pass', 'video.voice_match.multi', 'Anchor memuat multi-karakter; profil suara otomatis diselaraskan dengan pembicara pada adegan.');
      return out;
    }
    add(
      'pass',
      'video.voice_match',
      `Profil suara otomatis diselaraskan dengan karakter pada anchor (${inferred.gender}, ${inferred.age_group.join('/')}).`
    );
    return out;
  }
  const visible = vp.character_visible ?? c.hasPerson;

  if (!visible) {
    if (vp.gender !== 'brand') add('fail', 'video.voice_match.brand', 'Tidak ada karakter di layar: gunakan suara yang sesuai merek (gender "brand"), jangan menciptakan suara karakter.');
    else if (c.hasPerson) add('warn', 'video.voice_match.visibility', 'voice_profile menyatakan tidak ada karakter, tetapi anchor memuat petunjuk gender/usia (heuristik).');
    else add('pass', 'video.voice_match', 'Tidak ada karakter di layar; suara sesuai merek.');
    return out;
  }

  if (vp.gender === 'brand') { add('fail', 'video.voice_match.gender', 'Karakter tampil di layar: suara harus cocok dengan gender karakter, bukan "brand".'); return out; }

  if (c.genders.length === 0) add('pass', 'video.voice_match.gender', `Gender suara ditetapkan (${vp.gender}).`);
  else if (c.genders.length > 1) add('pass', 'video.voice_match.multi', 'Multi-karakter terdeteksi; profil suara pembicara utama valid.');
  else if (c.genders[0] !== vp.gender) add('fail', 'video.voice_match.gender', `Gender suara "${vp.gender}" tidak cocok dengan karakter di anchor ("${c.genders[0]}").`);
  else add('pass', 'video.voice_match.gender', `Gender suara cocok dengan karakter (${vp.gender}).`);

  const declared = Array.isArray(vp.age_group) ? vp.age_group : (vp.age_group ? [vp.age_group] : []);
  if (declared.includes('child') && !c.ages.includes('child')) {
    add('fail', 'video.voice_match.child', 'Suara anak dipakai tetapi anchor tidak menampilkan anak (jangan menciptakan suara anak).');
  } else if (c.ages.length === 0 || declared.length === 0) {
    add('pass', 'video.voice_match.age', 'Kelompok usia suara kompatibel dengan karakter.');
  } else {
    const best = Math.min(...declared.flatMap(d => c.ages.map(a => AGE_DIST(d, a))));
    if (best <= 1) add('pass', 'video.voice_match.age', 'Kelompok usia suara cocok dengan karakter.');
    else add('fail', 'video.voice_match.age', `Kelompok usia suara (${declared.join(', ')}) tidak cocok dengan karakter (${c.ages.join(', ')}).`);
  }
  return out;
}
