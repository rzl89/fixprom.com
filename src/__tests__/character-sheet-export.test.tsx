import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CharacterSheetPanel } from '../components/studio/CharacterSheetPanel';
import { buildStoryboardCharacterSheets, characterSheetsForProject } from '../lib/flowstoryboard/character-sheet-export.mjs';
import type { Project } from '../types';
import { CONTENT_CATEGORIES } from '../context-engine/categories';
// @ts-expect-error JavaScript handler has no declarations.
import { executeTool } from '../../api/mcp.js';

const c1 = {name:'Rani',role:'woman, main actor',appearance:'short dark hair, brown eyes',clothing:'blue linen coat',englishAnchor:'Rani, a woman with short dark hair and brown eyes'};
const c2 = {name:'Bimo',role:'man, second actor',appearance:'tall man with round glasses',clothing:'green shirt',englishAnchor:'Bimo, a tall man with round glasses'};
const fixture = { category_id:'microdrama', style:'Live action', duration_seconds:8, aspect_ratio:'9:16', timeline:[{frame_ref:'PANEL 01',time:'0s-8s',action:'Rani opens a door.',camera_move:'Wide',motion_intensity:'low',transition_to_next:'end',audio:'Ambient'}] };

describe('Character Sheet prompt-only export',()=>{
  it('locks returning cast across episode changes, includes new actors and correct reference slots',()=>{
    const cast = [{...c1,photoReference:'data:image/png;base64,secret'},{...c2,photoReference:'private-url'}];
    const project = {categoryId:'microdrama',episodicConfig:{totalEpisodes:4},completedEpisodes:{1:{characters:cast},2:{characters:[{...c2,clothing:'red coat'}, {...c1,appearance:'different hair'}]}},
      activeEpisodeNumber:3, characters:[{...c2,clothing:'yellow shirt'}, {...c1,appearance:'different face'}, {name:'Tari',role:'woman',appearance:'curly hair',clothing:'black dress'}],
      selectedIdea:{dramaCast:[{name:'Rani',photo:'data:image/png;base64,SECRET'},{name:'Bimo',photo:'data:image/png;base64,SECRET'},{name:'Tari',photo:'data:image/png;base64,SECRET'}]}} as unknown as Project;
    const result=characterSheetsForProject(project,'Korean live-action cinema');
    expect(result.series).toBe(true);
    expect(result.items.map(c=>c.characterName)).toEqual(['Rani','Bimo','Tari']);
    expect(result.items[0].promptText).toContain('blue linen coat');
    expect(result.items[0].promptText).not.toContain('different hair');
    expect(result.items[0].promptText).toContain('IMAGE_A');
    expect(result.items[1].promptText).toContain('green shirt');
    expect(result.items[1].promptText).not.toContain('yellow shirt');
    expect(result.items[1].promptText).toContain('IMAGE_COSTAR');
    expect(result.items[2].promptText).toContain('REF_CHARACTER_03');
    expect(result.copyAllText).not.toContain('data:image');
    expect(result.items[0].promptText).toContain('throughout all episodes');
    const withoutNamedCast=characterSheetsForProject({...project,selectedIdea:undefined});
    expect(withoutNamedCast.items[0].promptText).toContain('IMAGE_A');
    expect(withoutNamedCast.items[1].promptText).toContain('IMAGE_COSTAR');
  });

  it('does not blend the old combined cast anchor or copy a later character image into an earlier actor',()=>{
    const sheets=buildStoryboardCharacterSheets({categoryId:'relatable-animated',characters:[{...c1,englishAnchor:c1.englishAnchor+' AND '+c2.englishAnchor},c2],visualStyleLabel:'2D cartoon'});
    expect(sheets.items[0].promptText).not.toContain('Bimo');
    expect(sheets.items[1].promptText).not.toContain('Rani');
    expect(sheets.items[0].promptText).toContain('2D cartoon');
  });

  it('preserves the selected subject and era without manufacturing a person',()=>{
    const animal=buildStoryboardCharacterSheets({categoryId:'animal-pet',characters:[{name:'Milo',role:'cat',appearance:'orange tabby',referenceSlot:'IMAGE_A'}]});
    expect(animal.copyAllText).toContain('natural paws');
    expect(animal.copyAllText).not.toContain('Ultra-realistic human');
    const stick=buildStoryboardCharacterSheets({categoryId:'stickman',characters:[{name:'Stick',appearance:'round head, black lines'}]});
    expect(stick.copyAllText).toContain('stick-figure proportions');
    const presenter=buildStoryboardCharacterSheets({categoryId:'affiliate-marketing',characters:[{...c1,role:'woman, product presenter'}]});
    expect(presenter.copyAllText).toContain('full-body character turnaround sheet');
    const product=buildStoryboardCharacterSheets({categoryId:'product-story',characters:[{name:'Watch',role:'product',appearance:'silver rectangular casing'}]});
    expect(product.copyAllText).toContain('If an object, show detail callouts');
    expect(product.copyAllText).not.toContain('Ultra-realistic human');
    const era=buildStoryboardCharacterSheets({categoryId:'time-travel',characters:[{...c1,referenceSlot:'IMAGE_A'}]});
    expect(era.copyAllText).toContain('Reference face only');
    expect(buildStoryboardCharacterSheets({categoryId:'scenic-aesthetic',characters:[{name:'Mountain',role:'landscape',englishAnchor:'misty mountain landscape'}]}).items).toEqual([]);
    expect(buildStoryboardCharacterSheets({categoryId:'affiliate-marketing',characters:[]}).items).toEqual([]);
  });

  it('exposes the feature for every catalog category without inserting a character into empty scenes',()=>{
    for(const category of CONTENT_CATEGORIES){
      expect(buildStoryboardCharacterSheets({categoryId:category.id,characters:[]}).items).toEqual([]);
      const subject={name:'Recurring subject',appearance:'silver shape with blue detail',subjectKind:'object'};
      const sheets=buildStoryboardCharacterSheets({categoryId:category.id,characters:[subject]});
      if(category.id==='scenic-aesthetic') expect(sheets.items).toEqual([]);
      else expect(sheets.items).toHaveLength(1);
    }
    const safe=buildStoryboardCharacterSheets({categoryId:'microdrama',characters:[{...c1,englishAnchor:'woman in blue coat https://private.example/photo?secret=1',photoReference:'data:image/png;base64,SECRET'}]});
    expect(safe.copyAllText).not.toContain('private.example');
    expect(safe.copyAllText).not.toContain('SECRET');
  });

  it('shows an independent copyable Character Sheet UI even without images or with no cast',()=>{
    const sheets=buildStoryboardCharacterSheets({categoryId:'microdrama',characters:[c1,c2],series:true});
    const html=renderToStaticMarkup(<CharacterSheetPanel sheets={sheets} onCopy={()=>{}}/>);
    expect(html).toContain('Character Sheet');
    expect(html).toContain('0 kredit tambahan');
    expect(html).toContain('Salin semua prompt');
    expect(html).toContain('Rani');
    expect(html).toContain('seluruh episode');
    const empty=renderToStaticMarkup(<CharacterSheetPanel sheets={buildStoryboardCharacterSheets()} onCopy={()=>{}}/>);
    expect(empty).toContain('Tidak ada karakter');
  });

  it('uses the same deterministic exporter through MCP, no provider calls or edits to JSON',async()=>{
    const fetchMock=vi.fn(()=>{throw Error('paid or network call forbidden');});
    vi.stubGlobal('fetch',fetchMock);
    try{
      const input=structuredClone(fixture);
      const c={...c1,referenceSlot:'IMAGE_A',subjectKind:'human'};
      const response=await executeTool('flowstoryboard_format_video_text',{video_json:input,characters:[c],series_characters:[c],series:true,category_id:'microdrama'});
      expect(response.structuredContent.characterSheets).toEqual(buildStoryboardCharacterSheets({categoryId:'microdrama',characters:[c],seriesCharacters:[c],series:true,visualStyleLabel:fixture.style}));
      expect(response.content[0].text).toContain('CHARACTER SHEET');
      expect(response.content[0].text).toContain('jangan render otomatis');
      expect(input).toEqual(fixture);
      expect(fetchMock).not.toHaveBeenCalled();
    }finally{vi.unstubAllGlobals();}
  });
});
