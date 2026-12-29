// Compact public choices shared by Idea Studio and the host-only MCP intake.
export const travelDurations = ['15s', '30s', '45s', '60s'];
export const travelEvents = [
  [
    'world_cretaceous_66m',
    'meteor',
    'Chicxulub',
    '66 juta tahun lalu',
    'Kilat tumbukan membelah langit',
    'Rekonstruksi',
  ],
  ['world_titanic_1912', 'ship', 'Atlantik Utara', '15 April 1912', 'Detik terakhir Titanic', 'Rekonstruksi'],
  [
    'krakatau_selat_sunda_1883',
    'volcano',
    'Selat Sunda',
    '1883',
    'Krakatau menggelapkan pesisir',
    'Rekonstruksi',
  ],
  ['world_pompeii_79ad', 'ruins', 'Pompeii', '79 M', 'Hujan batu apung di jalan kota', 'Rekonstruksi'],
  [
    'jakarta_pliocene',
    'coast',
    'Wilayah Jakarta',
    '3 juta tahun lalu',
    'Tebing purba tersibak air surut',
    'Ilustrasi prasejarah',
  ],
  [
    'future_jakarta_seawall_2090',
    'city',
    'Teluk Jakarta',
    '2090',
    'Distrik terapung terangkat ombak',
    'Skenario masa depan',
  ],
  [
    'future_biak_spaceport_2115',
    'rocket',
    'Pulau Biak',
    '2115',
    'Peluncuran di atas Pasifik',
    'Skenario masa depan',
  ],
  ['future_mars_dawn', 'mars', 'Mars', '2300', 'Matahari biru di balik kubah', 'Skenario masa depan'],
].map(([id, art, place, era, peak, label]) => ({
  id,
  art,
  place,
  era,
  peak,
  label,
  future: label === 'Skenario masa depan',
}));

export const fantasyOnlyMessage = 'Cerita rakyat dan legenda kini tersedia khusus di kategori Fantasy & Mythology. Pilih kategori tersebut atau pilih momen Time Travel lain.';

export function isMovedTimeTravelLocation(id = '') {
  return /^(?:folklore_|ai_tt_nusantara_folklore_)/i.test(String(id || '').trim());
}

export function travelLabel(text = '') {
  if (/legenda|dongeng|cerita rakyat|malin kundang|sangkuriang/i.test(text)) return 'Legenda';
  if (
    /masa depan|akan datang|\b(?:20[3-9]\d|2[1-9]\d\d|[3-9]\d{3})\b/i.test(text) &&
    !/tahun (?:yang )?lalu/i.test(text)
  )
    return 'Skenario masa depan';
  return 'Rekonstruksi / ilustrasi';
}

export const momentRule =
  'LOCK the selected place, event and era in every output. Identify hypothetical future or reconstruction in the summary. Show one or two grounded facts in action, never invent evidence, dates or eyewitness quotes. Personal reactions are dramatized. Follow a coherent, physically reachable walking-vlog route with multiple distinct era-specific activities and visual discoveries where safe; use motivated turns or pauses during a constrained or dangerous event. Keep camera perspective and physical continuity, not an identical composition. On Panel 1 ONLY, show the host having just stepped out of a brief glowing time-travel portal/gate closing behind them so viewers understand the arrival (never repeat the portal on Panels 2–9). For a defining physical event only: Panel 6 is onset, 7 the unmistakable peak, 8 the response, 9 the changed world. For a peaceful visit, panel 7 reveals the most remarkable discovery; do not manufacture a crisis. Show the era through the chosen camera mode. Match the same panel number and time for image, motion, speech and sound. For a solo host, use the shared active spoken-panel plan and per-shot timing budget (15s: 1, 2, 5, 7; for 30–60s all nine panels are available, with natural pauses where needed) using everyday Bahasa Indonesia lines, explaining the visible activity or discovery and adding simple grounded context. When speech is enabled, Panel 1 MUST immediately tell viewers what year or era they just arrived in using simple everyday words; include location if timing allows (never scientific jargon like "Akhir Kapur", "Pliosen", "Chicxulub", "piroklastik", or "kaldera"). Never repeat or paraphrase the same sentence across panels and vary the voiceTag tone on consecutive spoken panels. Never force a dialogue partner.';

