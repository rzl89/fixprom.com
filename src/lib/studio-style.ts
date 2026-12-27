import { recommendVisualStyle } from './visual-style-recommender';
import { getVisualStyleById } from './visual-styles-catalog';
import type { VisualStyle } from '@/types';

const choices: Record<string, VisualStyle[]> = {
  'time-travel': ['imax_epic_historical','documentary_realism','cinematic_realistic','vintage_35mm','ugc_handheld','epic_myth'],
  stickman: ['stickman','2d_cartoon','motion_explainer','mixed_depth','paper_felt_craft','ink_noir'],
  'relatable-animated': ['stylized','3d_animation','mixed_depth','2d_cartoon','claymation','anime'],
  microdrama: ['indonesia_cinema','microdrama_vertical','kdrama_soft','chinese_vertical','kinetic_fight','cinematic_realistic'],
  'what-if': ['speculative_vfx','cinematic_realistic','cyber_film','epic_myth','science_cutaway','surreal_fantasy'],
  'ai-transformation': ['cinematic_realistic','speculative_vfx','mixed_depth','cyber_film','surreal_fantasy','stylized'],
  'miniature-giant': ['miniature_macro','isometric_diorama','claymation','paper_felt_craft','speculative_vfx','3d_animation'],
  'fantasy-mythology': ['epic_myth','wuxia_ink','surreal_fantasy','anime_ghibli','anime','imax_epic_historical'],
  'satisfying-restoration': ['restoration_macro','workshop','documentary_realism','macro_asmr_culinary','ugc_handheld','cinematic_realistic'],
  'scenic-aesthetic': ['landscape_film','botanical','minimalist_faceless','vintage_35mm','surreal_fantasy','anime_ghibli'],
  'kids-animation': ['3d_animation','stylized','paper_felt_craft','2d_cartoon','claymation','anime_ghibli'],
  'educational-facts': ['science_cutaway','motion_explainer','documentary_realism','wildlife_field','botanical','isometric_diorama'],
  'mystery-horror': ['atmospheric_horror','dark_noir_mystery','ink_noir','y2k_minidv','vintage_35mm','cinematic_realistic'],
  'animal-pet': ['wildlife_field','documentary_realism','ugc_handheld','stylized','3d_animation','cinematic_realistic'],
  'comedy-meme': ['mixed_depth','2d_cartoon','ugc_handheld','stylized','y2k_minidv','3d_animation'],
  'food-imagination': ['macro_asmr_culinary','food_overhead','miniature_macro','surreal_fantasy','claymation','cinematic_realistic'],
  'product-story': ['luxury_packshot','3d_product_commercial','quiet_luxury_editorial','dark_editorial_3d','ugc_handheld','clean_desk'],
  'affiliate-marketing': ['ugc_handheld','quiet_luxury_editorial','clean_desk','luxury_packshot','food_overhead','3d_product_commercial'],
  'howto-cooking': ['food_overhead','macro_asmr_culinary','ugc_handheld','documentary_realism','quiet_luxury_editorial','cinematic_realistic'],
  'howto-diy': ['workshop','restoration_macro','documentary_realism','ugc_handheld','motion_explainer','isometric_diorama'],
  'howto-survival': ['outdoor_field','documentary_realism','landscape_film','workshop','ugc_handheld','cinematic_realistic'],
  'howto-gardening': ['botanical','documentary_realism','landscape_film','ugc_handheld','science_cutaway','workshop'],
  'howto-science': ['science_cutaway','motion_explainer','workshop','botanical','documentary_realism','macro_asmr_culinary'],
  'howto-productivity': ['clean_desk','quiet_luxury_editorial','minimalist_faceless','motion_explainer','ugc_handheld','isometric_diorama'],
};
const genres: Record<string,VisualStyle> = {
  'Action & Fight':'kinetic_fight', 'Crime & Gangster':'dark_noir_mystery', Horor:'atmospheric_horror',
  Misteri:'dark_noir_mystery', Thriller:'dark_noir_mystery', Survival:'outdoor_field', Fantasi:'epic_myth',
  'Historical & Kingdom':'imax_epic_historical', 'Science Fiction':'speculative_vfx', Supernatural:'surreal_fantasy',
  'Kekayaan dan kekuasaan':'chinese_vertical', 'Balas dendam':'microdrama_vertical',
};
export function studioStyle(input: Parameters<typeof recommendVisualStyle>[0] & {
  choreography?: string; genre?: string; korean?: boolean; reference?: 'product'|'person'|'';
}) {
  const base = recommendVisualStyle(input);
  const list = choices[input.categoryId];
  if (!list) return base;
  const text = input.topic || '';
  const drama = input.categoryId === 'microdrama';
  const cues: [RegExp,VisualStyle][] = [
    [/wuxia|kung fu|pedang giok/i,'wuxia_ink'], [/boxing|tinju|street fight/i,'urban_boxing'],
    [/pencak|martial arts|pertarungan|fight|samurai/i,'kinetic_fight'], [/cyberpunk|android/i,'cyber_film'],
    [/kerajaan|historical battle/i,'imax_epic_historical'], [/shanghai|dinasti|istana tiongkok/i,'chinese_vertical'],
    [/seoul|busan|k-drama/i,'kdrama_soft'], [/hantu|horor/i,'atmospheric_horror'],
    [/parfum|perfume|perhiasan/i,'luxury_packshot'], [/resep|masakan|makanan/i,'food_overhead'],
    [/botani|tumbuhan|daun|bunga/i,'botanical'], [/satwa|fauna|hewan/i,'wildlife_field'],
    [/angkasa|sel tubuh|anatomi/i,'science_cutaway'], [/vlog|selfie/i,'ugc_handheld'],
  ];
  const cue = cues.find(([re,id]) => re.test(text) && (drama || list.includes(id)))?.[1];
  const ref = input.reference === 'product' && input.categoryId === 'product-story' ? '3d_product_commercial'
    : input.reference === 'person' && (drama || list.includes('cinematic_realistic')) ? 'cinematic_realistic' : undefined;
  const fightLook: Record<string,VisualStyle> = {
    'Boxing & MMA':'urban_boxing', 'Street Fight':'urban_boxing', 'Kung Fu & Wuxia':'wuxia_ink',
    'Historical Battle':'imax_epic_historical', 'Superhero & Supernatural Fight':'speculative_vfx',
    'Gangster Rivalry':'dark_noir_mystery',
  };
  const choreography = input.genre === 'Action & Fight' && input.choreography
    ? fightLook[input.choreography] || 'kinetic_fight' : undefined;
  const primary = choreography || cue || (drama && genres[input.genre || '']) || (drama && input.korean && 'kdrama_soft') ||
    (base.source === 'subcategory' && base.styleId) || ref || list[0];
  const meta = getVisualStyleById(primary);
  const extra:VisualStyle[] = input.genre === 'Action & Fight'
    ? ['kinetic_fight','urban_boxing','wuxia_ink','imax_epic_historical','speculative_vfx','cinematic_realistic'] : [];
  return { styleId: primary, source: cue || input.genre ? 'topic' : base.source,
    reasonId: meta.description, reasonEn: meta.promptKeywords,
    alternatives: [...new Set([primary,...extra,...list,...base.alternatives])].slice(1,6) };
}
