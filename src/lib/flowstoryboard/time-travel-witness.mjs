import { spectacleRule } from './time-travel-events.mjs';
// One shot list for the web compiler, the image renderer and remote MCP.
const beats = [
  [
    'Portal arrival & first warning',
    'The host has just stepped out of a brief glowing time-travel portal/gate fading and closing behind them, showing the arrival without hiding the era. A physical clue interrupts them mid-step in the same frame.',
  ],
  ['Sightline', 'Follow the gaze to the source. Place a recognizable foreground object for scale.'],
  ['Recognition', 'Show shifting light or motion on the host as the meaning dawns.'],
  ['Escalation', 'Reveal a change in people, animals or objects near that same landmark.'],
  ['Instinct', 'The host braces or moves aside in direct response. Keep the event visible beyond them.'],
  ['Onset', 'Show the decisive change already happening, holding the original sightline.'],
  [
    'Iconic instant',
    'Give the defining action the clearest unobstructed view. Hold detail in highlights and shadows.',
  ],
  ['Impact', 'Show the physical effect on the host and surroundings together.'],
  ['Aftermath', 'Reveal the earlier landmark within a wider changed world from a fresh, reachable angle. Let that contrast close the story.'],
];
const spectacleBeats = [
  ['Portal arrival & warning', 'Reveal the era and the enormous source in depth; the first visible warning interrupts the host.'],
  ['Scale reveal', 'Show the source growing or moving with period-specific foreground and distant scale references, no repeated crop.'],
  ['World reacts', 'Show a distinct nearby change affecting the landscape, objects, inhabitants or animals while the event remains visible.'],
  ['Force spreads', 'Reveal a new part of the surroundings physically responding to the advancing force.'],
  ['Physical warning', 'Show a meaningful structural or environmental clue from a reachable viewpoint, not another static portrait.'],
  ['Visible onset', 'Frame the irreversible event starting, with the actual point or region of transformation visible.'],
  ['Defining spectacle', 'Make the actual defining physical change unmistakable: the event dominates the frame, not an obscured distant plume or reaction.'],
  ['Immediate consequence', 'Show a NEW physical consequence of the peak on structures, terrain, water or host; preserve the prior change.'],
  ['Transformed world', 'Reveal the large-scale changed environment from a different reachable view, allowing physically necessary elapsed time.'],
];
const facePanels = new Set([1, 3, 8]);
const movements = [
  'Step forward out of the fading time-travel portal/gate behind the host, interrupted by the first warning with natural breathing sway',
  'Turn toward the cue and settle on a foreground landmark',
  'Brief recoil as the light or sound changes, eyes tracking its source',
  'Lean past the same landmark as the change spreads',
  'Brace or duck in response, steady the horizon, keep the source visible',
  'Track the onset with one short motivated tilt and settle',
  'hold steady on the event, unobstructed with sharp detail, no whip pan or zoom',
  'Catch balance and react to the physical aftermath',
  'Ease back to the changed landmark, let the last image breathe',
];

// A travel vlog follows a walkable route, not nine crops from one fixed observation point.
// The original witness choreography remains available for the lunar landing and urgent aftermath.
const explorationBeats = [
  ['Portal arrival & era reveal', 'Step out of the fading portal and start walking; establish the era and a landmark that orients the viewer.'],
  ['First discovery', 'Walk toward a distinct nearby era-specific activity or sight, showing how the route connects to arrival.'],
  ['Host check-in', 'Continue along the route; glance back at the viewer while indicating a new detail in the surroundings.'],
  ['New surroundings', 'Enter or pass a different reachable part of the setting and reveal a genuinely different activity, structure or natural feature.'],
  ['Close discovery', 'Pause briefly near a distinct artifact or activity, observe a meaningful detail, and continue toward the next discovery.'],
  ['Scale builds', 'Move past the foreground into a wider view as the main event or landmark becomes clear.'],
  ['Iconic instant', 'Reach the best physically accessible viewpoint; reveal the defining event or an extraordinary new sight, not an invented crisis.'],
  ['Host response', 'Continue from that spot or turn to a nearby consequence; share an authentic reaction or useful observation.'],
  ['Closing discovery', 'End at a fresh reachable viewpoint with the wider world visible; connect the final discovery to the journey.'],
];
const explorationMovements = [
  'Walk forward out of the fading portal, natural handheld walk-and-talk sway, keep the era in depth',
  'Walk toward the next distinct visible activity with foreground parallax, then turn toward it',
  'Keep walking and briefly glance toward the lens or turn the eye-level view to a fresh discovery',
  'Walk through the connected lane, doorway, path or terrain into a different reachable view',
  'Approach the distinct foreground detail, pause briefly, then reorient toward the next discovery',
  'Continue past foreground objects toward the wider view, reveal scale with organic handheld motion',
  'Reach a clear viewpoint, hold steady on the defining event or surprising discovery, no whip pan or zoom',
  'Turn or take a few motivated steps toward the immediate consequence or next visual detail',
  'Walk or turn toward the closing vista and settle naturally for the final beat',
];