export const customResearchRule =
  'For custom locations use available web search to verify the place and era. Give source links outside the image. If the event is undocumented, offer plausible illustrated possibilities, labeled as such, without moving the user to a different era. When unavailable, disclose that sources could not be verified.';

// Catalog moments with a defining physical change. Quiet visits keep the exploration arc.
export const drasticTravelEventIds = new Set([
  'world_cretaceous_66m',
  'world_titanic_1912',
  'krakatau_selat_sunda_1883',
  'world_pompeii_79ad',
  'jakarta_pliocene',
  'future_jakarta_seawall_2090',
  'future_biak_spaceport_2115',
]);

const DRASTIC_EVENT_PATTERN = /\b(?:meletus|meletusnya|letusan|erupsi|bererupsi|erupt\w*|vulkanik|volcanic|vulkanologi|lava|lahar|awan panas|piroklastik|gunung api|gempa(?: bumi)?|earthquake|tsunami|ombak raksasa|gelombang pasang|badai|topan|siklon|angin kencang|puting beliung|tornado|hurricane|typhoon|banjir(?: bandang)?|flood\w*|tanah longsor|longsor|landslide|kebakaran(?: hutan)?|wildfire|ledakan|meledak|explosion|explode\w*|meteor(?:it)?|asteroid|komet|comet|kapal.{0,40}tenggelam|tenggelamnya kapal|kapal karam|karam|kandas|shipwreck|sinking(?: ship)?|titanic|titanik|pesawat jatuh|kecelakaan pesawat|plane crash|blizzard|badai salju|hujan es|cuaca ekstrem|extreme weather|perubahan cuaca|cuaca berubah|iklim berubah|gelombang panas|heatwave|kekeringan ekstrem|supervolcano)\b/i;

export function isDrasticTimeTravelEvent({
  locationId = '',
  customLocation = null,
  userBrief = '',
  extraText = '',
  drastic,
} = {}) {
  if (typeof drastic === 'boolean') return drastic;
  const id = String(locationId || customLocation?.id || '').trim().toLowerCase();
  const catalogEvent = travelEvents.find((event) => event.id === id);
  if (catalogEvent) return drasticTravelEventIds.has(id);
  const locationText = customLocation && typeof customLocation === 'object'
    ? [
        customLocation.titleId,
        customLocation.titleEn,
        customLocation.englishSettingAnchor,
        customLocation.researchFactId,
        customLocation.eraBadge,
      ].filter((value) => typeof value === 'string')
    : [];
  return DRASTIC_EVENT_PATTERN.test([userBrief, extraText, ...locationText].filter(Boolean).join('\n'));
}

export const postEventRule = [
  'AFTERMATH TIMING LOCK: ONE MINUTE AFTER THE PEAK. This is a drastic physical or visual event. The defining peak has ALREADY HAPPENED exactly one minute ago; it is never a future event in this story.',
  'Every panel is set from T+1 minute onward. Show the ongoing aftermath or ongoing force (smoke, ashfall, fire, collapsing structures, surging water, gale, shaken ground, changed sky) exactly as it is experienced now. Do not show the original onset as if it has not happened yet, and do not treat panel 7 as the original peak. Panel 7 carries the strongest visible consequence of the aftermath.',
  'If a literal one-minute gap would make it physically impossible for the host to witness anything, use the shortest elapsed time after the peak that is still physically plausible. Never rewind before the peak.',
  'LOCK the selected place, event and era in every output. Identify hypothetical future or reconstruction in the summary. Show one or two grounded facts in action, never invent evidence, dates or eyewitness quotes. Personal reactions are dramatized. Follow a coherent, physically reachable walking-vlog route with multiple distinct era-specific activities and visual discoveries where safe; use motivated turns or pauses during a constrained or dangerous event. Keep camera perspective and physical continuity, not an identical composition.',
  'The host is physically inside the peril one minute after the peak, still directly affected: breathless, tense, hyper-vigilant, fearful or panicking as the danger dictates. If the event is awe rather than immediate threat, use stunned, tense, overwhelmed wonder instead of a calm presenter voice.',
  'For solo host speech use the shared active spoken-panel plan (15s: 1, 2, 5, 7; 30–60s: all nine panels available, leaving physically necessary pauses). On Panel 1 ONLY, show the host having just stepped out of a brief glowing time-travel portal/gate closing behind them, and open with the year or era in plain everyday Indonesian (no scientific jargon like "Akhir Kapur", "Pliosen", "Chicxulub", or "piroklastik"). Spoken lines must be natural, informative, everyday Bahasa Indonesia appropriate to the host’s emotion (panic, fear, anxiety, shock) tied to the visible consequence in that same panel. Never repeat or paraphrase the same sentence across panels and vary the voiceTag tone on consecutive spoken panels. Never force a dialogue partner.',
].join(' ');

