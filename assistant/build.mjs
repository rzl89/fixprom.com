import {studioData,styles,controls} from './studio.mjs'
import { FREE_ASSISTANT_CATEGORY_IDS } from './access.mjs'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import * as icons from 'lucide-react'
import {createJiti} from 'jiti'
const load=createJiti(import.meta.url,{alias:{'@':process.cwd()+'/src'},fsCache:false})
const categories=(await load.import('../src/context-engine/categories.ts')).CONTENT_CATEGORIES
const options=controls((await load.import('../src/lib/model-catalog.ts')).MODEL_CAPABILITIES)
const thumbs=JSON.parse(readFileSync('assistant/assets/categories.json','utf8'))
const out=process.argv[2] || 'assistant/generated'
mkdirSync(out,{recursive:true})
const url=(type,data)=>'data:'+type+';base64,'+data.toString('base64')
const template=readFileSync('assistant/template.html','utf8')
.replace('@prompts',()=>readFileSync('assistant/prompts.js','utf8'))
.replaceAll('@categorySprite',url('image/webp',readFileSync('assistant/assets/categories.webp')))
.replaceAll('@logo',url('image/svg+xml',readFileSync('public/favicon-2026.svg')))
.replace(/@font\(([^)]+)\)/g,(_,name)=>url('font/woff2',readFileSync('node_modules/@fontsource-variable/'+name+'/files/'+name+'-latin-wght-normal.woff2')))
.replace(/@image\((\d+)\)/g,(_,id)=>url('image/webp',readFileSync('assistant/assets/'+id+'.webp')))
.replace(/@icon\((\w+)\)/g,(_,name)=>renderToStaticMarkup(createElement(icons[name],{size:18,strokeWidth:1.9})))
const freeCategories = categories.filter(category => FREE_ASSISTANT_CATEGORY_IDS.includes(category.id))
if (freeCategories.length !== FREE_ASSISTANT_CATEGORY_IDS.length) throw new Error('Missing Free assistant category')

for (const [filename, entries] of [['index.html', categories], ['free.html', freeCategories]]) {
 const data = JSON.stringify({...studioData(entries),styles,...options,thumbs}).replaceAll('<','\\u003c')
 writeFileSync(out+'/'+filename, template.replace('@studio', () => data))
}
