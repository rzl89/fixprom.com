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
  ['Aftermath', 'Return to the earlier landmark, visibly changed. Let that contrast close the story.'],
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
  ['Changed world', 'Return to the earlier landmark, unmistakably transformed. Hold on the lingering fear or unease of the host before the final beat ends. No return to the normal pre-event world.'],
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

export function witnessShot(panel, camera = 'auto', options = {}) {
  const afterPeak = Boolean(options?.drastic);
  const [beat, action] = (afterPeak ? aftermathBeats : beats)[panel - 1];
  const pov =
    camera === 'first_person_pov' || (camera === 'auto' && !facePanels.has(panel));
  const angle = pov
    ? 'Eye-level POV through host eyes, host face off camera'
    : camera === 'cinematic_third_person'
      ? 'Third-person cinematic witness view'
      : 'Handheld host reaction with event in depth, arm-length wide selfie, host at the edge';
  return { panel, beat, action, pov, angle, movement: (afterPeak ? aftermathMovements : movements)[panel - 1] };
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
    'Show the ongoing force at human height: smoke, ashfall, fire, failing structures, surging water, gale, shaken ground or changed sky as fits the event. Spread environmental damage and weathering coherently across the frames. The event must fill the view, not a distant postcard. No outside view of the camera operator.',
    'EMOTIONAL ACTING LOCK: The host visibly feels the danger one minute after the peak. Use intense, candid, lived-in reactions: wide eyes, pinched brows, tense jaw, quick shallow breathing, flinching, covering ears or mouth, gripping a rail or clothing, hunched protective posture, looking for escape or shelter, trembling hands. Dialogue-face sync must show real fear, panic, anxiety or shock. If the event is awe rather than immediate threat, show stunned, breathless, overwhelmed tension. Never a calm presenter smile, relaxed posture or cheerful delivery. Let emotion evolve but never reset to calm.',
    'Dress the host for this era and these exact conditions: period-appropriate garments affected by the event (soot, ash, dust, rain, sea spray, mud, smoke, windblown hair, soaked or torn fabric where plausible). The host face stays consistent; outfit is not copied from a modern reference photo.',
    count === 9
      ? 'Nine-panel aftermath progression (adapt only if a different panel count was explicitly requested):\n' +
        aftermathBeats.map(([name, action], i) => i + 1 + '. ' + name + ': ' + action + ' ' + witnessShot(i + 1, camera, { drastic: true }).angle + '. ' + aftermathMovements[i] + '.').join('\n')
      : 'Fit the one-minute-later moment, ongoing threat, intense emotional reaction and physical consequence into the requested frame count. Prioritize the visible aftermath and how the host feels it.',
    'Before delivery check that the story clearly reads as happening AFTER the peak, that the host looks and sounds genuinely afraid or overwhelmed by what is still unfolding, and that wardrobe fits the era and event conditions.',
  ].join('\n');
}

export function witnessDirection(camera = 'auto', count = 9, options = {}) {
  if (options?.drastic) return aftermathDirection(camera, count);
  return [
    'TIME TRAVEL EYEWITNESS. The host experiences the defining event in real time, physically affected but never changing its outcome. On Panel 1 ONLY, show the host having just stepped out of a brief, realistic glowing energy time-travel portal/gate closing and fading behind them so viewers understand the arrival (never block the era or event, and do NOT show the portal on Panels 2–9). No retrospective tour, posed introduction or unrelated twist. For peaceful events use anticipation and a tangible change instead of invented danger.',
    witnessCamera(camera),
    'Capture the seconds of the event from within it, at human height. In stills convey movement with foreground parallax, a sleeve, grip or environmental particles where plausible. Use realistic scale, never arbitrary shake or smeared faces. In video, start from the exact still, move in response to what is seen, and settle before the peak. Keep the same sightline from 4 through 7. The event must fill the view, not a distant postcard. No outside view of the camera operator.',
    'Panel 7 shows the irreversible change itself, neither the buildup nor just its aftermath. If speech is enabled, one brief Indonesian reaction at onset, then clear space for the physically timed sound or silence. Never invent an immediate boom from a distant flash.',
    'Use cinematic realism unless the user specified another style. Show scale with nearby textures, midground action and a distant landmark. Track one coherent light source, horizon, screen direction, wardrobe, weather and accumulated wetness or dust. Keep the action legible at thumbnail size. An identity anchor describes continuity, not a demand for a visible face.',
    count === 9
      ? 'Nine-panel progression (adapt only if a different panel count was explicitly requested):\n' +
        beats.map(([name, action], i) => i + 1 + '. ' + name + ' — ' + action + ' ' + witnessShot(i + 1, camera).angle + '. ' + movements[i] + '.').join('\n')
      : 'Fit warning, escalation, unmistakable event and physical consequence to the requested frame count. Prioritize the event if only one frame.',
    'Before delivery check that the event is identifiable without captions, that its onset and climax are visibly different, and that the same action and framing carry into each motion prompt.',
  ].join('\n');
}

export function eventDirection(locationId = '', brief = '') {
  const text = String(brief).split('\n')[0].toLowerCase();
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
