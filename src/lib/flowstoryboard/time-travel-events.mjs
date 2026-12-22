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
    'folklore_malin_kundang_padang',
    'stone',
    'Pantai Air Manis',
    'Sumatra Barat',
    'Malin Kundang menjadi batu',
    'Legenda',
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
  'LOCK the selected place, event and era in every output. Identify legend, hypothetical future or reconstruction in the summary. Show one or two grounded facts in action, never invent evidence, dates or eyewitness quotes. Personal reactions are dramatized. Use one continuous vantage and a surprising, physically plausible detail. Panel 6 is onset, 7 shows the unmistakable peak from host eyes, 8 the physical response, 9 the changed landmark. Match the same panel number and time for image, motion, speech and sound. For a solo host, speak on the duration-scaled witness panels (15s: 1, 2, 5, 7; 30s: 1, 2, 4, 7, 9; 45–60s: 1, 2, 4, 5, 7, 9) using natural Bahasa Indonesia lines sized flexibly to each panel slot (~1.8 words/sec), matching what happens visibly in that moment. Never repeat or paraphrase the same sentence across panels and vary the voiceTag tone on consecutive spoken panels. Never force a dialogue partner.';

export const customResearchRule =
  'For custom locations use available web search to verify the place and era. Give source links outside the image. If the event is undocumented, offer plausible illustrated possibilities, labeled as such, without moving the user to a different era. When unavailable, disclose that sources could not be verified.';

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
