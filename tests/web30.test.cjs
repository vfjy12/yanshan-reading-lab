const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(root+'/main.js','utf8').replace('/*web30*/',()=>fs.readFileSync(root+'/web30.js','utf8'))
function setup(){
 const notices=[],files=new Map(),requests=[]
 const obs={Plugin:class{},ItemView:class{},Platform:{isDesktopApp:false},Notice:class{constructor(s){notices.push(s)}},parseYaml:s=>Object.fromEntries(s.split('\n').filter(x=>x.includes(':')).map(x=>{let i=x.indexOf(':'),v=x.slice(i+1).trim();try{v=JSON.parse(v)}catch{}return [x.slice(0,i),v]})),requestUrl:async({url})=>{requests.push(url);return {status:200,headers:{'content-type':'image/png'},arrayBuffer:new Uint8Array([1,2,3]).buffer}}}
 const ctx={module:{exports:{}},require:n=>{if(n==='obsidian')return obs;throw Error('Unexpected module '+n)},URL,TextDecoder,ArrayBuffer,console}
 vm.runInNewContext(source+'\nthis.api={article30,save34,site34,assets30}',ctx)
 const v={getAbstractFileByPath:p=>files.has(p)?{path:p}:null,createFolder:async p=>{assert(!files.has(p));files.set(p,'<folder>')},read:async f=>files.get(f.path),create:async(p,s)=>{assert(!files.has(p));files.set(p,s)},createBinary:async(p,s)=>{assert(!files.has(p));files.set(p,s)}}
 return {...ctx.api,v,files,requests,notices}
}
class E{
 constructor(tag,attrs={},...nodes){this.tagName=tag.toUpperCase();this.nodeType=1;this.attrs=attrs;this.childNodes=nodes.flat().map(n=>typeof n==='string'?{nodeType:3,textContent:n}:n);for(let n of this.childNodes)n.parent=this}
 get children(){return this.childNodes.filter(n=>n.nodeType===1)}
 get textContent(){return this.childNodes.map(n=>n.textContent).join('')}
 getAttribute(k){return this.attrs[k]||null}
 querySelectorAll(q){let tags=q.toUpperCase().split(',');return this.children.flatMap(n=>[...(tags.includes(n.tagName)?[n]:[]),...n.querySelectorAll(q)])}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
 closest(q){return this.tagName===q.toUpperCase()?this:this.parent?.closest(q)}
}
const el=(...args)=>new E(...args)
test('article structure and public links survive; executable HTML does not',()=>{
 const {article30}=setup(),html=el('article',{},el('h2',{},'第一章'),el('p',{},'正文',el('strong',{},'重点'),el('a',{href:'/next'},'延伸阅读'),el('a',{href:'javascript:alert(1)'},'恶意链接'),el('img',{src:'/a.png',alt:'图示'})),el('ul',{},el('li',{},'措施一'),el('li',{},'措施二')),el('table',{},el('tr',{},el('th',{},'项目'),el('th',{},'内容')),el('tr',{},el('td',{},'甲'),el('td',{},'乙'))),el('script',{},'bad()'))
 const r=article30(html,'https://www.gov.cn/2026/report.html')
 for(let expected of ['## 第一章','**重点**','[延伸阅读](<https://www.gov.cn/next>)','- 措施一','| 项目 | 内容 |','![图示](<https://www.gov.cn/a.png>)'])assert(r.markdown.includes(expected),expected)
 assert(!/javascript:|bad\(\)|<script/.test(r.markdown));assert.equal(r.images.length,1)
})
test('saving groups by website/year, downloads approved images, and is idempotent',async()=>{
 const {save34,v,files,requests}=setup(),page={title:'测试报告',url:'https://www.gov.cn/2026/report.html',paragraphs:['正文'],published:'2026-12-15',markdown:'## 政策\n\n![图](<https://www.gov.cn/a.png>)',images:['https://www.gov.cn/a.png']}
 const p=await save34(v,page);assert.equal(p,'资料馆/中国政府网/2026/测试报告.md');assert(files.get(p).includes('cssclasses: [yanshan-web-article]'));assert(files.get(p).includes('资料馆/中国政府网/2026/附件/测试报告/1.png'))
 const count=files.size;assert.equal(await save34(v,page),p);assert.equal(files.size,count);assert.equal(requests.length,1)
})
test('existing notes are never overwritten and nonofficial images are not requested',async()=>{
 const {save34,v,files,requests}=setup(),page={title:'同名',url:'https://www.gov.cn/2026/one',paragraphs:['正文'],markdown:'![图](<https://outside.example/a.png>)',images:['https://outside.example/a.png']}
 const p=await save34(v,page);assert.equal(requests.length,0);const before=files.get(p)
 await assert.rejects(()=>save34(v,{...page,url:'https://www.gov.cn/2026/two'}),/同名/);assert.equal(files.get(p),before)
})
test('invalid download does not create notes or folders',async()=>{
 const {save34,v,files,site34}=setup();for(let u of ['file:///not-a-web-page','https://www.gov.cn.evil.example/x','https://name:pass@www.gov.cn/x'])assert.throws(()=>site34(u))
 await assert.rejects(()=>save34(v,{title:'无正文',url:'https://www.gov.cn/x',paragraphs:[]}),/正文/);assert.equal(files.size,0)
})