export function witnessExplorationDirection({ drastic = false, lunar = false, count = 9 } = {}) {
  if (drastic || lunar) return 'TRAVEL VLOGGER: explore and explain the unfolding visible world in a natural first-person voice; choose safe, physically possible steps, turns or head movements. Never force walking during immediate peril or a constrained observation, invent local witnesses, or miss the defining event.';
  return [
    'PROFESSIONAL WALKING TIME TRAVEL VLOG: the host is an active travel guide, not a stationary witness. Plan a connected, walkable route through the selected era with several DISTINCT nearby places or points of interest before drafting. Start walking at arrival; progress through new surroundings and reveal a fresh era-specific activity, architecture, artifact, landscape or natural detail at each beat. Do not spend the whole vlog watching one object or the same two people. Use visible parallax, turns, changing foregrounds and new background depth, not just different expressions.',
    'Talk naturally to viewers about the location, era and what people or nature are doing, using observable details and grounded context; show the discovery in the same shot. For a peaceful visit, a new viewpoint or meaningful discovery is the visual payoff: do not manufacture danger, a confession, or a minor prop crisis. Keep the requested event and physical continuity; only cover distance plausible within the duration.',
    count === 2 ? 'Two matched keyframes keep the camera fixed and show the visible change instead of forcing a walking route.' : count === 1 ? 'One frame captures a striking discovery while the host is moving where physically appropriate.' : 'For three or more panels, describe the specific next reachable micro-location or point of interest in English action and setting; carry the route and host position across cuts without teleportation.',
  ].join('\n');
}

// A drastic event starts one minute AFTER its peak. The same nine camera positions carry
// the aftermath stages without replaying the original onset as a future beat.
const aftermathBeats = [
  ['Portal arrival (one minute later)', 'The host has just stepped out of a brief glowing time-travel portal/gate fading and closing behind them, landing directly inside the still-dangerous aftermath one minute after the peak. Visibly shaken, the changed environment presses in around them without hiding the scene.'],
  ['Changed landmark', 'Reveal the same landmark or skyline already altered by the event. The normal before-event view is gone.'],
  ['First reaction', 'Close on the host face as the ongoing roar, tremor, smell or falling debris registers. Eyes wide, breathing fast, jaw tight, genuinely afraid or stunned.'],
  ['Spreading consequence', 'Show the danger still unfolding around people, animals, structures or terrain near that landmark. Nothing resets to calm.'],
  ['Urgent instinct', 'The host flinches, shields their face, grips a rail or steps back in direct response while the threat stays visible in depth.'],
  ['Still unfolding', 'The force is still active now: show the decisive consequence in progress, not a past-tense hint or a fresh onset.'],
  ['Most intense consequence', 'Give the strongest ongoing manifestation of the aftermath the clearest unobstructed view. The host remains physically affected at the edge of frame.'],
  ['Physical toll', 'Show the immediate physical effect on host and surroundings together: hunched shoulders, tight grip, trembling breath, ash, dust, water, wind or smoke clinging to face and clothes.'],
  ['Changed world', 'Reveal the earlier landmark within the broader, unmistakably transformed surroundings from a fresh, reachable angle. Hold on the lingering fear or unease of the host before the final beat ends. No return to the normal pre-event world.'],
];
const aftermathMovements = [
  'Step forward from the fading time-travel portal/gate behind the host, tense handheld settle, shoulders hunched, breathing visibly quick',
  'Urgent pan across the already-changed landscape and back toward the threat',
  'Brief recoil and sharp head turn toward the ongoing danger',
  'Lean forward, grab cover, track the consequence spreading past the landmark',
  'Brace or duck behind cover, grip tight, keep the threat visible in depth',
  'Short shaky handheld tilt following the still-active force, then settle',
  'hold steady on the consequence, unobstructed with sharp detail, no whip pan or zoom',
  'Catch breath, wipe dust or water, flinch at the physical aftermath',
  'Slow, uneasy ease back to the transformed landmark and hold',
];


