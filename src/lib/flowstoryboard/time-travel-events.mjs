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

// Catalog moments that are sudden, visual and physically intense. They start one minute after
// the peak instead of replaying the onset. Quiet visits such as the Mars sunrise keep the normal arc.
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