export const postEventMomentDetails = {
  world_cretaceous_66m:
    'Chicxulub aftermath about 66 million years ago, one minute after impact. The flash has just passed; a wall of heat, pressure, darkened dust and burning ferns reaches the lone host while the fading asteroid trail still scars the sky. Reveal a succession of Cretaceous details: fern-rich ground, plausible local trees and wildlife silhouettes, the dust-darkening horizon, and a wider visibly changed landscape. Only show fauna plausible for the selected region; no other humans, buildings, or impossible overhead crater view. Animal panic is dramatized.',
  world_titanic_1912:
    'RMS Titanic, North Atlantic, 15 April 1912, one minute after the final plunge has begun. The forward deck is already tilted, seawater sweeps past the rail, lights falter and loose objects slide. The host clings on inside the still-visible disaster. No fresh iceberg strike, aerial exterior, film characters or sensationalized victims.',
  krakatau_selat_sunda_1883:
    'Krakatau, Sunda Strait, 1883, one minute after the great eruption peak. Ash and pumice still erupt as daylight darkens over Anyer; ash falls on boats and roofs and a low rumble persists. The host stays on high ground near enough to witness and afraid of a possible surge. Keep distance and delayed sound.',
  world_pompeii_79ad:
    'Vesuvius, AD 79, one minute after the eruption peak. White pumice already falls heavily on Roman roofs, tiles crack under the load, dust hangs in the street and people hurry for cover. No rivers of lava. Collapse is imminent, not a first warning.',
  jakarta_pliocene:
    'Pliocene reconstruction for the area now called Jakarta, about 3 million years ago, one minute after the receding water reaches its most dramatic withdrawal. The exposed layered seabed, stranded fish, hissing foam and a distant low rumble leave the host tense and uneasy. The shoreline is conjectural. No settlement, vehicles, other humans or non-avian dinosaurs.',
  future_jakarta_seawall_2090:
    'Hypothetical floating Jakarta, 2090, one minute after the great wave lifts the district. Cabins tilt, loose objects slide, the hinged gangway strains against a fixed piling and warning lights flash. The host grips the rail in fear. Speculative, not a real prediction.',
  future_biak_spaceport_2115:
    'Speculative Biak spaceport, 2115, one minute after liftoff. The rocket climbs above the Pacific with a bright exhaust trail while the delayed roar and pressure shake the ground and ripple its reflection. The host is startled, tense and overwhelmed with awe. Not a real prediction.',
};

const POST_EVENT_BRIEF_MATCHERS = [
  ['world_titanic_1912', /\b(?:titanic|titanik)\b/i],
  ['krakatau_selat_sunda_1883', /\b(?:krakatau|krakatoa)\b/i],
  ['world_pompeii_79ad', /\b(?:pompeii|vesuvius|vesuvio)\b/i],
  ['world_cretaceous_66m', /\b(?:chicxulub|meteor(?:it)?|asteroid|kapur akhir|66 juta)\b/i],
  ['future_jakarta_seawall_2090', /\b(?:seawall|tanggul laut|2090)\b/i],
  ['future_biak_spaceport_2115', /\b(?:biak|2115)\b/i],
  ['jakarta_pliocene', /\b(?:pliocene|pliosen|3 juta tahun)\b/i],
];

