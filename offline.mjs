import {catalog} from "./lib/catalog.js"
import fs from 'node:fs'
import {build} from 'esbuild'
const mime={webp:'image/webp',png:'image/png',mp4:'video/mp4',mp3:'audio/mpeg',vtt:'text/vtt',txt:'text/plain',woff2:'font/woff2'}
let assets={}
for(const p of [...fs.readdirSync('dist/media').filter(s=>!s.endsWith('.txt')).map(n=>'/media/'+n),'/checklist0.txt','/checklist1.txt']){
if(fs.existsSync('dist'+p)) assets[p]='data:'+mime[p.split('.').at(-1)]+';base64,'+fs.readFileSync('dist'+p,'base64')
}
let source=fs.readFileSync('src/app.jsx','utf8').split('if (typeof document !== "undefined")')[0]
 .replaceAll('location.search','offlineRoute().search')
 .replace('new URL(location)','offlineRoute()')
 .replace('history.replaceState(null, "", u)','history.replaceState(null,"","#"+u.pathname+u.search)')
 .replace('location.assign(url("confirmation"))','location.hash=url("confirmation")')
 .replace('onClick={(e) => (e.currentTarget.search = offlineRoute().search)}','onClick={e=>e.currentTarget.setAttribute("href",e.currentTarget.getAttribute("href").split("?")[0]+offlineRoute().search)}')
 .replaceAll('fetch("/api/request/"','testRequest("/api/request/"')
 .replaceAll('fetch("/api/partner/"','testRequest("/api/partner/"')
source+=`
import {options} from 'preact'
const offlineRoute=()=>new URL(location.hash.slice(1)||'/',"https://offline.invalid")
async function testRequest(_,req){
 if(_==="/api/partner/")return Response.json({reference:"PARTNER-TEST-OFFLINE-"+JSON.parse(req.body).id.slice(0,8)})
 if(!req)return Response.json({live:false})
 return Response.json({reference:"TEST-OFFLINE-"+JSON.parse(req.body).id.slice(0,8),storage:"browser"})
}
const old=options.vnode
options.vnode=v=>{
 if(old)old(v)
 if(typeof v.type!=='string')return
 const o=v.props
 if (o.srcSet) delete o.srcSet
 for(const k of ['src','poster','href'])if(typeof o[k]==='string'&&o[k].startsWith('/')){
 let s=o[k]
 if(s.startsWith('/icons.svg#'))o[k]=s.slice(10)
 else if(assets[s])o[k]=assets[s]
 else if(k==='href')o[k]='#'+s
 }
}
function mount(){
 const r=offlineRoute(),root=document.getElementById('app')
 render(null,root)
 const isJA=r.pathname.startsWith('/ja/'),k=r.pathname.slice(isJA?4:1).replace(/\\/$/,'')
 document.documentElement.lang=isJA?'ja':'en'
 render(app(Object.hasOwn(P,k)?k:'404',isJA),root)
 document.title=name(path)+' | RxLogix'
 window.scrollTo(0,0)
 if(r.hash)document.getElementById(r.hash.slice(1))?.scrollIntoView()
}
window.addEventListener('hashchange',mount)
mount()
`
let js=(await build({plugins:[catalog],stdin:{contents:source,resolveDir:process.cwd()+'/src',loader:'jsx'},jsxFactory:'h',jsxFragment:'Fragment',write:false,bundle:true,minify:true,format:'iife'})).outputFiles[0].text
let css=fs.readFileSync('dist/style.css','utf8').replace(/url\(["']?(\/media\/[^"')]+)["']?\)/g,(_,s)=>'url('+assets[s]+')')
let icons=fs.readFileSync('dist/icons.svg','utf8').replace('<svg ','<svg style="display:none" ')
fs.writeFileSync('RxLogix_Offline.html','<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style>'+icons+'<div id="app"></div><script>const assets='+JSON.stringify(assets)+';'+js+'</script>')
