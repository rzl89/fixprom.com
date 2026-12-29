export const animalHumanlikeTheme = Object.freeze({
  id: 'animal-humanlike',
  name: 'Hewan Berperilaku seperti Manusia',
  nameEn: 'Animals Acting Like Humans',
  description: 'Hewan tetap berbentuk asli, tetapi bertingkah seperti manusia: berjoget, berbelanja, bekerja, atau menjalani kisah lucu, sedih, haru, dan inspiratif.',
  descriptionEn: 'Animals retain their species anatomy while playfully dancing, shopping, working or experiencing funny, sad, touching and inspiring human-like stories.',
});

// Only explicit theme selections activate this fictional mode. Never infer it from free-form narrative.
export function isAnimalHumanlike(categoryId, subcategoryId) {
  return categoryId === 'animal-pet' && subcategoryId === animalHumanlikeTheme.id;
}

export function animalHumanlikeSelection(categoryId, subcategoryId, templateId, topic) {
  if (categoryId !== 'animal-pet') return '';
  if (subcategoryId) return isAnimalHumanlike(categoryId, subcategoryId) ? animalHumanlikeTheme.id : '';
  if (templateId) return templateId === 'animal-pet::sub::' + animalHumanlikeTheme.id ? animalHumanlikeTheme.id : '';
  return [animalHumanlikeTheme.name, animalHumanlikeTheme.nameEn].includes(topic) ? animalHumanlikeTheme.id : '';
}

export const animalHumanlikeLock = 'FICTIONAL HUMAN-LIKE ANIMAL: Keep the actual animal species, breed, fur markings, eyes, muzzle, ears, tail, paws and limb proportions identical. Safe imagined human-like gestures, upright dancing, emotional acting and everyday role-play are intentionally allowed; no human face, hands, teeth, skeleton or extra paws. No forced poses, distress, unsafe tools, feeding or dangerous stunts. Depict a fictional AI-created performance, not proof of genuine animal behavior.';

export const animalHumanlikeDirection = Object.freeze({
  subject: animalHumanlikeLock,
  beats: ['Human-like action visible immediately', 'Distinct gesture or everyday task', 'A meaningful change in action or emotion', 'An earned comic, emotional or inspiring payoff', 'A convincing reaction or resolution'],
  camera: 'Frame the whole animal and its feet or paws when the action needs them, then vary medium and reaction shots. Prefer candid phone-video realism if no other style is chosen. Preserve floor contact, balance, species-specific limbs and continuous movement. Never turn the animal into a person.',
  voice: 'Let actions and emotions carry the story. If speech is enabled, use brief natural off-camera commentary or fictional inner voice in the selected language; no human-mouth lip sync or redundant descriptions. If silent, use visual performance and safe environmental sound only.',
  music: 'Optional original or generic accompaniment appropriate to the selected mood; do not require music or imitate a specific song.',
  sound: 'Natural ambient and paw-contact sound, with light comedic timing where appropriate.',
  trend: 'A recognizable human habit becomes surprising when performed by a realistic-looking fictional animal.',
  choices: ['Komedi keseharian', 'Drama sedih atau mengharukan', 'Profesi dan peran manusia', 'Persahabatan dan kisah inspiratif', 'Tarian dan gestur lucu'],
});

export const animalHumanlikePrompt = Object.freeze({
  creativeFramework: 'Create an explicitly fictional AI animal performance: one coherent human-like role, habit or emotional story. Vary species, setting and mood: a dog exhausted by imaginary office work, a rabbit running a flower stall and welcoming a friend, animals sharing a meal or helping each other, an animal dancing or acting out a relatable everyday situation. Open on a recognizable action or emotional situation; develop visible cause and effect, gestures and changing emotion. Resolve with a comic punchline, touching or sad consequence, inspiring moment or satisfying loop as the brief calls for. Do not force comedy, dancing or happy endings into a sad story, or reuse the same choreography. For comedy, draw on broad human sketch formats: everyday frustrations, contrasting expectations and reality, awkward conversations, situational irony, deadpan reactions and an earned reversal. For Indonesian audiences, also draw on familiar household, neighborhood and warung sketches: a nervously apologetic spouse caught making a silly purchase, bargaining at a market, family chores, awkward neighbors, sibling rivalry, a regular customer with an unusual request, or the remote-control dispute. Use natural everyday Indonesian when speech is selected; keep teasing affectionate, avoid humiliation, abuse or gender stereotypes, and never present a specific creator’s work as the generated performance. Adapt the format into original species-appropriate gestures, roles, setting, story, lines and visual timing. Never copy an existing creator’s footage, exact sequence, dialogue, distinctive dance, likeness, audio or branded character. Do not claim a format is currently trending without verified evidence. Follow the selected user premise rather than copying examples. Fit the progression to the chosen duration and panel count.',
  hookStyle: 'Within the first moment, make the surprising human-like action readable with the actual animal body clearly visible. Do not require a selfie, interview, owner or monologue.',
  visualGuidance: animalHumanlikeDirection.camera,
  globalGuidance: animalHumanlikeLock,
  customDirective: animalHumanlikeDirection.voice + ' Keep pose transitions coherent: identify supporting feet, paw pose, body direction, tail balance, object position and visible reaction. Preserve the intended action in every scene, Image JSON, Video JSON, individual prompts and plain-text video prompt. Keep optional accessories and environment continuous.',
});