// Continuity locks physical state, not composition. The subject remains recognizable
// while each successive frame discovers a different part of the same world.
const visualCoverage = [
  ['era reveal', 'Wide environmental establishing', 'Reveal the distinctive place and era at arrival: foreground texture or artifact, midground activity and a readable distant landscape or architecture. The portal is secondary.'],
  ['world in depth', 'Expansive environmental wide', 'Look past the first foreground to a different, era-specific vista or active part of the setting. Show scale through near and far objects.'],
  ['living context', 'Contextual medium', 'Reveal a period-specific activity, natural process, inhabitants or animals responding to the visible event; retain the event or its cue in depth.'],
  ['change spreads', 'Layered deep-focus wide', 'Follow the change through a new adjacent part of the environment; make the extent visible across foreground, middle distance and background.'],
  ['tactile evidence', 'Close foreground with contextual depth', 'Give a distinct physical clue or era-specific artifact a readable foreground role while the event remains visible beyond it. Do not repeat the previous background crop.'],
  ['scale builds', 'Low or upward-looking environmental wide', 'Shift attention toward the larger scale or changing light, geometry, motion or atmosphere of the same event from a reachable position.'],
  ['defining spectacle', 'Event-dominant wide', 'Give the defining sight its most striking, legible composition and uninterrupted action; use plausible scale references rather than an isolated minor prop.'],
  ['human or natural consequence', 'Contextual reaction medium', 'Show an immediate consequence on the host or nearby people, wildlife, structures or terrain, revealing how the world has changed.'],
  ['changed world', 'Expansive payoff wide', 'Reveal the transformed world and the event’s consequence in depth. Echo a recognizable anchor from arrival without repeating its framing.'],
];

export function witnessVisualAt(panel, count = 9) {
  if (count === 1) return {
    focus: 'iconic master frame', shot: 'Layered event-dominant wide',
    direction: 'One striking era-specific master frame with a legible event, scale reference and rich, plausible foreground, middle distance and background.',
  };
  if (count === 2) return {
    focus: panel === 1 ? 'era and opening state' : 'visible transformation',
    shot: 'Matched environmental wide keyframe',
    direction: panel === 1
      ? 'Establish distinctive era evidence and the event before its defining change. Lock the camera and key world anchors for the ending keyframe.'
      : 'Retain the same camera, lens, geography and key anchors; make the completed change visibly unmistakable in the scene itself, not just a facial reaction.',
  };
  const climax = Math.max(2, Math.round(count * 7 / 9));
  const index = panel <= climax
    ? Math.round((panel - 1) * 6 / Math.max(1, climax - 1))
    : panel === count ? 8 : 7;
  const [focus, shot, direction] = visualCoverage[Math.max(0, Math.min(8, index))];
  return { focus, shot, direction };
}

export function witnessVisualDirection(count = 9, { legacyAftermath = false } = {}) {
  return [
    'TIME TRAVEL VISUAL DISCOVERY (ALL templates, including automatic ideas, selected events and custom briefs): establish the exact era and location before choosing a scene. Build a plausible visual inventory of period-appropriate architecture/infrastructure, everyday artifacts and tools, transport, clothing and inhabitants, landscape, flora, fauna, sky, weather and light. Include only elements that actually belong to the place, period and physical conditions: never fill every category as a checklist. No anachronisms; no other humans in prehuman worlds; no terrestrial wildlife, vegetation or weather on the airless Moon. Treat uncertain reconstruction and future design as illustrative, not confirmed fact.',
    'AWE AND PROGRESSION: choose a visually extraordinary defining event, scale, discovery or cultural achievement relevant to the user brief. A quiet historical encounter can be astonishing through craftsmanship, monumental architecture, bustle or rare detail; never manufacture an unrelated disaster. ' + (legacyAftermath ? '' : 'For an intense physical event, show the actual onset and unmistakable physical peak in full scale before the consequences, not only distant smoke or an aftermath. Amplify cinematic impression, not historical facts or incompatible hazards. ') + 'Every idea names its distinctive visual reveal and a progression of event-specific new discoveries or consequences, not a trivial object incident repackaged as history.',
    'ANTI-MONOTONY: a consistent world is NOT an identical background or camera crop. Keep the same physical event, geography, identity, props, direction of movement and accumulated changes; vary reachable viewpoints, focal subjects, foreground/middle/background depth, shot scale and visual composition. Do not spend three or more panels looking at the same minor object or static background with only a different host expression. Each panel must reveal a new concrete era detail, stage of the event, change in scale, consequence or physically different view. Keep visual transitions causal and achievable in the chosen duration.',
    count === 2 ? 'Two-keyframe exception: match lens and camera position; visual variety comes from the unmistakable change within the frame.'
      : 'Use a contextual wide opening, environment discoveries, distinct foreground evidence, a scale-building view, an event-dominant climax and a transformed-world closing as panel count allows. In selfie shots let the era fill the background; in first-person POV keep every viewpoint reachable by the host, never an aerial or external view. Only third-person mode may use external camera coverage.',
    'IMAGE/VIDEO PARITY: write each panel’s actual new visual focus, specific setting and key object in the scene action/setting/key-object fields, not generic labels. Preserve the exact starting pose, camera and visible physical state in the video; motion reveals the next state rather than repeating, teleporting or changing the world. The contact sheet must be legible as different visual beats even without dialogue or captions.',
  ].join('\n');
}

