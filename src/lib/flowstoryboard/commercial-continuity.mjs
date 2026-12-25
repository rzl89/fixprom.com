export function isCommercialCategory(categoryId) {
  return categoryId === 'affiliate-marketing' || categoryId === 'product-story';
}

export const PRODUCT_CONTINUITY = [
  'Lock each reference product and component to its original count, shape, color, printed logo, markings and display.',
  'Track each part in exactly one location at a time. Show the transfer, contact and release before changing its location. Keep occupied slots and empty slots consistent, including in the final product shot.',
  'For paired items track left and right separately. For a two-slot case, both slots must be empty when both items are outside.',
  'Match hand, gaze, pose, wardrobe, light and camera direction across cuts. No duplicated parts, teleporting, logo swaps or reset to the opening pose.',
].join(' ');

export const COMMERCIAL_STORY = [
  'Open on an observable need or striking product action. For affiliate content show the product in use immediately.',
  'Select one verified benefit as the lead, then develop the strongest supporting selling points from the product description; show their design, functionality and buyer relevance using credible visual evidence. When only appearance is known, show the visible detail without guessing performance, ratings or claims. Never present generated footage as actual proof.',
  'Use the available panels in order for setup, pickup or activation, use, proof and a stable closing view. Combine adjacent beats on short boards. Each action must begin in the actual state left by its predecessor.',
  'Write the physical change and resulting component locations into each English action. Preserve the same inventory in every image and video prompt.',
  PRODUCT_CONTINUITY,
  'Leave the product, face and display clear. No baked overlays or panel numbers. Reserve negative space for optional text in editing.',
  'Use short complete spoken sentences when speech is enabled. Budget for every spoken letter, digit and unit. Omit a secondary claim before truncating a rating or the closing call to action.',
].join(' ');

export const FRAME_RULE = [
  'Use the storyboard as a shot list in row-major order. Supply a clean single full-screen frame for the first shot, never the contact sheet.',
  'For later clips extend the previous clip or use its last clean frame as the start frame. Continue the next action without replaying earlier shots.',
  'One edge-to-edge shot at a time from frame zero. Never animate the sheet, borders, corner numbers or multiple panels.',
].join(' ');

function cleanText() {
  return { rule: 'No added typography. Preserve original product markings. Add optional captions only in post, clear of faces, logos and displays.', placements: [] };
}

export function commercialImage(image) {
  return {
    ...image,
    grid_layout: {
      ...image.grid_layout,
      reading_order: image.grid_layout?.total_panels === 9 ? 'left to right, top to bottom' : image.grid_layout?.reading_order,
      panel_numbers: 'NONE — zero panel numbers or corner badges',
    },
    product_continuity: PRODUCT_CONTINUITY,
    on_screen_text: cleanText(),
  };
}

export function groupShots(panelCount, segmentCount) {
  const groups = Array.from({ length: segmentCount }, () => []);
  for (let i = 0; i < panelCount; i++) {
    groups[Math.floor(i * segmentCount / panelCount)].push(i);
  }
  return groups;
}

export function commercialVideo(video) {
  const negative = Array.isArray(video.negative_prompt) ? video.negative_prompt.join(', ') : String(video.negative_prompt || '');
  const multiClip = video.duration_seconds >= 25 && video.timeline?.length > 1;
  const exclusions = 'visible storyboard grid, opening frame displaying the full storyboard grid, duplicated product parts, altered branding, burned-in overlays';
  return {
    ...video,
    ...(video.timeline?.length > 1 ? {
      task: multiClip
        ? `image-to-video, sequential ${video.timeline.length}-clip commercial video assembly (${video.duration_seconds}-second total runtime). One full-screen shot per timeline entry. For segmented exports follow the supplied clip grouping.`
        : `image-to-video, ${video.duration_seconds}-second commercial, sequential full-screen shots following the timeline`,
      source_image: 'One clean full-screen start frame per clip. Crop the opening panel or use a standalone still. Continue from the previous final frame for subsequent clips.',
      storyboard_reference_rule: FRAME_RULE,
      timeline: video.timeline.map((shot, i) => ({
        ...shot,
        start_from: i === 0 ? 'Opening still' : `End state of shot ${i}. Preserve contact, position and movement.`,
        transition_to_next: i < video.timeline.length - 1 && (!shot.transition_to_next || /^(hard cut|natural motion cut)$/i.test(shot.transition_to_next))
          ? 'Match on action, preserving product state'
          : shot.transition_to_next,
      })),
      single_frame_i2v_rule: 'Never put a storyboard sheet in an image slot. Use only a clean single shot without borders or numbers.',
    } : {}),
    product_continuity: PRODUCT_CONTINUITY,
    on_screen_text: cleanText(),
    negative_prompt: negative.includes(exclusions) ? negative : [negative, exclusions].filter(Boolean).join(', '),
  };
}

// Keep identifiers and ratings intact when fitting spoken text into a short slot.
export function spokenProductWords(line) {
  return line
    .replace(/\bipx\s*(?=\d)/gi, 'IPX')
    .replace(/\b([A-Z]{2,4})-?(\d{1,4})\b/g, (_, letters, digits) =>
      [...letters, ...digits].join(' '))
    .replace(/\bIPX\b(?!\s*\d)/gi, '')
    .replace(/\s+([,.!?])/g, '$1').trim();
}

export function speechCost(phrase) {
  return phrase.split(/\s+/).filter(Boolean).reduce((sum, word) =>
    sum + (/^\d+[.,]\d+/.test(word) ? 3 : /^\d{2,}/.test(word) ? word.match(/^\d+/)[0].length : 1), 0);
}

export function fitProductSpeech(line, limit) {
  const spoken = spokenProductWords(line);
  if (speechCost(spoken) <= limit) return spoken;
  const clauses = spoken.split(/(?<=[.!?,;])\s+|\s+(?=(?:cek keranjang|beli sekarang|check out)\b)/i);
  const cta = clauses.findLast((part) => /\b(?:keranjang|checkout|cekout|beli sekarang|check out)\b/i.test(part));
  if (cta && speechCost(cta) <= limit) return cta;
  return clauses.find((part) => speechCost(part) <= limit && speechCost(part) >= 2) || '';
}
