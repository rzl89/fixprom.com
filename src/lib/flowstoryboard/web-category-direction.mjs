// Web Studio only. Each entry owns its creative decisions. Do not infer a category
// from a topic, a panel count, a previous project or the presence of a photograph.
import { animalHumanlikeDirection, isAnimalHumanlike } from './animal-humanlike.mjs';
const entries = {
  'time-travel': {
    subject: 'Witness on site, with a fixed landmark and a physically plausible sightline to the event',
    beats: [
      'First warning',
      'Sightline',
      'Recognition',
      'Escalation',
      'Brace',
      'Onset',
      'Iconic instant',
      'Physical impact',
      'Changed landmark',
    ],
    camera:
      'Match head movement and line of sight to the chosen witness view. Hold the decisive instant steady in available light.',
    voice: 'Short immediate Indonesian reactions followed by space for the event.',
    music: 'Restrained tension falling silent at the peak',
    sound: 'Near breath, movement of clothing and a directional event sound',
    trend:
      'Borrow only the timing of a reveal and map it onto the documented or explicitly speculative event.',
  },
  stickman: {
    subject: 'Minimalist 2D stick figure(s) with unique visual IDs, consistent stroke weight, and subcategory-appropriate props',
    beats: ['Opening motion or dilemma', 'Obstacle or rule trigger', 'First attempt', 'Escalation or adaptation', 'Payoff faithful to subcategory'],
    camera:
      'Flat 2D graphic staging, clean silhouettes, solid fills, consistent screen direction (180-degree rule), hold the anticipation pose before the action.',
    voice: 'Default to silent pantomime (Foley/SFX optional). If speech is requested by user, keep lines short, natural, and responsive.',
    music: 'Minimal underscore matched to the selected Stickman subcategory tone',
    sound: 'Clean stylized Foley cues timed to visible contact and motion',
    trend: 'Translate pacing into clear pose transitions matching the selected subcategory without borrowing unrelated cast or genres.',
    choices: ['Komedi situasi', 'Pelajaran hidup', 'Aksi kartun', 'Keseharian', 'Vs kursor kreator', 'Petualangan game'],
  },
  'relatable-animated': {
    subject: 'A recurring illustrated character in a familiar Indonesian everyday setting',
    beats: [
      'Recognizable habit',
      'Social misread',
      'Escalating embarrassment',
      'Knowing glance',
      'Relatable callback',
    ],
    camera: 'Readable two-dimensional reaction cuts with consistent room colors and soft domestic light.',
    voice: 'Conversational Indonesian, let the mismatch between intent and action carry the joke.',
    music: 'Warm neighborhood comedy motif',
    sound: 'Everyday room noise with a delayed comic accent',
    trend: 'Adapt only an everyday social observation to a local situation.',
    choices: ['Kebiasaan sehari-hari', 'Salah paham kecil', 'Momen canggung'],
  },
  microdrama: {
    subject:
      'Recurring cast with stable wardrobe, speaker positions, relationship and knowledge of the last reveal',
    beats: ['Confrontation', 'Countermove', 'Pressure', 'Evidence', 'Reversal', 'Consequence'],
    camera:
      'Keep the conversation axis, frame the listener after a disclosure, match practical lighting across reverse angles.',
    voice:
      'Each spoken turn addresses the previous one. Respect forms of address and leave a silent reaction after a final question.',
    music: 'Intimate dramatic underscore below the actors',
    sound: 'Room tone, prop contact, pauses and character breaths',
    trend:
      'Use only the dramatic question. Resolve it through the current relationships and episode history.',
  },
  'what-if': {
    subject:
      'One explicitly hypothetical change to a familiar baseline with a measurable point of comparison',
    beats: [
      'Impossible premise',
      'First deviation',
      'Causal chain',
      'Scale of consequences',
      'Conditional outcome',
    ],
    camera:
      'Compare identical viewpoints before and after the changed assumption, widen as consequences spread.',
    voice: 'Use conditional language and distinguish assumptions from established mechanisms.',
    music: 'Rising speculative synth pulse',
    sound: 'Spatial shifts and simulated changes appropriate to the imagined conditions',
    trend: 'Use a counterfactual question, then test one changed variable.',
    choices: ['Satu hukum berubah', 'Efek berantai', 'Dua kemungkinan'],
  },
  'ai-transformation': {
    subject: 'One evolving silhouette registered against unchanged framing marks',
    beats: ['Original state', 'First surface change', 'Intermediate geometry', 'Completed transformation'],
    camera:
      'Lock lens, camera, horizon and key light. Change only the designated attributes in plausible intermediate states.',
    voice: 'Let the change read visually. If requested, name only the change in state.',
    music: 'Gradually shifting harmonic texture',
    sound: 'Material transitions timed to visible changes',
    trend: 'Use the transition cadence on the selected subject, keeping its outline registered.',
    choices: ['Perubahan bahan', 'Evolusi bentuk', 'Perubahan lintas era'],
  },
  'miniature-giant': {
    subject: 'Tiny workers or a colossal subject beside a fixed real-size comparator',
    beats: ['Size illusion', 'Scale reference', 'Physical task', 'Scale obstacle', 'Wide scale reveal'],
    camera:
      'Use macro parallax, contact shadows, depth of field and a recurring scale reference. Preserve physical ratios.',
    voice: 'Let the scale reveal carry the surprise. Explain size only when requested.',
    music: 'Light intricate plucked rhythm',
    sound: 'Tiny mechanical ticks against full-size environmental sounds',
    trend: 'Adapt perspective tricks using a measurable reference in the scene.',
    choices: ['Kru kecil bekerja', 'Ilusi ukuran', 'Raksasa di ruang biasa'],
  },
  'fantasy-mythology': {
    subject: 'A mythic figure or artifact whose power follows one established cultural rule',
    beats: ['Folklore sign', 'Guardian', 'Forbidden act', 'Power manifests', 'Price of magic'],
    camera:
      'Layer silhouettes and culturally grounded materials. Light magical effects from their established source.',
    voice: 'Tell the legend as folklore and preserve its names, symbolism and internal logic.',
    music: 'Mythic motif rooted in the setting',
    sound: 'Wind, resonant materials and the established magical signature',
    trend: 'Reinterpret a motif through the selected legend without importing an unrelated mythology.',
    choices: ['Penjaga legenda', 'Pantangan dilanggar', 'Harga sebuah kekuatan'],
  },
  'satisfying-restoration': {
    subject: 'The same damaged object with persistent marks, components and tool contact',
    beats: ['Damage detail', 'Inspection', 'First pass', 'Residue removed', 'Reassembly', 'Working result'],
    camera:
      'Raking light across surface texture, fixed reference scratches and matched macro views before and after each pass.',
    voice: 'Prioritize unspoken tactile detail. Optional explanation names the current repair only.',
    music: 'No score by default, leave space for tactile ASMR',
    sound: 'Brush friction, lifted residue, cloth and final mechanical click',
    trend: 'Use only the satisfying rhythm of a pass over the damaged material.',
    choices: ['Pembersihan bertahap', 'Perbaikan mekanis', 'Perbandingan tekstur'],
  },
  'scenic-aesthetic': {
    subject: 'One continuous environment with a fixed horizon, weather and light source',
    beats: ['Ambient opening', 'Subtle natural motion', 'Light shifts', 'Return to opening state'],
    camera:
      'Hold a quiet composition. Wind, mist and reflected light drift back to the opening phase with no invented actors.',
    voice: 'Keep the ambience unspoken unless narration was explicitly requested.',
    music: 'Quiet continuous ambient bed without a climax',
    sound: 'Loopable weather and distant location sound with matching endpoints',
    trend: 'Borrow a color or seasonal mood and keep the location still.',
  },
  'kids-animation': {
    subject: 'A friendly age-appropriate illustrated guide and one easily recognized learning object',
    beats: [
      'Playful invitation',
      'Simple question',
      'Pause for guessing',
      'Safe demonstration',
      'Encouraging answer',
    ],
    camera:
      'Child-height framing, rounded shapes, bright soft light and clear separation between learning objects.',
    voice: 'Use short kind questions, allow answer time and reinforce one concept.',
    music: 'Gentle repeating nursery melody',
    sound: 'Soft answer chimes and playful object cues at comfortable volume',
    trend: 'Use a safe guessing pattern suitable for children and the current learning objective.',
  },
  'educational-facts': {
    subject: 'One verifiable phenomenon with an observable comparison or explanatory model',
    beats: ['Observable puzzle', 'Evidence', 'Mechanism', 'Comparison', 'Verified answer'],
    camera:
      'Move from the visible result to a readable cutaway with accurate scale, neutral light and clear cause and effect.',
    voice: 'Give a checkable explanation. Mark uncertainty and distinguish an illustration from evidence.',
    music: 'Measured inquisitive marimba pattern',
    sound: 'Distinct demonstration sounds and a soft comparison cue',
    trend: 'Extract a testable question and answer it with established evidence.',
    choices: ['Mitos dan bukti', 'Mekanisme tersembunyi', 'Perbandingan skala'],
  },
  'mystery-horror': {
    subject: 'An authentic Indonesian night setting featuring realistic Indonesian ghosts (pocong, kuntilanak, genderuwo, wewe gombel, suster ngesot) or strange realistic monsters with tense, frightened, puzzled characters',
    beats: [
      'Logical opening anomaly in an Indonesian setting & puzzled reaction',
      'Connected clue escalating tension naturally',
      'Astonishing visual transformation with light dramatization',
      'Startling climax reveal of realistic Indonesian ghost/monster (no gore)',
      'Unresolved open question triggering viewer reactions',
    ],
    camera:
      'Low-key practical lighting in authentic Indonesian settings, flickering light/shadows, light fog, slow push-in, subtle Dutch angle, slight handheld tremor, and clear close/medium framing on tense, scared, bewildered faces.',
    voice:
      'Logical, natural everyday Indonesian lines interconnected across panels (zero foreign jargon/tropes) with escalating voiceTag intonation: curious/puzzled → tense/whispering → fearful/astonished → provocative closing question.',
    music: 'Low building dissonance/bass drone cutting to brief tense silence right before the climax reveal',
    sound: 'Localized Indonesian night ambience, creaking wooden door, held breath, low bass hit, and brief dead silence before a startling reveal cue',
    trend: 'Lead with an authentic Indonesian eerie visual shift or realistic ghost/monster reveal and end with a question that sparks comments.',
  },
  'animal-pet': {
    subject: 'An animal with stable markings, species-specific posture and voluntary behavior',
    beats: ['Sensory cue', 'Attention shift', 'Instinctive response', 'Interaction', 'Natural reaction'],
    camera:
      'Animal-height lens, soft natural catchlight, track ears, paws and gaze without staging human mouth movement.',
    voice: 'Optional playful inner voice follows behavior without making the animal speak on camera.',
    music: 'Gentle curious woodwind accents',
    sound: 'Paw contact, sniffing and natural species-specific sounds',
    trend: 'Adapt the timing to an animal’s genuine reaction without forcing distress.',
    choices: ['Rasa ingin tahu', 'Rutinitas peliharaan', 'Respons pada pemilik'],
  },
  'food-imagination': {
    subject: 'An imagined edible creation with a coherent interior, surface and serving temperature',
    beats: ['Impossible dish', 'Texture clue', 'Open the surface', 'Sensory surprise', 'Appetizing finish'],
    camera:
      'Use close food photography, controlled steam and grazing highlights that reveal the interior texture.',
    voice: 'Describe visible taste cues and make the imaginative premise clear.',
    music: 'Playful light culinary rhythm',
    sound: 'Crust fracture, soft pour and texture-specific bite',
    trend: 'Translate an unexpected flavor pairing into a visual discovery.',
    choices: ['Isi tak terduga', 'Perpaduan rasa', 'Tekstur imajinatif'],
  },
  'product-story': {
    subject: 'The verified hero product with faithful brand geometry and a controlled presentation surface',
    beats: ['Consumer need', 'Hero reveal', 'Precision demonstration', 'Visible proof', 'Brand invitation'],
    camera: 'Controlled dolly, precise macro detail, sculpted reflections and a deliberate brand end frame.',
    voice: 'Polished brand language built from the strongest description-backed product distinctions, functional value and an understated invitation.',
    music: 'Restrained branded instrumental resolving at the hero shot',
    sound: 'Precisely synchronized product actions and a clean sonic finish',
    trend: 'Interpret an attention cue as a premium product reveal in the brand setting.',
  },
  'affiliate-marketing': {
    subject: 'The actual listing item in a credible hands-on situation with verified features',
    beats: [
      'Everyday need with item visible',
      'Show item',
      'Try it',
      'Visible benefit',
      'Natural buying invitation',
    ],
    camera:
      'Handheld smartphone framing in available light, direct interaction and an unobstructed close view of use.',
    voice:
      'Casual creator copy that develops the strongest user-supplied selling points into buyer benefits, not a how-to. Never invent personal results, price or specifications.',
    music: 'Light social review beat kept below the demonstration',
    sound: 'Phone room tone and real handling sounds',
    trend: 'Use a buyer question as the opening for a demonstration grounded in the listing.',
  },
  'howto-cooking': {
    subject: 'Measured ingredients and the same batch at successive preparation stages',
    beats: ['Finished serving', 'Quantities', 'Preparation', 'Heat change', 'Texture check', 'Plate'],
    camera: 'Overhead prep and close side light on doneness, preserving the quantity and cooking vessel.',
    voice: 'Name quantities and safe doneness cues in order, without skipping preparation.',
    music: 'Easy kitchen tempo',
    sound: 'Knife on board, simmer and serving sounds',
    trend: 'Turn recipe interest into a reproducible cooking sequence.',
    choices: ['Teknik memasak', 'Urutan bahan', 'Cek kematangan'],
  },
  'howto-diy': {
    subject: 'A single measured workpiece, its offcuts and joining tools',
    beats: ['Useful object', 'Materials', 'Measure', 'Shape', 'Join', 'Function test'],
    camera:
      'Overhead work surface with close views of alignment and joints. Keep dimensions and hand positions consistent.',
    voice: 'Use practical verbs and measurements. Include tool safety at the relevant step.',
    music: 'Measured workshop percussion',
    sound: 'Marking, fitting and testing the finished joint',
    trend: 'Turn reuse ideas into a build with a demonstrable purpose.',
    choices: ['Daur ulang bahan', 'Sambungan rapi', 'Uji fungsi'],
  },
  'howto-survival': {
    subject:
      'A real outdoor setting with stable terrain, weather, available equipment and an identified hazard',
    beats: [
      'Recognize hazard',
      'Assess surroundings',
      'Choose safe option',
      'Use equipment',
      'Verify safety',
      'Exit plan',
    ],
    camera: 'Orient the viewer with terrain landmarks, then follow the safe action in natural outdoor light.',
    voice: 'State risks and conservative limits before action. Recommend professional help when appropriate.',
    music: 'Restrained outdoor pulse that leaves warnings clear',
    sound: 'Local wind, terrain contact and equipment signals',
    trend: 'Frame a real preparedness decision and discard unsafe stunts.',
    choices: ['Kenali bahaya', 'Pilih perlengkapan', 'Rencana evakuasi'],
  },
  'howto-gardening': {
    subject: 'The same plant, pot, soil and leaf landmarks across biologically plausible intervals',
    beats: ['Plant symptom', 'Check soil', 'Assess light', 'Adjust care', 'Elapsed time', 'Check new growth'],
    camera:
      'Match leaf and soil close-ups to the same plant in natural light. Show time passing before growth.',
    voice: 'Explain care based on plant condition, species and realistic elapsed time.',
    music: 'Soft unhurried acoustic pattern',
    sound: 'Leaf movement, soil and measured watering',
    trend: 'Turn plant-care curiosity into a comparison over an honest growing interval.',
    choices: ['Diagnosis daun', 'Kondisi akar', 'Progres pertumbuhan'],
  },
  'howto-science': {
    subject: 'A safe demonstration with a control, one variable and a visible measurable outcome',
    beats: ['Prediction', 'Safe setup', 'Observe change', 'Compare and explain'],
    camera:
      'Lock the experiment framing and illumination so only the tested variable changes between observations.',
    voice:
      'Separate prediction, observation and explanation. Avoid hazardous experiments or fabricated results.',
    music: 'Light analytical pulse with room for observation',
    sound: 'Instrument contact and the actual experiment sound',
    trend: 'Translate curiosity into a safe comparison with a control.',
    choices: ['Uji prediksi', 'Bandingkan kontrol', 'Amati perubahan'],
  },
};