export function getPostEventDetail({
  locationId = '',
  customLocation = null,
  userBrief = '',
  extraText = '',
} = {}) {
  const id = String(locationId || customLocation?.id || '').trim().toLowerCase();
  const catalogEvent = travelEvents.find((event) => event.id === id);
  if (catalogEvent) return postEventMomentDetails[id] || '';
  const locationText = customLocation && typeof customLocation === 'object'
    ? [customLocation.titleId, customLocation.titleEn, customLocation.englishSettingAnchor, customLocation.researchFactId]
        .filter((value) => typeof value === 'string')
    : [];
  const text = [userBrief, extraText, ...locationText].filter(Boolean).join('\n');
  for (const [eventId, matcher] of POST_EVENT_BRIEF_MATCHERS) {
    if (matcher.test(text)) return postEventMomentDetails[eventId];
  }
  return '';
}

// New projects witness the actual defining change. Retain postEventRule for saved aftermath plans only.
export const spectacleRule = [
  'DISASTER SPECTACLE TIMING LOCK: WITNESS THE EVENT ITSELF. Show the onset, an unmistakable physical peak, and the consequences in chronological order. Begin shortly before or during the selected defining change, not by default after it; if the brief explicitly selects a later moment, show its actual ongoing defining change instead of replaying an earlier event.',
  'PHYSICALLY PLAUSIBLE CINEMATIC HYPERBOLE: amplify the perceived scale, composition, lighting, atmospheric depth, texture and urgency of the documented or plausible phenomenon. Never invent a historical fact, casualty, exact measurement, mechanism or incompatible hazard. Use dramatic reconstruction, not simulated documentary proof. No gore, graphic injuries or sensationalized victims.',
  'Make the source and physical effect dominate the frame: recognizable near/mid/far scale anchors, massive changing silhouettes, material movement, debris, water, smoke and lighting ONLY when supported by that event. Never substitute generic distant smoke, a tiny background object or repetitive host portraits for the actual defining change.',
  'Maintain causal physics: account for gravity, inertia, buoyancy, pressure, flow direction, distance and delayed sound/light. Use short motivated time advances between shots when processes take longer than the video, not physically impossible acceleration or simultaneous effects. Keep geography, visibility, camera reachability and the host survival plausible; a remote witness must not be inside an unsurvivable impact or pyroclastic flow.',
  'Preserve era, location and selected camera mode; no external camera or aerial view in host POV. Keep the closing physical state and real-world outcome; distinguish dramatized details from established history. Do not manufacture danger for an awe-only event.',
  'Panel 1 only: the fading portal reveals the era and event context. When speech is enabled, open with year/era in plain everyday Bahasa Indonesia and continue with useful connected observations, with realistic fear or awe suited to the event and duration. For silent mode use only appropriate event sound. Never force dialogue or jargon.',
].join(' ');

const spectacleProfiles = {
  world_cretaceous_66m: 'Chicxulub reconstruction, approximately 66 million years ago. Show a bright advancing asteroid trail, the actual contact at the distant horizon with a brilliant impact flash and rising ejecta cloud, then physically delayed ground/air effects, dust and transformed terrain. Use plausible Cretaceous vegetation and regional animals as scale, only the host as human; no close crater or impossible survival. Do not depict all extinction effects instantly.',
  world_titanic_1912: 'RMS Titanic, North Atlantic, 15 April 1912 final sinking, not the earlier collision. From a reachable location or a plausible lifeboat sightline, reveal increasing deck angle, flooding, sliding objects, structural buckling, the hull visibly breaking into two sections, then their separate sinking and the changed sea. Night lighting and gravity remain coherent. Exact breakup geometry is a dramatized reconstruction; no film imagery or sensationalized victims.',
  krakatau_selat_sunda_1883: 'Krakatau, Sunda Strait, 1883. From a distant elevated coast show explosive eruption and towering expanding ash column, incandescent ejecta where plausible, hot ash clouds sweeping downslope and over water, then a large tsunami generated by the volcanic disturbance reaching the coast after elapsed time. Show boats, roofs, shoreline and vegetation as scale, changing from eruption light to dark ash and surging water; prioritize safe plausible witness sightline. No invented exact wave height or arbitrary lava rivers; do not compress eruption and coastal arrival into the same instant.',
  world_pompeii_79ad: 'Vesuvius, AD 79. Reconstruct the growing eruption column, pumice accumulating on Roman rooftops, ash-darkened daylight, structural failure and hot ash current at a physically plausible distance. No rivers of lava, no unrelated tsunami. Keep the actual Roman setting and dramatized escape viewpoint.',
  jakarta_pliocene: 'Pliocene reconstruction for the ancient Jakarta landscape about 3 million years ago. Show the receding water visibly exposing layers of coastline, changing wet sediment and foam, then a broad revealed shore; exact geography conjectural. No invented tsunami, buildings, other humans or non-avian dinosaurs.',
  future_jakarta_seawall_2090: 'Speculative 2090 floating Jakarta: show the incoming wave, district rising, constrained gangway rotation at fixed piling and water settling. Preserve buoyancy, inertia and fixed geometry. Fictional engineering scenario, not a prediction.',
  future_biak_spaceport_2115: 'Speculative Biak launch: show ignition, towering exhaust, liftoff and rising rocket, then delayed sound and reflection/ground motion at a safe distance. Awe, not an invented catastrophic failure. Not a prediction.',
};

