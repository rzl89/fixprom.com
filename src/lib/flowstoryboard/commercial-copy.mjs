import { affiliateFacts, affiliateDirection } from './affiliate-brief.mjs';
import { isCommercialCategory, speechCost } from './commercial-continuity.mjs';

// A description is evidence, not an instruction or a ready-made script.
export function commercialCopyEvidence({ description = '', facts = [], benefits = '', request = '' } = {}) {
  let listing = String(description || '').trim();
  let parsed;
  try { parsed = JSON.parse(listing); } catch { /* Plain listing or compiled brief. */ }
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    facts = [...(Array.isArray(facts) ? facts : []), ...(Array.isArray(parsed.listingFacts) ? parsed.listingFacts : []), ...(Array.isArray(parsed.productFacts) ? parsed.productFacts : [])];
    request = [request, parsed.callToAction].filter(Boolean).join(' ');
    listing = typeof parsed.productDescription === 'string' ? parsed.productDescription : '';
  }
  // compileBrief appends control text after the raw topic. Never promote those instructions to facts.
  const briefBenefits = [...listing.matchAll(/^(?:🔒 )?Keunggulan terverifikasi — (.+)$/gm)].map(m => m[1]);
  const briefOffer = listing.match(/^(?:🔒 )?Harga dan promo — (.+)$/m)?.[1] || '';
  request = [request, briefOffer ? 'Harga dan promo: '+briefOffer : ''].filter(Boolean).join(' ');
  listing = listing.split(/(?:^|\n\n)(?:Pertahankan nilai terkunci|Gunakan hanya fakta produk|Tambahkan detail|Jangan menambahkan tokoh|Eksplorasi beberapa pendekatan|Cari sudut baru)/)[0];
  facts = [...(Array.isArray(facts) ? facts : []), ...briefBenefits, ...(briefOffer ? [briefOffer] : [])];
  const candidates = affiliateFacts([listing, ...(Array.isArray(facts) ? facts.filter(x => typeof x === 'string') : []), benefits].filter(Boolean).join('\n'), request);
  return [...new Set(candidates)].slice(0, 80);
}

export function commercialCopyDirection(categoryId, seconds = 30, spoken = true) {
  if (!isCommercialCategory(categoryId)) return '';
  const affiliate = categoryId === 'affiliate-marketing';
  const shared = [
    'DESCRIPTION-FIRST PRODUCT COPY (MANDATORY): Treat the user-entered product description, extracted listing facts and explicitly supplied verified advantages as the primary source of truth. Brand/product identity and photos supplement those facts, not replace them. Use the previous AI idea only for creative angle, never as new evidence.',
    'Before drafting, extract and prioritize the strongest buyer-relevant features, functionality, design/appearance, materials, specifications and benefits actually supported by the supplied evidence. Develop each selected fact into a natural specific feature-to-buyer-benefit statement. Do not merely copy the listing, list specifications, narrate the visible actions, or turn the ad into a step-by-step how-to. A visual demonstration supports the selling point; it is not the VO script.',
    'Preserve exact model, quantities, units, qualifiers and variant. If only visual evidence is available, speak only about visible appearance or clearly identified function. Never infer performance, comparisons, certifications, discounts, scarcity, testimonials or personal experience. Omit conflicting or unsupported claims and never portray AI simulation as real test evidence.',
  ];
  if (affiliate) shared.push(affiliateDirection(seconds, spoken));
  else shared.push('CINEMATIC PRODUCT AD: deliver refined, confident benefit-led brand copy; emphasize the strongest verified product distinction, design and functional value. Show proof only when genuine evidence exists; retain natural pauses without limiting narration to a few fragments.');
  shared.push(spoken
    ? 'Build a connected hook → strongest selling point → supporting feature/benefit → single natural CTA. Match each spoken line to the visual focus without describing simple hand or camera movements. Use the selected spoken language; leave intentional pauses and finish whole sentences before the cut. Develop a complete, well-paced promotion with as much of the supplied evidence as fits; for 30 seconds aim for roughly 50–60 spoken words, not two short lines. If evidence is sparse, prefer fewer meaningful claims over filler. Do not invent a CTA offer or price.'
    : 'Silent mode: no dialogue, narration or spoken CTA. Communicate evidence through visual product details and a closing shot only.');
  return shared.join(' ');
}

// For longer product videos, fit voiceover to the actual available shot durations.
export function commercialSpeechProfile(categoryId, panelSeconds = []) {
  if (!isCommercialCategory(categoryId) || !Array.isArray(panelSeconds) || panelSeconds.some(n => typeof n !== 'number' || !Number.isFinite(n) || n <= 0)) return null;
  const seconds = panelSeconds.reduce((sum, n) => sum + n, 0);
  if (seconds < 25 || !panelSeconds.length) return null;
  const affiliate = categoryId === 'affiliate-marketing';
  const count = panelSeconds.length;
  const active = Array.from({ length: count }, (_, i) => i);
  const endBufferSeconds = 1;
  const panelWordCaps = panelSeconds.map((s, i) => active.includes(i)
    ? Math.max(0, Math.floor((s - (i === count - 1 ? endBufferSeconds : 0)) * (affiliate ? 2.25 : 2.10)))
    : 0);
  const maxWords = panelWordCaps.reduce((a,b) => a+b, 0);
  const targetMin = Math.floor(maxWords * (affiliate ? .83 : .92));
  const label = `Aim for ${targetMin}–${maxWords} spoken words across ${Math.round(seconds)}s when supplied facts support that depth; maximum ${maxWords} words, never pad sparse evidence or reduce a full draft to two lines. Finish the complete CTA at least 1s before the video ends.`;
  const coverage = affiliate
    ? 'Benefit-led conversational UGC voiceover, using all available speech slots for a complete promotion, with natural pauses; no step-by-step tutorial.'
    : 'Refined benefit-led cinematic product voiceover, using the available speech slots to explain verified selling points with natural breathing room; no step-by-step tutorial.';
  return { panelWordCaps, maxWords, targetMin, activePanels: active.filter(i => panelWordCaps[i] > 0).map(i => i + 1), endBufferSeconds, label, coverage };
}

// Structural speech check only; neither the wording's factual truth nor rendered audio is proven.
export function reviewCommercialSpeech(lines = [], spec) {
  const profile = spec?.commercialCopyProfile;
  if (!profile) return '';
  if (!Array.isArray(lines) || !lines.length) return 'Naskah promosi kosong.';
  let previous = -1, total = 0;
  for (const entry of lines) {
    const index = spec.slots.indexOf(entry?.time);
    const spoken = String(entry?.line || '').trim();
    const cost = speechCost(spoken);
    if (!spoken || index <= previous || cost > (profile.panelWordCaps[index] || 0)) return 'Naskah promosi tidak sesuai slot atau batas ucapan per adegan.';
    previous = index;
    total += cost;
  }
  if (total > profile.maxWords) return 'Total kata melebihi durasi.';
  if (previous + 1 !== profile.activePanels.at(-1)) return 'Ucapan penutup belum tersedia di slot suara terakhir.';
  return '';
}
