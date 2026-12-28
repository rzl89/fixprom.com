import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {DramaPicker} from '../components/studio/DramaPicker';
import {initialDrama} from '../lib/drama-draft';
import {resolveStoryboardCreditMode} from '../lib/studio-ux-guards';

it.each([1,4,8,12])('Microdrama/miniseri %i episode: renders opt-in and actual price only when selected',episodes=>{
  for (const includeImage of [false,true]) {
    const pricing=resolveStoryboardCreditMode({categoryId:'microdrama',isReferenceBundleEnabled:includeImage,isPaid:true});
    const html=renderToStaticMarkup(<MemoryRouter><DramaPicker gallery={null}
      value={{...initialDrama(),id:'own',custom:'Cerita baru'}} change={vi.fn()} episodes={episodes}
      duration="30s" style="indonesia" format={vi.fn()} busy={false} allowed
      cost={pricing.creditCost} includeImage={includeImage} imageCost={15} changeImage={vi.fn()} create={vi.fn()}/></MemoryRouter>);
    expect(html).toContain('Sertakan gambar storyboard');
    expect(html).toContain(includeImage?' + Gambar (':' (');
    const checkbox=html.match(/<input[^>]*type="checkbox"[^>]*>/g)?.at(-1);
    expect(checkbox).toBeDefined();
    expect(checkbox?.includes('checked=""')).toBe(includeImage);
    expect(pricing.bundleImageRender).toBe(includeImage);
    expect(pricing.creditCost).toBe(includeImage?15:3);
  }
});