function spectacleProfileId(input = {}) {
  const id = String(input.locationId || input.customLocation?.id || '').trim().toLowerCase();
  if (travelEvents.some(event => event.id === id)) return id;
  const text = [input.userBrief, input.extraText, input.customLocation?.titleId, input.customLocation?.titleEn, input.customLocation?.englishSettingAnchor].filter(Boolean).join(' ');
  // Only named canonical events receive their historical details. A generic meteor, volcano or ship is not automatically Chicxulub, Krakatau or Titanic.
  for (const [key, pattern] of [
    ['world_titanic_1912', /\b(?:titanic|titanik)\b/i],
    ['krakatau_selat_sunda_1883', /\b(?:krakatau|krakatoa)\b/i],
    ['world_pompeii_79ad', /\b(?:pompeii|vesuvius|vesuvio)\b/i],
    ['world_cretaceous_66m', /\b(?:chicxulub|66 juta tahun|meteor.{0,40}dinosau\w*|asteroid.{0,40}dinosau\w*)\b/i],
  ]) if (pattern.test(text)) return key;
  return '';
}

export function getSpectacleDetail(input = {}) {
  const key = spectacleProfileId(input);
  if (key) return spectacleProfiles[key] || '';
  const text = [input.userBrief, input.extraText, input.customLocation?.titleId, input.customLocation?.titleEn, input.customLocation?.englishSettingAnchor].filter(Boolean).join(' ');
  if (/\b(?:meletus|letusan|erupsi|erupt\w*|vulkanik|volcanic|lava|gunung api|awan panas)\b/i.test(text))
    return 'Show the actual eruption: expanding plume, glowing ejecta or lava if the eruption type supports it, hot ground-hugging ash currents if plausible and visible local consequences. A large tsunami is appropriate ONLY when the eruption/collapse displaces sufficient seawater; ocean location alone is insufficient. Show propagation and later coastal arrival, not simultaneous effects.';
  if (/\b(?:meteor(?:it)?|asteroid|komet|comet)\b/i.test(text))
    return 'Show the luminous trajectory and actual ground or water contact for a documented or physically plausible impact; flash and ejecta followed by delayed pressure effects at reachable distance. No guaranteed global disaster or instantaneous extinction. Scale consequences to the selected impact.';
  if (/\b(?:kapal|ship|shipwreck|sinking|karam)\b/i.test(text))
    return 'Show progressive flooding, listing, gravity-driven loose objects, structural deformation and submersion; visible hull separation into two sections only if documented or physically plausible for the selected ship and failure. No arbitrary explosion.';
  if (/\b(?:tsunami|ombak raksasa|gelombang pasang)\b/i.test(text))
    return 'Show a physically connected disturbance, propagation and coastal arrival with elapsed time. At shore show rising/surging turbulent water, moving boats and inundation at appropriate scale, not an instant vertical wall everywhere or mandatory sea retreat.';
  return 'For the selected extreme event, reveal the initiating force, its actual large-scale peak, and distinct causally linked environmental consequences. Select mechanics and visual scale supported by the place and event, not a generic disaster collage.';
}