export function webDirection(id, subcategoryId) {
  if (isAnimalHumanlike(id, subcategoryId)) return animalHumanlikeDirection;
  return Object.hasOwn(entries, id) ? entries[id] : null;
}

export function webTaxonomy(id) {
  const p = webDirection(id);
  if (!p?.choices) return null;
  const option = (key, labelId, labelEn, promptRuleEn) => ({ id: key, labelId, labelEn, promptRuleEn });
  return {
    tropeFieldLabelId: 'Fokus pembuka',
    tropeFieldLabelEn: 'Opening focus',
    closingFieldLabelId: 'Penutup',
    closingFieldLabelEn: 'Closing',
    signaturePropDefaultId: p.subject,
    signaturePropRuleEn: p.subject,
    panel1GenreHookRuleEn: p.beats[0] + '. ' + p.camera,
    tropes: [
      option('auto', 'Otomatis', 'Auto', p.beats.join(' → ')),
      ...p.choices.map((label, i) => option(id + '-focus-' + i, label, label, label + '. ' + p.camera)),
    ],
    closings: [
      option('auto', 'Otomatis', 'Auto', p.beats.at(-1)),
      option(id + '-result', 'Tunjukkan hasil', p.beats.at(-1), p.beats.at(-1) + '. ' + p.subject),
      option(
        id + '-echo',
        'Kembali ke awal',
        'Callback',
        'Return to ' + p.beats[0] + ' after ' + p.beats.at(-1),
      ),
    ],
  };
}