export function isLunarWitness({ locationId = '', brief = '', environment = '' } = {}) {
  if (locationId === 'world_apollo11_1969') return true;
  if (locationId && /^(?:world_|future_|[a-z]+_.*_\d+$)/.test(locationId) && !locationId.startsWith('custom')) return false;
  return /\b(?:apollo\s*11|sea of tranquility|mare tranquillitatis|lunar module|moon landing|pendaratan (?:di |ke )?bulan|permukaan bulan)\b/i.test(
    [brief, environment].join(' ')
  );
}

export const lunarWitnessEnvironment = 'LUNAR ENVIRONMENT LOCK: The Sea of Tranquility is an airless vacuum. Hard direct sunlight and black sky; no atmospheric mist, clouds or volumetric fog. Engine-driven regolith travels outward in low ballistic streaks and clears when thrust ends. Keep one fixed rock, stable Earth sightline and coherent lander geometry. The panel-specific event state overrides any generic reference to descent in the environment description. The clear pressure helmet stays sealed; the outer gold sun visor may be raised only with the transparent pressure bubble visibly intact. No bare face exposed to vacuum.';

export const lunarWitnessAudio = 'Suit-internal breath and physically transmitted suit contact only; recorded microphone/radio speech only when speech is enabled; when silent, no speech; no airborne engine roar, wind, or open-air footsteps in vacuum. Preserve silence outside the suit.';

export function contextualizeWitnessStyle(style = '', { lunar = false } = {}) {
  const contextual = String(style)
    .replace(/sweeping atmospheric depth with volumetric sunlight and mist/gi, 'depth from era-appropriate physical lighting and composition')
    .replace(/historically authentic weathered stone, wood, and handwoven textile fidelity/gi, 'materials and textures appropriate to the actual place and era');
  return lunar ? contextual.replace(/volumetric depth (?:interaction|& accurate world physics)/gi, 'spatial depth and accurate vacuum physics') : contextual;
}

