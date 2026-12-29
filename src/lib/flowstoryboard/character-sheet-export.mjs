import { buildCharacterTurnaroundSheetPrompts } from './microdrama-series-engine.mjs';
import { normalizeCategoryId } from './category-aliases.mjs';

const referenceSlots = new Set(['IMAGE_A','IMAGE_COSTAR','REF_CHARACTER_01','REF_CHARACTER_02','REF_CHARACTER_03','REF_CHARACTER_04']);
const generic = /^(?:subjek utama|subjek|primary subject|protagonist|protagonis utama|character\s*\d*|karakter\s*\d*|model|narrator|narator)$/i;
const human = /\b(?:human|man|woman|boy|girl|person|actor|actress|vlogger|host|presenter|manusia|lelaki|pria|wanita|perempuan|laki-laki|pemeran|gadis|anak laki-laki|anak perempuan)\b/i;
const animal = /\b(?:animal|pet|creature|cat|kitten|dog|puppy|rabbit|bird|elephant|duck|tiger|lion|dragon|dinosaur|horse|fox|wolf|bear|penguin|fish|kucing|anjing|kelinci|burung|gajah|bebek|harimau|naga|dinosaurus|satwa|hewan|makhluk|kuda)\b/i;
const object = /\b(?:robot|android|machine|automaton|object|product|prop|vehicle|packaging|benda|produk|kendaraan|mesin|kemasan)\b/i;
const sceneOnly = /\b(?:landscape|scenery|environment|location|architecture|pemandangan|lanskap|lingkungan|lokasi)\b/i;
const text = (value, max = 1600) => typeof value === 'string'
  ? value.replace(/data:[^\s]+|https?:\/\/[^\s]+/gi, '[reference omitted]').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0,max)
  : '';
const nameKey = name => text(name,100).toLowerCase().replace(/\s+/g,' ');
function kind(character, categoryId) {
  const supplied = text(character.subjectKind, 30);
  if (['human','animal','stickman','object','subject'].includes(supplied)) return supplied;
  const direct = [character.name, character.role, character.appearance].join(' ');
  const evidence = [direct, character.englishAnchor].join(' ');
  if (categoryId === 'stickman' || /\b(?:stickman|stick figure)\b/i.test(evidence)) return 'stickman';
  const roleEvidence = [character.name,character.role].join(' ');
  if (animal.test(roleEvidence) && !human.test(roleEvidence)) return 'animal';
  if (human.test(roleEvidence) && !animal.test(roleEvidence)) return 'human';
  if (object.test(roleEvidence) && !human.test(roleEvidence)) return 'object';
  if (categoryId === 'animal-pet') return 'animal';
  if (human.test(direct) && !animal.test(direct)) return 'human';
  if (animal.test(direct)) return 'animal';
  if (object.test(direct)) return 'object';
  if (animal.test(evidence) && !human.test(direct)) return 'animal';
  if (object.test(evidence) && !human.test(direct)) return 'object';
  if (categoryId === 'microdrama' || human.test(evidence)) return 'human';
  return 'subject';
}

function cleanCharacter(input, categoryId) {
  if (!input || typeof input !== 'object') return null;
  const c = {
    name: text(input.name,100), role:text(input.role,140),
    appearance:text(input.appearance), clothing:text(input.clothing), englishAnchor:text(input.englishAnchor || input.visualAnchor),
    consistencyAnchors: Array.isArray(input.consistencyAnchors) ? input.consistencyAnchors.slice(0,12).map(a => text(a,240)).filter(Boolean) : [],
    ...(typeof input.age === 'number' && Number.isFinite(input.age) ? { age:input.age } : {}),
    gender:text(input.gender,50),
    subjectKind: text(input.subjectKind,30),
    referenceSlot: referenceSlots.has(input.referenceSlot) ? input.referenceSlot : '',
  };
  if (!c.name) return null;
  c.subjectKind = kind(c,categoryId);
  const evidence = [c.appearance,c.englishAnchor,c.role].join(' ');
  if (categoryId === 'scenic-aesthetic' && (!['human','animal','stickman'].includes(c.subjectKind) || sceneOnly.test(evidence) && !human.test([c.name,c.role,c.appearance].join(' ')) && !animal.test([c.name,c.role,c.appearance].join(' ')))) return null;
  if (sceneOnly.test(evidence) && c.subjectKind === 'subject' && !c.referenceSlot) return null;
  if (generic.test(c.name) && !c.referenceSlot && !c.englishAnchor && !c.appearance) return null;
  if (!c.englishAnchor && !c.appearance && !c.referenceSlot && !c.clothing) return null;
  return c;
}

