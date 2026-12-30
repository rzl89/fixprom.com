import {studioData,styles,controls} from './studio.mjs'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import * as icons from 'lucide-react'
import {createJiti} from 'jiti'
const load=createJiti(import.meta.url,{alias:{'@':process.cwd()+'/src'},fsCache:false})
const options=controls((await load.import('../src/context-engine/categories.ts')).CONTENT_CATEGORIES,(await load.import('../src/lib/model-catalog.ts')).MODEL_CAPABILITIES)
const out=process.argv[2] || 'assistant/generated'
mkdirSync(out,{recursive:true})
const url=(type,data)=>'data:'+type+';base64,'+data.toString('base64')
const html=readFileSync('assistant/template.html','utf8')
.replace('@studio',()=>JSON.stringify({...studioData(),styles,...options}).replaceAll('<','\\u003c'))
.replace('@prompts',()=>readFileSync('assistant/prompts.js','utf8'))
.replaceAll('@logo',url('image/svg+xml',readFileSync('public/favicon-2026.svg')))
.replace(/@font\(([^)]+)\)/g,(_,name)=>url('font/woff2',readFileSync('node_modules/@fontsource-variable/'+name+'/files/'+name+'-latin-wght-normal.woff2')))
.replace(/@image\((\d+)\)/g,(_,id)=>url('image/webp',readFileSync('assistant/assets/'+id+'.webp')))
.replace(/@icon\((\w+)\)/g,(_,name)=>renderToStaticMarkup(createElement(icons[name],{size:18,strokeWidth:1.9})))
writeFileSync(out+'/index.html',html)