export function witnessContinuityAt(panel, count = 9, { drastic = false, lunar = false, legacyAftermath = false } = {}) {
  const climax = count <= 2 ? count : Math.max(2, Math.round(count * 7 / 9));
  const last = panel === count;
  const before = panel < climax;
  const phase = legacyAftermath
    ? last ? 'aftermath closing' : panel === climax ? 'strongest ongoing consequence' : 'ongoing aftermath'
    : panel === climax ? 'defining change' : before ? 'approach / buildup' : 'post-event consequence';
  let still, motion;
  if (!legacyAftermath && count === 2) {
    still = panel === 1
      ? 'START KEYFRAME: show the uncompleted event before its defining change.'
      : 'END KEYFRAME: show the completed event and visible consequence from the same camera, no repeated onset.';
    motion = 'Traverse the defining change once between the two keyframes in an uninterrupted visible action; do not skip the transition or reset positions.';
  } else if (panel === climax && !legacyAftermath) {
    still = 'Start with the defining action visibly in progress, immediately before the irreversible change; frame its point of contact or transformation unobstructed.';
    motion = 'CLIMAX: capture the irreversible change visibly within this ONE uninterrupted shot, from the exact opening state through completion. Hold the completed state before the cut. Never skip directly from buildup to aftermath.';
  } else if (legacyAftermath) {
    still = 'Remain inside the already-started aftermath; inherit the previous changed geography and ongoing physical effects. Never replay the original onset.';
    motion = panel === climax
      ? 'CLIMAX: show the strongest ongoing consequence developing visibly in this uninterrupted shot, hold the result; never replay the original peak.'
      : 'Advance the already-unfolding consequences without rewinding; preserve the physical state inherited from the previous shot.';
  } else if (before) {
    still = panel === 1 ? 'Establish the first visible physical state of the event and its fixed landmark.' : 'Inherit the previous physical state; show only the next forward stage of the same event, not an earlier stage.';
    motion = 'Advance the event continuously from this exact still. Finish at the next shot’s starting physical state, never repeat or reverse an earlier action.';
  } else {
    still = 'The decisive change is complete. Keep the new physical state, never return to buildup.';
    motion = 'Keep the completed event intact while showing its visible consequence and the host reaction.';
  }
  if (drastic && !legacyAftermath) {
    const focus = count === 1 ? 6 : panel <= climax ? Math.round((panel - 1) * 6 / Math.max(1, climax - 1)) : last ? 8 : 7;
    still += ' SPECTACLE: ' + spectacleBeats[focus][1] + ' Use physically plausible event scale with visible near/mid/far objects; no graphic harm.';
    motion += ' Advance the selected force once with credible gravity, inertia, distance and propagation; use elapsed time between shots when needed, never a simultaneous impossible effect.';
    if (panel === climax && count !== 2) {
      still = 'PEAK FIRST FRAME: show the actual defining physical change visibly beginning (contact, rupture, surge or selected transformation), not just the warning. Make it legible and event-dominant; video completes or advances this SAME change once. ' + spectacleBeats[6][1];
      motion = 'CLIMAX: capture the irreversible change visibly within this ONE uninterrupted shot from the exact opening state through completion; no second strike or reset. Use physically plausible motion and timing.';
    }
    if (panel === climax) motion += ' The event itself must be unmistakably visible, not merely smoke or a shocked face.';
  }
  if (!drastic && !legacyAftermath && !lunar && count > 2) {
    if (panel === climax) {
      still = 'Frame the route just before the destination or the main discovery comes into full view.';
      motion = 'CLIMAX: reveal the main discovery in one uninterrupted shot, then hold the view. Keep the geography intact.';
    }
    still += ' WALKING VLOG ROUTE: ' + explorationBeats[Math.round((panel - 1) * 8 / (count - 1))][1];
    motion += ' Follow the reachable route with visible host movement or a motivated pause; reveal a different era-specific point of interest. For a peaceful visit the defining change is the host physically reaching and revealing a new sight; interpret event state and changed world as the connected exploration route rather than fabricating a crisis or reset.';
  }
  if (last && !drastic && !lunar && !legacyAftermath && count>2) motion += ' CLOSE: settle on the destination and let the host react naturally.';
  else if (last) motion += ' CLOSE: hold the changed landmark and the host’s earned emotional response, using face only when allowed by the selected camera; leave a clean final hold.';
  if (lunar && !drastic && !legacyAftermath) {
    if (before) {
      still += ' Eagle is descending toward the same touchdown point; the landing-pad gap never increases between shots.';
      motion += ' Preserve scale, sightline and ground landmarks across cuts; the landing-pad gap decreases naturally, never lifts or jumps backward.';
    } else if (panel === climax) {
      still += count === 2 ? ' Eagle is grounded, with the engine off.' : ' Eagle landing pads are just above the same regolith surface.';
      motion += ' Show the landing pads contact the surface, the descent stop, engine thrust end and low dust streaks clear; no cut before touchdown.';
    } else {
      still += ' Eagle remains grounded, engine off; dust has settled or is clearing.';
      motion += ' Keep Eagle motionless on the same landing point; no thruster restart, hovering or renewed descent.';
    }
    still += ' Clear pressure helmet stays sealed, no atmospheric haze.';
    motion += ' Vacuum physics and sealed pressure helmet stay intact.';
  }
  const visual = witnessVisualAt(panel, count);
  still += ' VISUAL DISCOVERY: ' + visual.direction;
  motion += ' Preserve this panel’s distinct visual focus (' + visual.focus + ') from its opening frame; advance the physical event without resetting the setting.';
  return { phase, still, motion, climax };
}

// Catch exact recycled descriptions. This is a deterministic floor, not semantic
// image analysis: different wording can still describe the same composition.
export function validateWitnessVisualRepetition(scenes = []) {
  if (!Array.isArray(scenes) || scenes.length < 3) return '';
  const normalize = value => typeof value === 'string' ? value.toLowerCase().trim().replace(/\s+/g, ' ') : '';
  const seen = new Map();
  for (const [idx, scene] of scenes.entries()) {
    const parts = [scene?.englishAction, scene?.englishSetting, scene?.englishKeyObject].map(normalize);
    const key = parts.every(Boolean) ? parts.join(' | ') : normalize(scene?.description);
    if (!key) continue;
    const times = (seen.get(key) || 0) + 1;
    if (times >= 3) return 'repeated visual composition at panel ' + (idx + 1) + ': reveal a new era detail or physical consequence';
    seen.set(key, times);
  }
  return '';
}

