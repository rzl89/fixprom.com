import { mergeVisualExclusions } from './visual-continuity.mjs';

const formats = {
  vlog: 'Film a handheld smartphone vlog. Show the creator with the product and use close-ups, hands-on demonstration, first-person details and a spontaneous reaction where they fit the available shots.',
  mirror: 'Film one creator facing a single wall mirror. Show only their reflection. Keep one phone beside the face in the same hand and show the product clearly with the free hand. Match perspective, gaze and movement in real time. Preserve the natural optical reversal. Use a direct close-up for readable labels.',
  pov: 'Film from the user’s eye level. Keep the creator behind the lens and show their hands using the product.',
  demo: 'Alternate direct-to-camera explanation with clear, close views of the actual demonstration.',
  review: 'Show the actual package, opening, contents and first use in physical order without resetting the packaging.',
  auto: 'Choose natural smartphone framing suited to the product and its use.',
};

export function affiliateDirection(category, format) {
  if (category !== 'affiliate-marketing' || !Object.hasOwn(formats, format)) return '';
  return formats[format] + ' Use soft daylight, true colors, natural skin texture and subtle handheld movement. Keep fingers, grip, product shape and markings consistent. Avoid studio gloss, duplicate objects and distorted reflections.';
}

export function affiliateExclusions(category, format, negative) {
  if (!affiliateDirection(category, format)) return negative;
  const mirror = format === 'mirror';
  const base = mirror ? negative.replace(/background floor mirror clone/gi, 'duplicate reflection').split(',').filter(item =>
    !/^(background floor mirror|arched (boutique )?mirror reflection)$/i.test(item.trim())).join(',') : negative;
  return mergeVisualExclusions(base,
    'extra fingers, fused hands, impossible grip, floating product, changing packaging, warped branding, duplicate phone, plastic skin, artificial studio gloss',
    mirror ? 'multiple reflections, duplicated creator, delayed reflection, mismatched reflection pose, switching phone hands, phone covering face' : '');
}

export function applyAffiliateFormat(prompt, category, format) {
  const direction = affiliateDirection(category, format);
  if (!direction) return;
  prompt.affiliate_format = format;
  prompt.camera_direction = direction;
  prompt.negative_prompt = affiliateExclusions(category, format, prompt.negative_prompt || '');
}

// Older category instructions can also come from stored presets.
export function mirrorInstructions(text) {
  return text.replace(/ *\(DILARANG KERAS meletakkan cermin besar[^)]*\)/gi, '')
    .replace(/tanpa cermin latar dan /gi, '')
    .replace(/background floor mirror, arched boutique mirror reflection, /gi, '')
    .replace(/CLEAN MIRROR-FREE studio\/sunlit corner \(STRICTLY NO background floor mirrors or mirror-selfie clones!\)/gi, 'sunlit room with one wall mirror');
}