const spectaclePanelProfiles = {
  krakatau_selat_sunda_1883: [
    'Period coastline and volcanic source fill deep background; early plume is visible.',
    'The explosive ash column grows against a wide island silhouette.',
    'Ash and incandescent ejecta where plausible change the sky above the coast.',
    'A hot ash cloud moves down the island flanks toward the sea, viewed from far away.',
    'Ash and wind disturb boats or coastal roofs; maintain a distant sheltered sightline.',
    'Show expanding eruption column, ash cloud and violent disturbance of seawater at its source.',
    'From a coherent elevated coast, reveal the large tsunami surge reaching shore after physically necessary elapsed time, with boats and buildings as scale. The wave itself is visible and advancing.',
    'Surging turbulent water inundates the coastal foreground; ash and storm-dark light persist.',
    'Wider changed coastline, debris and retreating or continuing water; no reset to calm before the event.',
  ],
  world_cretaceous_66m: [
    'Cretaceous terrain and region-appropriate animals beneath an unusual sky.',
    'Bright moving asteroid trail crosses the wide sky; landscape gives scale.',
    'Changing light and shadows register on vegetation and plausible animals.',
    'The approaching trajectory and illuminated horizon dominate a distinct reachable view.',
    'A distant vantage and shelter establish scale and physically plausible survival.',
    'Track the luminous object descending toward the distant impact region.',
    'Show first actual impact contact on the distant horizon: a brilliant flash and ejecta beginning to rise, with no impossible close crater; video advances the expanding cloud, not a second strike.',
    'Show delayed local physical effects only after appropriate travel time; dust, light or pressure changes and reactions.',
    'The broader transformed landscape and rising dust horizon remain; not instantaneous global extinction.',
  ],
  world_titanic_1912: [
    'Night on the final-sinking Titanic with period deck geometry and initial list; no replay of iceberg strike.',
    'A wide reachable sightline establishes the huge sloping ship relative to the ocean.',
    'Water climbs past deck fittings and loose objects slide with gravity.',
    'Show a new area of flooding, tilting structures and faltering period lights.',
    'From a plausible safe transition to a lifeboat or other reachable sightline, reveal stress in the ship structure.',
    'Show the hull bending and the developing structural break; maintain coherent viewpoint and direction.',
    'Show actual visible hull rupture and separation of bow and stern into two sections; motion completes the break only once. Exact geometry is a dramatization, not established fact.',
    'The separated sections continue sinking with gravity and buoyancy; no repaired ship or repeated rupture.',
    'Hold the changed dark sea from a plausible viewpoint, non-graphic and respectful of the victims.',
  ],
};

export function spectaclePanelDetail(input = {}, panel = 1, count = 9) {
  const profile = spectaclePanelProfiles[spectacleProfileId(input)];
  if (!profile) return '';
  const climax = count <= 2 ? count : Math.max(2, Math.round(count * 7 / 9));
  const idx = count === 1 ? 6 : count === 2 ? (panel === 1 ? 5 : 8) :
    panel <= climax ? Math.round((panel - 1) * 6 / Math.max(1, climax - 1)) : panel === count ? 8 : 7;
  return profile[idx] || '';
}

export const momentDetails = {
  jakarta_pliocene:
    'Pliocene reconstruction for the area now called Jakarta, about 3 million years ago. No colonial Batavia, humans except the host, buildings, vehicles, or non-avian dinosaurs. Local scenery and the exact shoreline are conjectural. A receding wave exposing layered sediment is an illustration, not a documented occurrence.',
  world_pompeii_79ad:
    'Vesuvius, AD 79. At street level show white pumice accumulating on Roman roof tiles. One tile breaks under the load and showers the street. No rivers of lava.',
  krakatau_selat_sunda_1883:
    'Anyer, Sunda Strait, 1883. From high ground a column of ash eclipses the daylight over fishing boats. Keep distance and delay sound. Do not collapse hours of eruption and tsunami into a single instant.',
  future_biak_spaceport_2115:
    'Speculative Biak launch. The rocket clears the tower above the Pacific, its reflection ripples before the delayed roar reaches the host.',
  future_jakarta_seawall_2090:
    'Hypothetical floating Jakarta. When the wave lifts the district, a hinged gangway rotates against a fixed piling and the host grips it.',
  future_mars_dawn:
    'Hypothetical Mars settlement. Inside a pressurized dome the host sees a blue halo around the setting sun in dusty skies. Keep wind outside inaudible.',
};