// For new generated blueprints. Saved projects without this metadata remain readable.
export function validateWitnessStateChain(scenes = [], { expectedPanelCount = Array.isArray(scenes) ? scenes.length : 0, drastic = false, legacyAftermath = false } = {}) {
  if (!Array.isArray(scenes) || scenes.length !== expectedPanelCount || !scenes.length) return 'incomplete event state plan';
  const normalize = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toLowerCase() : '';
  const seen = new Set();
  let previousEnd = '';
  for (let idx = 0; idx < scenes.length; idx++) {
    const state = scenes[idx]?.eventState;
    const start = normalize(state?.start), end = normalize(state?.end);
    const expected = witnessContinuityAt(idx + 1, scenes.length, { drastic, legacyAftermath });
    if (!start || !end || normalize(state?.phase) !== expected.phase) return 'missing or invalid event state at panel ' + (idx + 1);
    if (idx && start !== previousEnd) return 'event state discontinuity at panel ' + (idx + 1);
    if (end !== start && seen.has(end)) return 'event state replays an earlier stage at panel ' + (idx + 1);
    // A defining change must be visible, not merely the same still state.
    if (idx + 1 === expected.climax && start === end) return 'no visible climax transition at panel ' + (idx + 1);
    seen.add(start);
    seen.add(end);
    previousEnd = end;
  }
  return validateWitnessVisualRepetition(scenes);
}

const eventStateLock = 'EVENT STATE CONTINUITY: Plan the physical start and end state of each shot; inherit the preceding end state exactly, then advance it once. Keep the same geography, screen direction, object scale, key prop positions, and accumulated physical effects. Changes of camera angle must not reset the event. The climax must be an uninterrupted visible transition, not a cut from before to after. Let the closing reaction arise from the actual completed event.';

export function witnessShot(panel, camera = 'auto', options = {}) {
  const afterPeak = Boolean(options?.legacyAftermath);
  const [beat, action] = (afterPeak ? aftermathBeats : options?.drastic ? spectacleBeats : options?.lunar ? beats : explorationBeats)[panel - 1];
  const pov =
    camera === 'first_person_pov' || (camera === 'auto' && !facePanels.has(panel));
  const angle = pov
    ? 'Eye-level POV through host eyes, host face off camera'
    : camera === 'cinematic_third_person'
      ? 'Third-person cinematic witness view'
      : 'Handheld host reaction with event in depth, arm-length wide selfie, host at the edge';
  const visual = witnessVisualAt(panel, 9);
  const shot = pov ? 'Eye-level POV — ' + visual.shot
    : camera === 'cinematic_third_person' ? visual.shot
    : 'Handheld wide selfie — ' + visual.shot + ' in depth';
  return { panel, beat, action, pov, angle, shot, visualFocus: visual.focus,
    movement: (afterPeak ? aftermathMovements : options?.drastic || options?.lunar ? movements : explorationMovements)[panel - 1] };
}

export function witnessCamera(camera = 'auto') {
  if (camera === 'first_person_pov')
    return 'CAMERA PERSPECTIVE LOCK (FIRST-PERSON EYE-LEVEL POV). Use sleeves, fingers or breath at the edge. Never show the host face.';
  if (camera === 'cinematic_third_person')
    return 'Stay in third person. Cut between the host and an over-shoulder view of the event.';
  if (camera === 'vlog_host')
    return 'HANDHELD HOST VLOG. Keep the host visible in every shot from an arm-length 20–24mm lens. Frame their face at the extreme side on panel 7 to leave the iconic instant clear. Follow their grip and breathing. No external camera or drone.';
  return 'MIXED WITNESS POV. Show the host in a handheld vlog on 1, 3, 8 ONLY. Look directly through their eyes on 2, 4, 5, 6, 7, 9. Keep host face and reflections out of these six frames even with a portrait reference. Match gaze across each cut. No split screens.';
}

