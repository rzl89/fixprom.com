const key = 'fixprom:creator-choice';
export function rememberChoice(choice: {categoryId: string} | {toolsQuery: string}) {
  try { localStorage.setItem(key, JSON.stringify({ ...choice, time: Date.now() })); } catch {}
}
export function readChoice() {
  try {
    const choice = JSON.parse(localStorage.getItem(key) || 'null');
    if (!choice || Date.now() - choice.time > 1800000 || !Number.isFinite(choice.time)) return null;
    if (/^[a-z0-9_-]+$/i.test(choice.categoryId || '')) return { categoryId: String(choice.categoryId) };
    if (/^\?(tab=(fashion_3qv|packshot_studio|character_turnaround)|tool=[a-z0-9_-]+&allCategories=1)$/i.test(choice.toolsQuery || ''))
      return { toolsQuery: String(choice.toolsQuery) };
  } catch {}
  return null;
}
export function clearChoice() {
  try { localStorage.removeItem(key); } catch {}
}
export function categoryCount(categories: readonly {id:string}[], deleted: readonly string[]) {
  return categories.filter(c => !deleted.includes(c.id)).length;
}
export function pricingSelection(search: string) {
  const params = new URLSearchParams(search);
  const plan = params.get('plan');
  return {
    plan: plan === 'studio' || plan === 'pro' ? plan : null,
    cycle: params.get('billing') === 'yearly' ? 'yearly' as const : 'monthly' as const,
  };
}
