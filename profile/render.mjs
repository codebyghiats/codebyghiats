import fs from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import * as icons from 'simple-icons'
import subset from 'subset-font'

const read = path => JSON.parse(fs.readFileSync(path,'utf8').replace(/^\uFEFF/,''))
const p = read('profile/config.json')
const source = 'profile/data/github.json'
const sample = !fs.existsSync(source)
const {days,stats,languages} = sample ? {
  stats:[124,12,6,3,18],languages:{TypeScript:34,PHP:26,JavaScript:21,Blade:12,CSS:7},
  days:Array.from({length:365},(_,i)=>({date:new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),
    contributionCount:Math.max(0,Math.floor(5*Math.sin(i*13.71)+2*Math.cos(i*.18))) }))
} : read(source)
let current=0,best=0,end=0,total=0
days.forEach(({contributionCount:n},i)=>{
  total+=n
  current=n?current+1:0
  if(current>best){best=current;end=i}
})
const sorted=Object.entries(languages).sort((a,b)=>b[1]-a[1])
const sum=sorted.reduce((n,x)=>n+x[1],0)
if(sorted.length>5) sorted.push(['Other',sorted.splice(4).reduce((n,x)=>n+x[1],0)])
const pixels=await sharp('profile/avatar.jpg').rotate().resize(40,40).greyscale().raw().toBuffer()
const font=fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2')
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const glyphs=['0e11111f111111','1e11111e11111e','0f10101010100f','1e11111111111e','1f10101e10101f','1f10101e101010','0f10101711110f','1111111f111111','1f04040404041f','0702020212120c','11121418141211','1010101010101f','111b1515111111','11191513111111','0e11111111110e','1e11111e101010','0e11111115120d','1e11111e141211','0f10100e01011e','1f040404040404','1111111111110e','11111111110a04','1111111515150a','11110a040a1111','11110a04040404','1f01020408101f']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const rect=(x,y,w,h,c,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const animate=(body,i=0,fx='pop')=>`<g class="${fx}" style="animation-delay:${(i-2.6).toFixed(2)}s">${body}</g>`
const css=`
@media(prefers-reduced-motion:no-preference){
g[class]{transform-box:fill-box;transform-origin:center;animation:pop 12s infinite}
g.flip{animation-name:flip}g.drop{animation-name:drop}g.glow{animation-name:glow}
@keyframes pop{0%,96%,100%{opacity:0;transform:scale(.6)}4%,90%{opacity:1;transform:scale(1)}}
@keyframes flip{0%,96%,100%{opacity:0;transform:scaleX(0)}5%,90%{opacity:1;transform:scaleX(1)}}
@keyframes drop{0%,96%,100%{opacity:0;transform:translateY(-28px)}5%,90%{opacity:1;transform:none}}
@keyframes glow{0%,96%,100%{opacity:0}4%,90%{opacity:1}13%{filter:brightness(1.6)}22%{filter:none}}
}`
fs.mkdirSync('profile/cards',{recursive:true})
let markup='',preview=''
for(const dark of [true,false]){
 const theme=dark?'dark':'light'
 const [bg,line,ink,muted,empty,low,mid,red,accent]=dark?
 '#140A0B #2E1A1C #FBF3EC #A98F8B #24100F #5A0D12 #9A1218 #E1141A #FF5A5E'.split(' '):
 '#FBF3EC #EAD3CC #1E0B0C #7A5E5A #F1E2DD #F7C6BF #F08A80 #E1141A #9A0B10'.split(' ')
 const text=(x,y,str,size=26,c=ink,a='start')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${a}">${esc(str)}</text>`
 const title=(str,w=1280,data=false)=>animate(rect(40,36,16,16,accent))+text(74,56,str,31)+(data&&sample?text(w-38,54,'Sample data',21,muted,'end'):'')
 const logo=(id,x,y,k)=>icons[id]?`<path fill="${accent}" transform="translate(${x} ${y}) scale(${k})" d="${icons[id].path}"/>`:text(x,y+36,id==='siLinkedIn'?'in':id.slice(2,4),36,accent)
 preview+=`<main class="${theme}">`
 async function card(id,w,h,body,alt,url=''){
  const letters=[...body.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map(m=>m[1]).join('')+'&>'
  const embedded=await subset(font,letters,{targetFormat:'woff2'})
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(alt)}</title><style>@font-face{font-family:JB;src:url(data:font/woff2;base64,${embedded.toString('base64')}) format('woff2')}text{font-family:JB,monospace}${css}</style><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="22" fill="${bg}" stroke="${line}" stroke-width="2"/>${body}</svg>`
  const path='profile/cards/'+id
  fs.writeFileSync(path+'-'+theme+'.svg',svg)
  const width=w===1280?100:w===630?49:23
  const img=t=>`<img width="${width}%" alt="${esc(alt)}" src="${path}-${t}.svg">`
  const wrap=s=>url?`<a href="${esc(url)}">${s}</a>`:s
  if(dark) markup+=wrap(`<picture><source media="(prefers-color-scheme: dark)" srcset="${path}-dark.svg">${img('light')}</picture>`)+' '
  preview+=wrap(img(theme))
 }
 function row(){if(dark)markup=markup.trimEnd()+'\n\n';preview+='<br>'}
 const palette=[empty,line,low,mid,red,accent,ink]
 const portrait=many(40,y=>animate(many(40,x=>{
   const v=pixels[y*40+x]
   return rect(50+x*8,50+y*8,7,7,palette[Math.max(0,Math.min(6,Math.round((225-v)/38)))],1.3)
 }),y*.027))
 const cols=p.name.length*6-1,step=Math.min(22,Math.floor(800/cols))
 const name=many(cols,x=>many(7,y=>{
   const glyph=glyphs[alphabet.indexOf(p.name.toUpperCase()[Math.floor(x/6)])]
   const on=parseInt(glyph?.slice(y*2,y*2+2),16)&(16>>(x%6))
   const dot=c=>rect(430+x*step,102+y*step,step-3,step-3,c)
   return dot((x*31+y*17+x*y)%9<2?low:empty)+(on?animate(dot(y<5?accent:red),x*.04,'glow'):'')
 }))
 await card('header',1280,420,portrait+name+text(430,70,'@'+p.username,26,muted)+text(430,322,p.role+(p.location?' / '+p.location:''),34)+text(430,370,p.learning,25,muted),p.name+' - '+p.role)
 row()
 await card('about',1280,306,title('git log --graph')+text(1230,55,'2026',24,muted,'end')+many(p.about.length,i=>{
   const [msg,date]=p.about[i],y=112+i*52
   return animate((i?rect(50,y-60,4,52,mid):'')+rect(42,y-19,20,20,accent)+text(86,y,createHash('sha1').update(msg).digest('hex').slice(0,7),24,accent)+text(225,y,msg,25)+text(1230,y,date,23,muted,'end')+(i?'':text(890,y,'(HEAD -> main)',23,accent)),i*.38)
 }),'Project history in 2026')
 row()
 const ids={PHP:'siPhp',HTML:'siHtml5',CSS:'siCss','Node.js':'siNodedotjs',JavaScript:'siJavascript',TypeScript:'siTypescript',MySQL:'siMysql',Email:'siGmail',GitHub:'siGithub'}
 await card('stack',1280,252,title('Tech stack')+many(p.stack.length,i=>{
   const x=40+151*i,label=p.stack[i]
   return animate(rect(x,84,136,136,empty,12)+logo(ids[label]||'si'+label,x+41,105,2.25)+text(x+68,198,label,21,ink,'middle'),i*.17,'flip')
 }),p.stack.join(', '))
 row()
 const labels=['Commits','PRs','Issues','Stars','Repos']
 await card('stats',630,380,title('GitHub stats',630,true)+many(5,i=>{
  const x=80+i*117,n=stats[i],h=Math.ceil(10*Math.log1p(n)/Math.log1p(Math.max(1,...stats)))
  return many(h,j=>animate(many(4,k=>rect(x-35+18*k,286-17*j,15,14,j===h-1?accent:red)),j*.1+i*.12,'drop'))+text(x,289-h*17,n,29,ink,'middle')+text(x,344,labels[i],22,muted,'middle')
 }),sample?'Sample data':labels.map((s,i)=>stats[i]+' '+s).join(', '))
 const colors=dark?['#ff565d','#ffac82','#b391ed','#74ccc3','#be344f']:['#c51428','#da7433','#8658b4','#20877e','#702239']
 let count=0,bytes=0
 await card('languages',630,380,title('Languages',630,true)+many(sorted.length,i=>{
   const [label,n]=sorted[i],y=124+i*50
   bytes+=n
   const amount=Math.round(bytes/sum*100)-count
   return many(amount,()=>{
     const j=count++
     return animate(rect(40+j%10*25,94+Math.floor(j/10)*25,21,21,colors[i]),j*.016)
   })+rect(316,y-17,17,17,colors[i])+text(348,y,label,21)+text(594,y,amount+'%',22,ink,'end')
 }),sample?'Sample data':'Language share by code size')
 row()
 const offset=new Date(days[0].date).getUTCDay()
 const range=best?days[end-best+1].date.slice(5)+' / '+days[end].date.slice(5):'No streak'
 await card('streak',1280,282,title('Contribution streak',1280,true)+many(days.length,i=>{
  const j=i+offset,n=days[i].contributionCount,hot=i>end-best&&i<=end
  const dot=c=>rect(40+Math.floor(j/7)*16,104+j%7*16,13,13,c)
  return dot(n>5?red:n>2?mid:n?low:empty)+(hot?animate(dot(accent),1.8*(i-end+best)/best,'glow'):'')
 })+text(40,251,days[0].date+'  /  '+days.at(-1).date,22,muted)+text(942,110,total+' contributions',25)+text(942,153,'Current  '+current+' days',24)+text(942,196,'Longest  '+best+' days',24,accent)+text(942,240,range,22,muted),'Contribution calendar and longest streak'+(sample?' (sample data)':''))
 row()
 await card('projects',1280,90,title('Selected projects'),'Selected projects')
 row()
 for(const [i,[repo,desc,lang,tags]] of p.projects.entries()){
   await card('project-'+i,630,200,animate(text(32,57,repo,29)+text(592,57,'/>',25,accent,'end')+text(32,107,desc,25,muted)+rect(32,151,16,16,accent)+text(61,168,lang,22)+text(594,168,tags,21,muted,'end'),i*.24),repo+' - '+desc,'https://github.com/'+p.username+'/'+repo)
   if(i%2)row()
 }
 for(const [i,[label,url]] of Object.entries(p.links).entries()){
   await card('link-'+i,300,98,animate(logo(ids[label]||'si'+label,38,28,1.7)+text(104,59,label,29),i*.23,'flip'),label,url)
 }
 row()
 await card('footer',1280,112,text(40,66,'$ git push origin main',26)+many(24,i=>animate(rect(426+i*19,47,15,17,accent),i*.07))+animate(text(1238,66,'Everything up-to-date',25,ink,'end'),1.95),'git push origin main - Everything up-to-date')
 row()
 preview+='</main>'
}
fs.writeFileSync('README.md',markup.trim()+'\n')
fs.writeFileSync('preview.html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ghiats | README</title>
<style>body{margin:0;background:#0d1117;text-align:center}body.light{background:white}main{max-width:860px;margin:auto;padding:12px;font-size:0}img{margin-bottom:12px;vertical-align:top}img[width="49%"]{margin-inline:.5%}img[width="23%"]{margin-inline:1%}body.light main.dark,body:not(.light) main.light{display:none}button{margin:14px 4px 0;padding:8px 16px;cursor:pointer;border:1px solid #975558;background:#24100f;color:#fff;border-radius:6px}</style>
<button onclick="document.body.className=''">Gelap</button><button onclick="document.body.className='light'">Terang</button>${preview}`)


