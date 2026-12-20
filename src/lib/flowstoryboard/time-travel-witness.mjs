// One shot list for the web compiler, the image renderer and remote MCP.
const beats = [
  [
    'First warning',
    'A physical clue interrupts the host mid-action. Establish the danger in the same frame.',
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
const facePanels = new Set([1, 3, 5, 8]);

export function witnessShot(panel, camera = 'auto') {
  const [beat, action] = beats[panel - 1];
  const pov =
    camera === 'first_person_pov' || (camera !== 'cinematic_third_person' && !facePanels.has(panel));
  const angle = pov
    ? 'Eye-level POV through host eyes, host face off camera'
    : camera === 'cinematic_third_person'
      ? 'Third-person cinematic witness view'
      : 'Handheld host reaction with event in depth';
  return { panel, beat, action, pov, angle };
}

export function witnessCamera(camera = 'auto') {
  if (camera === 'first_person_pov')
    return 'CAMERA PERSPECTIVE LOCK (FIRST-PERSON EYE-LEVEL POV). Use sleeves, fingers or breath at the edge. Never show the host face.';
  if (camera === 'cinematic_third_person')
    return 'Stay in third person. Cut between the host and an over-shoulder view of the event.';
  return 'MIXED WITNESS POV (vlog_host). Match the host gaze to the next eye-level view. On a nine-panel grid show the host on 1, 3, 5, 8 and look through their eyes on 2, 4, 6, 7, 9. On POV shots keep the face out of frame even with a portrait reference. No split screens.';
}

export function witnessDirection(camera = 'auto', count = 9) {
  return [
    'TIME TRAVEL EYEWITNESS. The host experiences the defining event in real time, physically affected but never changing its outcome. No retrospective tour, generic portal, posed introduction or unrelated twist. For peaceful events use anticipation and a tangible change instead of invented danger.',
    witnessCamera(camera),
    'Use cinematic realism unless the user specified another style. Show scale with nearby textures, midground action and a distant landmark. Track one coherent light source, horizon, screen direction, wardrobe, weather and accumulated wetness or dust. Keep the action legible at thumbnail size. An identity anchor describes continuity, not a demand for a visible face.',
    count === 9
      ? 'Nine-panel progression (adapt only if a different panel count was explicitly requested):\n' +
        beats.map(([name, action], i) => i + 1 + '. ' + name + ' — ' + action).join('\n')
      : 'Fit warning, escalation, unmistakable event and physical consequence to the requested frame count. Prioritize the event if only one frame.',
    'Before delivery check that the event is identifiable without captions, that its onset and climax are visibly different, and that the same action and framing carry into each motion prompt.',
  ].join('\n');
}

export function eventDirection(locationId = '', brief = '') {
  const text = String(brief).split('\n')[0].toLowerCase();
  if (!locationId && /jakarta/.test(text) && /(?:3|tiga) juta tahun/.test(text) && /lalu|silam/.test(text))
    return 'Illustration of Pliocene terrain in the area now called Jakarta. Preserve the requested place and era. No settlement, vehicles, other humans, or non-avian dinosaurs. Do not claim the local shoreline is known.';
  if (locationId === 'folklore_malin_kundang_padang' || (!locationId && /malin[ _-]*kundang/.test(text)))
    return 'Minangkabau legend at Pantai Air Manis. In sea spray the host sees Malin kneel. Hold Malin in the same pose against the same rock as a wet stone texture crosses his fingers, sleeve and face, ending in a bowed stone figure. Keep the host human and separate. A breaking wave forces the host back, then recedes around the stone. Treat this as folklore.';
  if (locationId === 'world_titanic_1912' || (!locationId && /titanic|titanik/.test(text)))
    return 'RMS Titanic, North Atlantic, final plunge early 15 April 1912 unless the brief specifies an earlier moment. From the sloping deck a gloved hand grips the rail. Loose objects slide toward the bow. Along that rail the dark sea overtakes successive deck fittings and the bow disappears. The host slips and catches hold. Respect the horizon and dim period lighting, lights failing before the plunge. No simultaneous iceberg strike, aerial exterior, film characters or sensationalized victims.';
  if (
    locationId === 'world_cretaceous_66m' ||
    (!locationId && /chicxulub|(?:asteroid|meteor).*dinosau|dinosau.*(?:meteor|asteroid|punah)|66 juta tahun|kapur akhir/.test(text))
  )
    return 'Late Cretaceous reconstruction, about 66 million years ago. For the extinction event, a moving second shadow crosses ferns before the lone traveler looks up. A searing asteroid trail and distant impact flash silhouette fleeing dinosaurs against the valley. The host shields their eyes and ducks behind a bank. Light arrives before any distant rumble; allow elapsed time for pressure effects. No other humans, no impossible overhead view of the crater. Animal reactions are dramatized.';
  return '';
}