function aftermathDirection(camera, count) {
  return [
    'TIME TRAVEL EYEWITNESS: ONE MINUTE AFTER THE PEAK. The defining event has already happened one minute ago. On Panel 1 ONLY, show the host having just stepped out of a brief, realistic glowing energy time-travel portal/gate closing and fading behind them so viewers understand the arrival (never block the era or hazard, and do NOT show the portal on Panels 2–9). The host is physically inside the still-dangerous aftermath, never before it and never at the original onset. Do not rewind to the normal scene or show the peak as a future beat. Panel 7 is the strongest visible consequence of the aftermath, not the original event.',
    witnessCamera(camera),
    eventStateLock,
    witnessVisualDirection(count, { legacyAftermath: true }),
    witnessExplorationDirection({ drastic: true, count }),
    'ENVIRONMENT LOCK: match the actual era and physical conditions; do not transfer unrelated atmosphere, materials or sound into the setting.',
    'Show the ongoing force at human height: smoke, ashfall, fire, failing structures, surging water, gale, shaken ground or changed sky as fits the event. Spread environmental damage and weathering coherently across the frames. The event must fill the view, not a distant postcard. No external view of the camera operator unless third-person mode was selected.',
    'EMOTIONAL ACTING LOCK: The host visibly feels the danger one minute after the peak. Use intense, candid, lived-in reactions: wide eyes, pinched brows, tense jaw, quick shallow breathing, flinching, covering ears or mouth, gripping a rail or clothing, hunched protective posture, looking for escape or shelter, trembling hands. Dialogue-face sync must show real fear, panic, anxiety or shock. If the event is awe rather than immediate threat, show stunned, breathless, overwhelmed tension. Never a calm presenter smile, relaxed posture or cheerful delivery. Let emotion evolve but never reset to calm.',
    'Dress the host for this era and these exact conditions: period-appropriate garments affected by the event (soot, ash, dust, rain, sea spray, mud, smoke, windblown hair, soaked or torn fabric where plausible). The host face stays consistent; outfit is not copied from a modern reference photo.',
    count === 9
      ? 'Nine-panel aftermath progression (adapt only if a different panel count was explicitly requested):\n' +
        aftermathBeats.map(([name, action], i) => i + 1 + '. ' + name + ': ' + action + ' ' + witnessShot(i + 1, camera, { legacyAftermath: true }).angle + '. ' + witnessShot(i + 1, camera, { legacyAftermath: true }).shot + '. ' + witnessVisualAt(i + 1, count).direction + ' ' + aftermathMovements[i] + '.').join('\n')
      : 'Fit the one-minute-later moment, ongoing threat, intense emotional reaction and physical consequence into the requested frame count. Prioritize the visible aftermath and how the host feels it.',
    'Before delivery check that the story clearly reads as happening AFTER the peak, that the host looks and sounds genuinely afraid or overwhelmed by what is still unfolding, and that wardrobe fits the era and event conditions.',
  ].join('\n');
}

