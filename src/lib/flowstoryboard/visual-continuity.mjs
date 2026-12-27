const action = /\b(fight|boxing|sparring|wuxia|silat|kung fu|samurai|brawl|punch(?:es)?|kick(?:s)?|duel|pertarungan|bela diri|martial arts|battle|parry|combat|pukulan|tendangan)\b/i;
const equipment = /\b(tool|weapon|knife|blade|hammer|screwdriver|wrench|gun|sword|pistol|pedang|senjata|alat|pisau|palu)\b/i;
const combatStyles = new Set(['kinetic_fight','urban_boxing','wuxia_ink']);
export function isCombat(scene, style) {
  return combatStyles.has(style) || action.test([scene?.englishAction, scene?.action].join(' '));
}

export function motionCue(scene) {
  if (scene?.fightState || isCombat(scene)) return 'Keep each fighter on the established side. Show the windup, contact or evasion, then the matching reaction and recovery. Carry stance, gaze, grip, equipment condition and clothing damage into the next shot until visibly changed.';
  if (scene?.englishEquipment || equipment.test(scene?.englishAction)) return 'Keep the same tool, grip and contact point until a visible release or handoff.';
  return '';
}

export function mergeVisualExclusions(...values) {
  const seen = new Set();
  return values.flatMap(value => String(value || '').split(',')).map(v => v.trim()).filter(v => {
    const key = v.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).join(', ');
}

export function visualExclusions(category, style, scenes = [], video = false) {
  const combat = scenes.some(sc => sc?.fightState || isCombat(sc,style));
  const gear = combat || scenes.some(sc => sc?.englishEquipment || equipment.test(sc?.englishAction));
  const transformation = category === 'ai-transformation';
  return mergeVisualExclusions(
    'unintended subject duplicates, identity swaps, broken perspective, contradictory shadows, unplanned costume changes, inconsistent object scale',
    style === 'stickman' ? 'disconnected strokes, changing head radius, uneven line weight'
      : 'fused fingers, extra joints, detached limbs, misaligned pupils, intersecting bodies',
    gear && 'floating equipment, fused hand and handle, unexplained grip swaps, duplicated tools, changing weapon geometry',
    combat && 'reaction before impact, phantom strikes, reversed screen direction, limb clipping, sliding support feet, reset damage',
    category === 'animal-pet' && 'extra paws, mismatched markings, human joint anatomy',
    ['product-story','affiliate-marketing'].includes(category) && 'altered packaging, corrupted original branding, duplicated product reflections',
    video && 'texture flicker, temporal jitter, unmotivated position jumps, unintended camera flips, wrong speaker lip movement',
    video && !transformation && 'unrequested shape changes',
    transformation && 'reversed transformation progress, unplanned background morphing'
  );
}

// Only link consecutive shots explicitly marked as one continuous exchange.
export function linkFightState(raw, previous) {
  if (!raw || typeof raw.end !== 'string' || !raw.end.trim()) return null;
  const start = raw.continues === true && previous?.end ? previous.end : raw.start;
  if (typeof start !== 'string' || !start.trim()) return null;
  return { start: start.trim(), end: raw.end.trim(), continues: raw.continues === true && Boolean(previous?.end) };
}