// Cast from Episode 1 / prior completed episodes is authoritative. New characters
// are appended once by name; a later episode cannot overwrite the original identity.
export function buildStoryboardCharacterSheets({categoryId='', characters=[], seriesCharacters=[], visualStyleLabel='', culturalStylePreset='', referenceLockMode='', series=false}={}) {
  const id=normalizeCategoryId(categoryId);
  const byName=new Map();
  for(const raw of [...(Array.isArray(seriesCharacters)?seriesCharacters:[]), ...(Array.isArray(characters)?characters:[])].slice(0,128)) {
    const c=cleanCharacter(raw,id);
    if (!c) continue;
    const key=nameKey(c.name);
    if (!byName.has(key)) byName.set(key,c);
    else if (!byName.get(key).referenceSlot && c.referenceSlot) byName.get(key).referenceSlot=c.referenceSlot;
  }
  const cast=[...byName.values()];
  // Older non-drama compiler stored the second actor's complete anchor after
  // the primary. Strip only an exact known suffix, never split ordinary "and".
  for (const c of cast) {
    for (const other of cast) {
      if (other===c || !other.englishAnchor || other.englishAnchor.length<12) continue;
      const marker=' AND '+other.englishAnchor.replace(/^\[IMAGE_[^\]]+\]\s*/i,'');
      const at=c.englishAnchor.indexOf(marker);
      if (at>=0) c.englishAnchor=c.englishAnchor.slice(0,at).trim();
    }
  }
  const output=buildCharacterTurnaroundSheetPrompts({ characters:cast, categoryId:id, culturalStylePreset,
    visualStyleLabel:text(visualStyleLabel,500), referenceLockMode, allCharacters:true, series });
  return { ...output, series:Boolean(series) };
}

export function characterSheetsForProject(project, visualStyleLabel='') {
  if (!project) return buildStoryboardCharacterSheets();
  const series=Number(project.seriesBible?.totalEpisodes || project.episodicConfig?.totalEpisodes || project.selectedIdea?.seriesBible?.totalEpisodes || 1)>1;
  const current=Array.isArray(project.characters) ? project.characters : [];
  const scenic=normalizeCategoryId(project.categoryId)==='scenic-aesthetic';
  const actualCast=Array.isArray(project.selectedIdea?.dramaCast)?project.selectedIdea.dramaCast:[];
  const prior=series ? Object.entries(project.completedEpisodes || {}).sort(([a],[b])=>Number(a)-Number(b)).flatMap(([,snap])=>Array.isArray(snap?.characters)?snap.characters:[]) : [];
  const referenceOrder = [...new Set([...prior,...current].map(ch=>nameKey(ch?.name)).filter(Boolean))];
  const referenceFor = (ch) => {
    // Named cast references must match by name, not a changed episode index.
    const slot=actualCast.findIndex(person=>nameKey(person?.name)===nameKey(ch?.name));
    const index=actualCast.length ? slot : referenceOrder.indexOf(nameKey(ch?.name));
    const primary=!scenic && Boolean(project.modelReferenceImage || project.selectedIdea?.modelReferenceImage);
    const secondary=Boolean(project.coStarReferenceImage || project.selectedIdea?.coStarReferenceImage);
    const hasPhoto=Boolean((!scenic && ch?.photoReference) || (index===0 && primary) || (index===1 && secondary) || (slot>=0 && actualCast[slot]?.photo));
    if (!hasPhoto || index<0) return '';
    return index===0 ? 'IMAGE_A' : index===1 ? 'IMAGE_COSTAR' : index<=3 ? 'REF_CHARACTER_0'+(index+1) : '';
  };
  const plannedCast = series ? (project.seriesBible || project.selectedIdea?.seriesBible || project.episodicConfig?.seriesBible)?.castSummary || [] : [];
  const annotate=ch=>({...ch,referenceSlot:referenceFor(ch)});
  return buildStoryboardCharacterSheets({categoryId:project.categoryId, characters:[...current, ...plannedCast].map(annotate), seriesCharacters:prior.map(annotate),
    visualStyleLabel, culturalStylePreset:project.episodicConfig?.culturalStylePreset || project.selectedIdea?.episodicConfig?.culturalStylePreset,
    referenceLockMode:project.referenceLockMode || project.selectedIdea?.referenceLockMode, series});
}