export function witnessDirection(camera = 'auto', count = 9, options = {}) {
  if (options?.legacyAftermath) return aftermathDirection(camera, count);
  if (options?.drastic) return [
    'TIME TRAVEL EYEWITNESS: ACTUAL DEFINING EVENT.',
    spectacleRule, witnessCamera(camera), eventStateLock, witnessVisualDirection(count),
    witnessExplorationDirection({ drastic: true, count }),
    'EMOTIONAL ACTING LOCK: Show real fear, panic, anxiety or shock as the threat develops; for an awe-only event use overwhelmed wonder. Keep the host at the edge of frame and dress them for the era; let ash, wetness, wind or dust accumulate only as appropriate.',
    count === 9 ? 'Nine-panel spectacle progression:\n' + spectacleBeats.map(([name, action], i) => (i + 1) + '. ' + name + ': ' + action + ' ' + witnessShot(i + 1, camera, { drastic: true }).angle + '. ' + witnessVisualAt(i + 1, count).direction).join('\n') : 'Adapt warning, visible defining change, and distinct consequences to the requested count; never use the host reaction alone as a climax.',
    'Before delivery compare all panels: each advances an actual physical state or reveals distinct evidence and the peak is legible even without speech.',
  ].join('\n');
  return [
    'TIME TRAVEL EYEWITNESS. The host experiences the defining event in real time, physically affected but never changing its outcome. On Panel 1 ONLY, show the host having just stepped out of a brief, realistic glowing energy time-travel portal/gate closing and fading behind them so viewers understand the arrival (never block the era or event, and do NOT show the portal on Panels 2–9). Explore the selected era in real time, never as a retrospective lecture, posed introduction or unrelated twist. For peaceful visits show a meaningful new discovery instead of invented danger.',
    witnessCamera(camera),
    eventStateLock,
    witnessVisualDirection(count),
    witnessExplorationDirection({ lunar: options?.lunar, count }),
    'ENVIRONMENT LOCK: actual location, era, physics, protective equipment, light, materials and sound take precedence over generic visual-style keywords. Do not import atmospheres, materials or effects from unrelated settings.',
    'Capture the seconds of the event from within it, at human height. In stills convey movement with foreground parallax, a sleeve, grip or environmental particles where plausible. Use realistic scale, never arbitrary shake or smeared faces. In video, start from the exact still, move in response to what is seen, and settle before the peak. Maintain coherent geography and event axis where relevant; actively advance along a connected route with changing foreground, scale and points of interest across cuts. The event must be legible, never a distant postcard. An external view is allowed only in third-person mode.',
    'For a defining physical event, the climax shows the irreversible change itself, neither the buildup nor just its aftermath. For a peaceful visit, the climax is reaching and revealing the most remarkable sight or activity. In a nine-panel sequence this is Panel 7. Start its video just before that visible transition, show the action or reveal complete without a cut, then hold on the new view or changed state. If speech is enabled, share a brief natural Indonesian observation or reaction, then leave room for physically timed sound or silence. Never invent an immediate boom from a distant flash.',
    'Use cinematic realism unless the user specified another style. Show scale with nearby textures, midground action and a distant landmark. Track one coherent light source, horizon, screen direction, wardrobe, weather and accumulated wetness or dust. Keep the action legible at thumbnail size. An identity anchor describes continuity, not a demand for a visible face.',
    count === 9
      ? 'Nine-panel progression (adapt only if a different panel count was explicitly requested):\n' +
        (options?.lunar ? beats : explorationBeats).map(([name, action], i) => i + 1 + '. ' + name + ' — ' + action + ' ' + witnessShot(i + 1, camera, options).angle + '. ' + witnessShot(i + 1, camera, options).shot + '. ' + witnessVisualAt(i + 1, count).direction + ' ' + witnessShot(i + 1, camera, options).movement + '.').join('\n')
      : 'Fit era arrival, exploration, unmistakable discovery or event and its consequence to the requested frame count. Prioritize the event if only one frame.',
    'Before delivery check that the era and event are identifiable without captions, that the beginning and defining discovery or climax are visibly different, and that the same action and framing carry into each motion prompt.',
  ].join('\n');
}

export function eventDirection(locationId = '', brief = '') {
  const text = String(brief).split('\n')[0].toLowerCase();
  if (isLunarWitness({ locationId, brief: text }))
    return 'Apollo 11, 20 July 1969: Eagle touches down in the Sea of Tranquility; the first crew moonwalk occurs later, not during this sequence. ' + lunarWitnessEnvironment + ' ' + lunarWitnessAudio + ' Show the pad gap decreasing continuously, then actual pad contact in one shot; after touchdown the lander remains grounded and the host observes the changed site.';
  if (!locationId && /jakarta/.test(text) && /(?:3|tiga) juta tahun/.test(text) && /lalu|silam/.test(text))
    return 'Illustration of Pliocene terrain in the area now called Jakarta. Preserve the requested place and era. No settlement, vehicles, other humans, or non-avian dinosaurs. Do not claim the local shoreline is known.';
  if (locationId === 'world_titanic_1912' || (!locationId && /titanic|titanik/.test(text)))
    return 'RMS Titanic, North Atlantic, final plunge early 15 April 1912 unless the brief specifies an earlier moment. From the sloping deck a gloved hand grips the rail. Loose objects slide toward the bow. Along that rail the dark sea overtakes successive deck fittings and the bow disappears. The host slips and catches hold. Respect the horizon and dim period lighting, lights failing before the plunge. No simultaneous iceberg strike, aerial exterior, film characters or sensationalized victims.';
  if (
    locationId === 'world_cretaceous_66m' ||
    (!locationId && /chicxulub|(?:asteroid|meteor).*dinosau|dinosau.*(?:meteor|asteroid|punah)|66 juta tahun|kapur akhir/.test(text))
  )
    return 'Late Cretaceous reconstruction, about 66 million years ago. For the extinction event, a moving second shadow crosses ferns before the lone traveler looks up. A searing asteroid trail and distant impact flash silhouette fleeing dinosaurs against the valley. The host shields their eyes and ducks behind a bank. Light arrives before any distant rumble; allow elapsed time for pressure effects. No other humans, no impossible overhead view of the crater. Animal reactions are dramatized.';
  return '';
}
