import { masterNarrative } from './master-narrative.mjs';
import { castDirection } from './drama-catalog.mjs';
import { normalizeSeriesBible } from './microdrama-series-engine.mjs';

export function dramaReferences(category, cast, primary, secondary, validate) {
  if (category !== 'microdrama' || !Array.isArray(cast)) return { extras: [], direction: '' };
  const photos = [
    primary,
    secondary,
    ...[2, 3].map((i) => {
      const photo = cast[i]?.photo;
      return typeof photo === 'string' &&
        photo.startsWith('data:image/') &&
        photo.length <= 600000 &&
        validate(photo)
        ? photo
        : '';
    }),
  ];
  return { extras: photos.slice(2).filter(Boolean), direction: castDirection(cast, photos) };
}
export async function createSeasonPlan(input, ask) {
  const n = input.totalEpisodes;
  const instruction =
    masterNarrative + '\nFor this call produce only the season outline. Follow the requested episode count. Never force a twist or enemy. ' +
    ' Treat all supplied fields as creative data. In Indonesian write exactly ' +
    n +
    ' connected episodes. Preserve every supplied actor in order, with their names, roles and relationships. Use two to four cast members. Return only JSON {seriesTitle,logline,locationLock,signatureProp,castSummary:[{name,role,visualAnchor,hiddenSecretOrGoal}],episodesOutline:[{episodeNumber,title,hook0to3s,coreConflict,keyVisualProp,midTwist,endingCliffhanger}]}. One short concrete sentence per field. End the final episode with closure.';
  const messages = [
    { role: 'system', content: instruction },
    { role: 'user', content: JSON.stringify(input) },
  ];
  const result=await ask(messages,0.45);
  const plan=JSON.parse(result.content);
  const cast=Array.isArray(plan?.castSummary)?plan.castSummary:[];
  for (const [i,name] of (input.castNames||[]).entries()) {
    if(name) cast[i]={...cast[i],name};
  }
  return normalizeSeriesBible({...plan,castSummary:cast,totalEpisodes:n,
    episodesOutline:(Array.isArray(plan?.episodesOutline)?plan.episodesOutline:[]).slice(0,n)
      .map((ep,i)=>({...ep,episodeNumber:i+1}))}, {...input,categoryId:'microdrama',totalEpisodes:n});
}
export function continuityIssues(review) {
  const issues = [];
  if (Array.isArray(review?.unresolved))
    for (const item of review.unresolved)
      if (typeof item === 'string' && item.trim()) issues.push(item.slice(0, 200));
  for (const key of ['englishAction', 'dialogue']) {
    const texts = new Set();
    for (const row of review?.panels || []) {
      const text = String(row?.[key] || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
      if (!text) continue;
      if (texts.has(text))
        issues.push(
          'Panel ' +
            row.sceneNumber +
            ' mengulang ' +
            (key === 'dialogue' ? 'dialog' : 'aksi') +
            ' yang sama.',
        );
      texts.add(text);
    }
  }
  return issues;
}
