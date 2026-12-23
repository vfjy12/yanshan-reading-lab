const {Plugin,ItemView,Notice,parseYaml}=require('obsidian')
const {Platform,arrayBufferToBase64}=require('obsidian')
/*web30*/
function original37(root,v,url,reply){
 site34(url)
 const doc=root.ownerDocument,box=doc.createElement('div'),web=doc.createElement('webview')
 if(!Platform.isDesktopApp)return reply({kind:'read37',url})
 box.style.cssText='position:absolute;inset:0;z-index:120;background:var(--background-primary);display:flex;flex-direction:column'
 const bar=doc.createElement('div'),status=doc.createElement('span')
 bar.style.cssText='display:flex;align-items:center;gap:8px;padding:10px;flex-wrap:wrap'
 status.style.cssText='flex:1;min-width:75px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:13px'
 function button(label,fn){let btn=doc.createElement('button');btn.textContent=label;btn.onclick=fn;bar.append(btn);return btn}
 let current=url,busy=false,loading=true,failed=false
 const close=()=>box.remove()
 button('‹ 返回',close)
 button('上一页',()=>{if(web.canGoBack())web.goBack()})
 bar.append(status)
 button('正文模式',()=>{try{site34(current);close();reply({kind:'read37',url:current})}catch(err){new Notice(err.message)}})
 let btn=button('下载本页',async()=>{
 if(busy||loading)return
 let address=web.getURL()
 busy=true;sync()
 try{
 let page=await fetch34(address,doc)
 if(!box.isConnected||web.getURL()!==address||loading)throw Error('网页已切换，请重新下载')
 let path=await save34(v,page)
 reply({kind:'refreshBooks37'})
 new Notice('已保存至 '+path,6500)
 }catch(err){new Notice('未保存：'+err.message,8000)}
 finally{busy=false;sync()}
 })
 btn.className='mod-cta'
 function sync(){
 let ok=true
 try{site34(current)}catch{ok=false}
  status.textContent=busy?'正在保存…':failed?'官网未能载入，可用「正文模式」或在外部浏览器打开':loading?'载入官网…':ok?web.getTitle()||current:'仅支持资料馆收录的官网'
 status.title=current;btn.disabled=busy||loading||!ok
 }
 web.setAttribute('partition','yanshan-official-37')
 web.setAttribute('webpreferences','contextIsolation=yes,sandbox=yes,nodeIntegration=no')
 web.style.cssText='flex:1;min-height:0;width:100%;display:flex'
  web.addEventListener('did-start-loading',()=>{failed=false;loading=true;sync()})
 web.addEventListener('did-stop-loading',()=>{current=web.getURL()||url;loading=false;sync()})
 web.addEventListener('did-navigate-in-page',ev=>{if(ev.isMainFrame){current=ev.url;sync()}})
  web.addEventListener('did-fail-load',ev=>{if(ev.isMainFrame&&ev.errorCode!==-3&&box.isConnected){loading=false;failed=true;sync();new Notice('官网未能载入：'+ev.errorDescription+'。可改用正文模式或外部浏览器。',9000)}})
  button('外部浏览器',()=>{site34(current);require('electron').shell.openExternal(current)})
  web.addEventListener('will-navigate',ev=>{try{site34(ev.url)}catch{ev.preventDefault();new Notice('此站点未列入官网卡片，请复制链接到外部浏览器打开')}})
  web.addEventListener('new-window',ev=>{ev.preventDefault();try{site34(ev.url);web.loadURL(ev.url)}catch{new Notice('此链接未列入官网卡片')}})
  web.addEventListener('dom-ready',()=>{web.executeJavaScript("if(!window.__yanshanLinks30){window.__yanshanLinks30=true;document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(a&&a.target&&a.target!=='_self'&&/^https?:/.test(a.href)){a.target='_self';}},true);}").catch(()=>{})})
 web.src=url;box.append(bar,web);root.append(box);if(typeof web.getURL!=='function'){close();return reply({kind:'read37',url})}sync()
}

const sites34=[['中国政府网','https://www.gov.cn/zhengce/','政策文件 · 政府工作报告'],['中国共产党新闻网','https://cpc.people.com.cn/','党史 · 重要会议'],['求是网','https://www.qstheory.cn/','理论文章 · 重要讲话'],['共产党员网','https://www.12371.cn/','党内法规 · 学习资料'],['新华社','https://www.news.cn/politics/','时政 · 权威发布'],['全国人大网','https://www.npc.gov.cn/','法律 · 人大会议'],['中央党史和文献研究院','https://www.dswxyjy.org.cn/','党史 · 文献'],['人民网','https://politics.people.com.cn/','时政 · 评论']]
function site34(url){
 let u=new URL(url)
 if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port)throw Error('请使用官网公开链接')
 let h=u.hostname
 let site=sites34.find(([,link])=>{let d=new URL(link).hostname.replace(/^www\./,'');return h===d||h.endsWith('.'+d)})
 if(!site)throw Error('此链接未列入官网卡片，可以通过「收录政府文章」导入正文')
 return site
}
function direct34(url,hops=0){
 site34(url)
 if(!url.startsWith('https://')||hops>4)throw Error('链接跳转不受支持')
 return new Promise((resolve,reject)=>{
  let req=require('https').get(url,{headers:{Accept:'text/html','Accept-Encoding':'identity'}},res=>{
   if([301,302,303,307,308].includes(res.statusCode)&&res.headers.location){
    res.resume()
    try{resolve(direct34(new URL(res.headers.location,url).href,hops+1))}catch(err){reject(err)}
    return
   }
   let size=0,chunks=[]
   res.on('data',x=>{size+=x.length;if(size>8000000)res.destroy(Error('网页过大'));else chunks.push(x)})
   res.on('error',reject)
   res.on('end',()=>resolve({status:res.statusCode,arrayBuffer:Buffer.concat(chunks),url}))
  })
  req.setTimeout(12000,()=>req.destroy(Error('读取超时')))
  req.on('error',reject)
 })
}
async function fetch34(url,doc){
 let site=site34(url)
 let res
 try{res=await require('obsidian').requestUrl({url,method:'GET',throw:false})}
 catch(err){
  if(!Platform.isDesktopApp||!url.startsWith('https://'))throw err
  res=await direct34(url);url=res.url;site=site34(url)
 }
 if(res.status!==200)throw Error('站点返回 '+res.status+'，可从原网页复制正文导入')
 let buf=res.arrayBuffer
 if(buf.byteLength>8000000)throw Error('网页过大，请导入正文')
 let text=new TextDecoder().decode(buf)
 if(/charset\s*=\s*["']?(gbk|gb2312|gb18030)/i.test(text.slice(0,3000)))text=new TextDecoder('gb18030').decode(buf)
 const tpl=doc.createElement('template')
 tpl.innerHTML=text
 let root=tpl.content
 root.querySelectorAll('script,style,object,embed,iframe,svg,form,link,noscript,video,audio').forEach(el=>el.remove())
 let clean=s=>(s||'').replace(/\s+/g,' ').trim()
 let title=clean(root.querySelector('h1')?.textContent)||clean(root.querySelector('title')?.textContent)||site[0]
 let links=new Map()
 for(let a of root.querySelectorAll('a[href]')){
  let label=clean(a.textContent);if(label.length<2)continue
  try{let href=new URL(a.getAttribute('href'),url).href;site34(href);if(href!==url)links.set(href,label.slice(0,140))}catch{}
 }
 let article=root.querySelector('#font_area .word,#UCAP-CONTENT,.TRS_Editor,#zoom,.article-content,.article_text,.content-article,.articleContent,article,.main-aticle,.text_con,.pages_content')||root.querySelector('.txt,.text,.content')||root
 article.querySelectorAll('nav,footer,header,aside').forEach(x=>x.remove())
  const rich30=article30(article,url)
  const published=clean(root.querySelector('meta[name="PubDate"],meta[name="pubdate"],meta[property="article:published_time"]')?.getAttribute('content')||root.querySelector('.pages-date,.pubtime,.publish-time,time')?.textContent).match(/(?:19|20)\d{2}[-年/.]\d{1,2}[-月/.]\d{1,2}/)?.[0]||''
 let paragraphs=[...article.querySelectorAll('p,h2,h3,li')].filter(x=>!x.querySelector('p,li')&&!x.closest('a')&&!x.querySelector('a:only-child')).map(x=>clean(x.textContent)).filter(x=>x.length>1)
 if(!paragraphs.length&&article!==root)paragraphs=article.textContent.split('\n').map(clean).filter(Boolean)
 if(!paragraphs.length&&!links.size)throw Error('站点没有提供可读正文，可用「收录政府文章」手动导入')
  return {url,title:title.slice(0,180),source:site[0],paragraphs,links:[...links].slice(0,500),...rich30,published}
}
async function save34(v,page){
 let year=String(page.published||'').match(/(?:19|20)\d{2}/)?.[0]||new URL(page.url).pathname.match(/(?:19|20)\d{2}/)?.[0]||'待定年份'
 let dir='资料馆/'+site34(page.url)[0]+'/'+year,name=page.title.replace(/[\\/:*?"<>|#\[\]^]/g,' ').trim().replace(/[. ]+$/,'').slice(0,90)
 if(!name||!page.paragraphs.length)throw Error('请选择有正文的文章')
 let path=dir+'/'+name+'.md',old=v.getAbstractFileByPath(path)
 if(old){if(FM(await v.read(old)).source===page.url)return path;throw Error('已有同名文件，未覆盖，请先检查 '+path)}
 await folders30(v,dir)
 const rich=page.markdown?await assets30(v,page,dir+'/附件/'+name):null
 let raw=['---','type: yanshan_web','source: '+JSON.stringify(page.url),'title: '+JSON.stringify(page.title),'published: '+JSON.stringify(page.published||''),'cssclasses: [yanshan-web-article]','---','# '+page.title,'','> 来源：'+site34(page.url)[0]+(page.published?' · '+page.published:''),'','[原文链接](<'+page.url+'>)','',rich?rich.markdown:page.paragraphs.map(x=>x.replace(/([\\[\]<>*#_!])/g,'\\$1')+'\n').join('\n')].join('\n')
 if(rich?.warnings.length)new Notice(rich.warnings.length+' 张图片保留原始链接，未能本地下载；正文正常保存。',6500)
 await v.create(path,raw);return path
}
async function books34(v){
 let out=[]
 for(let f of v.getMarkdownFiles().filter(f=>f.path.startsWith('资料馆/')&&f.path!==meetingFile33)){
  let body=await v.cachedRead(f)
  if(/^资料馆\/粘贴收集\//.test(f.path)){let parts=body.split(/\r?\n/).filter(x=>x.trim()&&!x.startsWith('# '));if(parts.length)out.push({id:'web:'+f.path,path:f.path,name:parts[0].slice(0,44),url:parts.length===1?webUrl(parts[0]):'',meta:f.path.split('/')[2],chapters:[['正文',parts]]});continue}
  if(!body.startsWith('---\ntype: yanshan_web')&&!body.startsWith('---\r\ntype: yanshan_web'))continue
  try{
   let fm=FM(body),url=fm.source,meta=site34(url)[0]
    let paragraphs=body.replace(/^---[\s\S]*?\n---\s*/,'').replace(/^# .+\r?\n/,'').replace(/^> 来源：.*$/m,'').replace(/^\s*\[原文链接\].*$/m,'').split(/\r?\n/).filter(x=>x.trim()).map(x=>x.replace(/\\([\\[\]<>*#_!])/g,'$1'))
   if(fm.cssclasses?.includes?.('yanshan-web-article')){
    const plain=s=>s.replace(/!\[[^\]]*\]\([^)]+\)/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/^#{1,6}\s+/,'').replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\*([^*]+)\*/g,'$1').replace(/^[-*]\s+/,'• ').replace(/^[|]?[\s:|-]+[|]$/,'')
    paragraphs=paragraphs.map(plain).filter(x=>x.trim())
   }
   out.push({id:'web:'+f.path,path:f.path,name:fm.title||f.basename,url,meta,chapters:[['正文',paragraphs]]})
  }catch{}
 }
 return out
}
async function image34(v,n,exact){
 if(typeof n!=='string'||!n||n.length>550)return ''
 let name=n
 try{name=decodeURIComponent(n)}catch{}
 name=name.replace(/\\/g,'/').split(/[?#|]/)[0].split('/').pop().trim()
 if(!/\.(?:png|jpe?g|gif|webp|bmp|avif)$/i.test(name))return ''
 let file=exact
 if(!file)for(let dir of ['题库图片/题目图/','题库图片/公式图/','题库图片/',''])if(file=v.getAbstractFileByPath(dir+name))break
 if(!file){let matches=v.getFiles().filter(x=>x.name.normalize().toLowerCase()===name.normalize().toLowerCase());if(matches.length===1)file=matches[0]}
 if(!file)return ''
 let buf=await v.readBinary(file)
 let encoded
 if(typeof arrayBufferToBase64==='function')encoded=arrayBufferToBase64(buf)
 else{let bytes=new Uint8Array(buf),s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));encoded=btoa(s)}
 return 'data:image/'+name.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')+';base64,'+encoded
}

function appendDef34(raw,text){
 let s=String(text||'').replace(/\s+/g,' ').trim()
 if(!s)return raw
 if(s.length>5000)throw Error('释义过长，请分段补充')
 if(!/^## 释义\r?$/m.test(raw))return raw.trimEnd()+'\n\n## 释义\n'+s+'\n'
 return raw.replace(/(^## 释义\r?\n?)([\s\S]*?)(?=^## |(?![\s\S]))/m,(all,h,body)=>{
  if(body.trim().split(/\r?\n/).includes(s))return all
  return '## 释义\n'+(body.trim()?body.trimEnd()+'\n':'')+s+'\n\n'
 })
}

const ios59=!!Platform?.isIosApp,win59=!Platform?.isMobile&&typeof process!=='undefined'&&process.platform==='win32'
const TYPE='yanshan-reading-lab'
const meetingFile33='资料馆/中共重要会议词条集.md'
function seeds33(){
 let names=['中共一大','中共二大','中共三大','中共四大','中共五大','中共六大','中共七大','中共八大','中共九大','中共十大','中共十一大','中共十二大','中共十三大','中共十四大','中共十五大','中共十六大','中共十七大','中共十八大','中共十九大','中共二十大']
 let list=names.map(n=>n+' | 党的'+n.slice(2)+' | 中国共产党第'+n.slice(2,-1)+'次全国代表大会'+(names.indexOf(n)>=13?' | '+n.slice(2):''))
 for(let n of names.slice(5))for(let k of '一二三四五六七')if(n!=='中共二十大'||'一二三四'.includes(k))list.push(n.slice(2,-1)+'届'+k+'中全会 | 第'+n.slice(2,-1)+'届中央委员会第'+k+'次全体会议')
 return '# 中共重要会议词条集\n\n每行一个会议，用竖线分隔别名。保存后，在资料馆点刷新汇总。\n\n'+[...list,'八七会议','古田会议','遵义会议','瓦窑堡会议','洛川会议','中共七届二中全会（西柏坡会议） | 西柏坡会议','中央经济工作会议','中央农村工作会议','中央政治局会议','中央全面深化改革委员会会议','全国宣传思想文化工作会议','中央外事工作会议','中央金融工作会议'].map(x=>'- '+x).join('\n')
}
async function terms33(v){
 if(!v.getAbstractFileByPath('资料馆'))await v.createFolder('资料馆')
 return v.getAbstractFileByPath(meetingFile33)||await v.create(meetingFile33,seeds33())
}
async function scan33(v,articles,progress,trial=null){
 const file=trial?v.getAbstractFileByPath(meetingFile33):await terms33(v),terms=[],rows=[],seen=new Set(),files=v.getMarkdownFiles(),history=[],meetings=[],entries=[]
 function term(kind,name,aliases=[]){
  if(!name)return
  const keys=[...new Set([name,...aliases].map(s=>String(s).trim()).filter(s=>s.length>=2))]
  if(!keys.length)return
  terms.push({kind,name,keys});(kind===1?meetings:history).push(name)
 }
 for(let line of (file?await v.read(file):seeds33()).split(/\r?\n/)){
  if(!/^\s*[-*]\s+/.test(line))continue
  let [n,...a]=line.replace(/^\s*[-*]\s+/,'').replace(/\[\[|\]\]/g,'').split(/[|｜]/).map(s=>s.trim());term(1,n,a)
 }
 for(let f of files.filter(x=>/^考公词典\/(?:.*\/)?(?:历史|历史事件|中国历史|中共重要会议|党的重要会议|重要会议)\//.test(x.path))){
  let raw=await v.cachedRead(f),fm=FM(raw)||{},aliases=fm.aliases||fm.alias||[]
  if(!f.path.includes('重要会议/'))entries.push({name:String(fm.title||f.basename),path:f.path})
  let block=raw.match(/^aliases:\s*\r?\n((?:[ \t]*- .+(?:\r?\n|$))+)/m)
  if(block)aliases=block[1].trim().split(/\r?\n/).map(x=>x.replace(/^\s*- /,'').replace(/^["']|["']$/g,''))
  term(/重要会议\//.test(f.path)?1:2,String(fm.title||f.basename),[f.basename,...(Array.isArray(aliases)?aliases:String(aliases).split(/[,，、]/))])
 }
 const byFirst=new Map()
 for(let t of terms)for(let k of t.keys){if(!byFirst.has(k[0]))byFirst.set(k[0],[]);byFirst.get(k[0]).push([k,t])}
 function extract(body,path,title,part,why=false){
  for(let sentence of body.replace(/<br\s*\/?>/gi,'\n').split(/(?<=[。！？])(?=[^”’])|\n+/)){
   let s=sentence.trim();if(!s)continue
   let matches=new Map()
   for(let i=0;i<s.length;i++)for(let [k,t] of byFirst.get(s[i])||[]){
    if(!s.startsWith(k,i)||/[十一二三四五六七八九]/.test(s[i-1]||'')&&/^[十一二三四五六七八九]/.test(k))continue
    if(!matches.has(t.name))matches.set(t.name,{...t,i})
   }
   let ms=[...matches.values()].filter(t=>t.kind===1)
   function push(kind,name,i){
    let start=Math.max(0,i-100),text=(start?'…':'')+s.slice(start,i+240)+(s.length>i+240?'…':'')
    let key=JSON.stringify([kind,name,path,part,text]);if(seen.has(key))return;seen.add(key)
    let dates=[...s.matchAll(/(1\d{3}|20\d\d)年(?:\s*(1[0-2]|0?[1-9])月(?:\s*(3[01]|[12]\d|0?[1-9])日)?)?/g)]
    let d=dates.length===1&&!s.includes('公元前')?dates[0]:null
    rows.push({kind,name,path,title,part,text,date:d?.[0]||'',sort:d?+d[1]*10000+(+d[2]||0)*100+(+d[3]||0):99999999})
   }
   for(let t of matches.values())push(t.kind,t.name,t.i)
   if(why&&s.includes('习近平')&&/习近平.{0,90}(?:指出|强调|提出|表示|说|要求|讲话|阐述|谈到|认为|寄语|阐明|明确|：“)/.test(s))push(0,ms.length===1?ms[0].name:'会议待考',s.indexOf('习近平'))
  }
 }
 if(trial){extract(trial.text,'','试匹配','原文',true);return {rows,terms}}
 let docs=files.filter(f=>f.path!==meetingFile33&&!f.path.startsWith('考公词典/'))
 for(let i=0;i<docs.length;i+=12){
  await Promise.all(docs.slice(i,i+12).map(async f=>{
   let raw=await v.cachedRead(f),body=raw.split(recMark)[0].replace(/^---\r?\n[\s\S]*?\n---\s*/,'')
   if(/^题库\//.test(f.path)||/^(?:entity_type|note_type|type):\s*["']?question\b/m.test(raw)){
    let why=body.split(/^##[ \t]+(?:官方)?解析[ \t]*\r?$/m)[1]?.split(/^## /m)[0]||body.split(/^\?\s*$/m)[1]?.split(/^## /m)[0]||''
    let title=body.match(/^# (.+)/m)?.[1]||f.basename
    extract(body.split(/^\?\s*$|^## (?:官方)?解析\s*$/m)[0].replace(/^# .+$/gm,''),f.path,title,'题面 · 含干扰项')
    extract(why.replace(/\*\*/g,''),f.path,title,'解析',true)
   }else extract(body,f.path,f.basename,'原文',true)
  }))
  if(i%240===0){progress(i,docs.length);await new Promise(r=>setTimeout(r,0))}
 }
 for(let x of articles)extract(x.body,'@'+x.id,x.name,'圈读原文',true)
 rows.sort((a,b)=>a.sort-b.sort||a.name.localeCompare(b.name,'zh')||a.path.localeCompare(b.path))
 return {rows,history,meetings,entries,at:Date.now(),total:docs.length+articles.length}
}

const trimRefs=text=>text.replace(/\n?<!-- ys:refs -->[\s\S]*?<!-- \/ys:refs -->\n?/g,'\n')
const FM=s=>parseYaml(s.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1]||'{}')
const clean=s=>String(s).replace(/[\r\n]+/g,' ').replaceAll('<!--','‹!–')
const recMark='\n<!-- ys:reading -->'
function unpack(s){
 let j=s.indexOf(recMark)
 if(j<0)return null
 let match=s.slice(j).match(/\n~~~json\n(.*?)\n~~~\n<!-- \/ys:reading -->/s)
 if(!match)throw Error('记录区不完整，已停止读取')
 return JSON.parse(match[1])
}
function questionBody(text,v){
 let block=recMark+'\n## 砚山精读\n\n[['+v.template.slice(0,-3)+']]\n\n'+v.summary.map(clean).join('\n\n')+'\n\n~~~json\n'+JSON.stringify(v.record)+'\n~~~\n<!-- /ys:reading -->'
 let s=text??v.base
 if(s.includes(recMark)){unpack(s);return s.replace(/\n<!-- ys:reading -->[\s\S]*?\n<!-- \/ys:reading -->/,()=>block)}
 return s.trimEnd()+'\n'+block+'\n'
}
function prepareTemplate(raw,refs){
 let lines=trimRefs(raw).replace(/\r/g,'').split('\n'),result=[],chapter='',fence=false
 let byChapter=new Map()
 for(let x of refs){if(!byChapter.has(x.chapter))byChapter.set(x.chapter,[]);byChapter.get(x.chapter).push(x)}
 function flush(marker){
 let a=byChapter.get(chapter)||[],matched=marker?a.filter(x=>x.label===marker):a
 if(!matched.length)return
 byChapter.set(chapter,a.filter(x=>!matched.includes(x)))
 result.push('<!-- ys:refs -->',...[...new Map(matched.map(z=>[JSON.stringify([z.target,z.pos,z.label,z.txt]),z])).values()].map(x=>'> [['+x.target+'|'+clean(x.title)+' · '+x.pos+']]　'+clean(x.label)+'　'+clean(x.txt).replaceAll('[[','［［').replaceAll(']]','］］')),'<!-- /ys:refs -->')
 }
 for(let line of lines){
 if(/^(\x60{3,}|~{3,})/.test(line))fence=!fence
 if(!fence&&/^# /.test(line)){flush();chapter=line.slice(2).trim()}
 result.push(line)
 if(!fence&&line.startsWith('- ')){let val=line.slice(2).trim();flush(val.match(/^\*\*(.+?)\*\*/)?.[1]||val.replaceAll('**',''))}
 }
 flush()
 for(let [h,a] of byChapter)if(a.length){chapter=h;result.push('','# '+h,'');flush()}
 return result.join('\n')
}
async function applyBatch(v,changes){
 const done=[]
 async function verify(p,expected){let f=v.getAbstractFileByPath(p);if((f?await v.read(f):null)!==expected)throw Error('笔记已变化，未覆盖：'+p)}
 for(let c of changes)await verify(c.path,c.old)
 try{
 for(let c of changes){
 let file=v.getAbstractFileByPath(c.path)
 if(c.old===null){let folder=c.path.split('/').slice(0,-1).join('/');if(!v.getAbstractFileByPath(folder))await v.createFolder(folder);await v.create(c.path,c.next)}
 else await v.process(file,current=>{if(current!==c.old)throw Error('保存冲突：'+c.path);return c.next})
 done.push(c)
 }
 }catch(err){
 const failed=[]
 for(let c of done.reverse())try{await verify(c.path,c.next);let file=v.getAbstractFileByPath(c.path);if(c.old===null)await v.trash(file,false);else await v.process(file,s=>{if(s!==c.next)throw Error();return c.old})}catch{failed.push(c.path)}
 throw Error(err.message+(failed.length?'；以下文件需要手动恢复：'+failed.join('、'):'；已撤回本批已写入的内容'))
 }
}
const ROOT='考公词典/',keys=['释义','使用与辨析','例句','易混词','真题出处','我的理解'],props=['def','focus','eg','near','refs','note']
function lexPath(x){return ROOT+x.folder+'/'+x.name+'.md'}
function valid(s){return typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=70&&!/[\\/:*?"<>|#^[\]\r\n]/.test(s)&&!s.endsWith('.')&&!s.startsWith('.')}
function checkFolder(f){if(!f.split('/').every(valid))throw Error('目录名称无效')}
function webUrl(s){
 try{let u=new URL(s);if(!/^https?:$/.test(u.protocol)||u.username||u.password)return ''
 return u.href.replace(/\(/g,'%28').replace(/\)/g,'%29')}catch{return ''}
}
function webRead(raw){
 let body=raw.replace(/\r/g,'').split(/^## /m).find(s=>s.startsWith('网络资料\n'))||''
 return Array.from(body.matchAll(/^- \[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\) · (\d{4}-\d\d-\d\d)(?:\n  > (.*))?/gm),m=>({title:m[1],url:webUrl(m[2]),date:m[3],text:m[4]||''})).filter(x=>x.url)
}
function webAdd(raw,items){
 let seen=webRead(raw),extra=''
 for(let x of items||[]){
 if(!webUrl(x.url)||seen.some(y=>y.url===x.url&&y.text===x.text))continue
 extra+='- ['+x.title+']('+webUrl(x.url)+') · '+x.date+'\n'+(x.text?'  > '+x.text+'\n':'');seen.push(x)
 }
 if(!extra)return raw
 if(!/^## 网络资料\r?$/m.test(raw))return raw.trimEnd()+'\n\n## 网络资料\n'+extra
 return raw.replace(/^## 网络资料\r?$/m,()=> '## 网络资料\n'+extra.trimEnd())
}

function lexRead(raw,p){
 let m=FM(raw),x={id:m.id,name:p.split('/').pop().slice(0,-3),folder:p.slice(ROOT.length,p.lastIndexOf('/')),review:!!m.review_enabled,refs:[]}
 if(m.type!=='lexicon'||!/^lex-[\w-]+$/.test(x.id))return null
 let parts=raw.replace(/\r/g,'').split(/^## /m)
 for(let [i,k] of keys.entries()){
 let val=(parts.find(a=>a.startsWith(k+'\n'))||'').slice(k.length+1).trim()
 if(i===3)val=val.split('\n').map(y=>y.replace(/^- /,'').replace(/\[\[([^|\]]+\|)?([^\]]+)\]\]/g,'$2')).filter(Boolean).join('、')
 if(i===4){
 for(let row of val.split('\n')){let match=row.match(/第\s*(\d+)\s*题\s*·\s*(选项\s*[A-D]|题干|问题)/)
 if(match){let j=match[2]==='问题'?-2:match[2]==='题干'?-1:'ABCD'.indexOf(match[2].slice(-1));x.refs.push({path:row.match(/\[\[([^|#\]]+)/)?.[1]+'.md',title:row.split('|')[1]?.split(' · 第')[0],n:+match[1],j,paper:row.includes('示例卷')?0:1,quote:row.split(']]').pop().trim()})}}
 }else x[props[i]]=val
 }
 x.groups=raw.split(/\r?\n/).filter(l=>/^- (.+?) · 第 \d+ 题 · 第 \d+ 空 ｜ /.test(l));x.web=webRead(raw);x.hf=Array.isArray(m.hf_groups)?m.hf_groups:[];x.hfOrder=Number(m.hf_order)||0;x.hfSources=m.hf_sources||[];return x
}
function lexWrite(old,fresh){
 if(!old)return fresh
 let out=old.replace(/\r/g,''),src=fresh.split(/^## /m)
 let a=lexRead(old,'考公词典/临时/临时.md'),b=lexRead(fresh,'考公词典/临时/临时.md')
 if(a.review!==b.review)out=/^review_enabled:.*$/m.test(out)?out.replace(/^review_enabled:.*$/m,'review_enabled: '+b.review):out.replace('\n---\n','\nreview_enabled: '+b.review+'\n---\n')
 for(let [i,k] of keys.entries()){
 if(JSON.stringify(a[props[i]])===JSON.stringify(b[props[i]]))continue
 let pieces=out.split(/^## /m),j=pieces.findIndex(x=>x.startsWith(k+'\n')),newPart=src.find(x=>x.startsWith(k+'\n'))
 if(!newPart)throw Error('缺少章节 '+k)
 if(i===4&&j>=0){let lines=newPart.split('\n').filter(y=>y.startsWith('- '));newPart=pieces[j].trimEnd()+'\n'+lines.filter(y=>!pieces[j].includes(y.split(']]')[0])).join('\n')+'\n\n'}
 if(j<0)pieces.push(newPart);else pieces[j]=newPart.trimEnd()+'\n\n'
 out=pieces.join('## ')
 }
 return webAdd(out,b.web)
}

function clean27(t){return String(t??'').replace(/[“”"「」『』]/g,'').trim()}
function span27(t){
 let raw=t.replace(/^[\s“”"「」『』]+|[\s“”"「」『』]+$/g,'')
 return {t:clean27(raw),len:raw.length,offset:t.indexOf(raw)}
}
function shape27(p){
 let x=p.map(v=>v[0]),y=p.map(v=>v[1]),w=Math.max(...x)-Math.min(...x),h=Math.max(...y)-Math.min(...y),turns=0,d=0,start=x[0],edge=start
 for(let u of x){
 if(!d){if(Math.abs(u-start)>6){d=Math.sign(u-start);edge=u}continue}
 if((u-edge)*d>0)edge=u
 else if(Math.abs(u-edge)>Math.max(7,w*.2)){turns++;d=-d;edge=u}
 }
 let dx=Math.abs(x.at(-1)-x[0]),dy=Math.abs(y.at(-1)-y[0])
 if(w>12&&turns>=2)return 'erase'
 if(w>=10&&h>=10&&dx<Math.max(11,w*.44)&&dy<Math.max(10,h*.6))return 'circle'
 if(w>18&&h<13&&turns===1&&dx<w*.38)return 'double'
 return ''
}
function same27(old,tag,a,z){
 return old?.tag===tag&&performance.now()-old.now<1650&&Math.max(a,old.a)<Math.min(z,old.z)&&Math.abs(a-old.a)<=2&&Math.abs(z-old.z)<=2
}

async function collect23(v,dir,init,items,article=false){
 if(!Array.isArray(items)||!items.length||items.length>500)throw Error('每次可收录 1 至 500 处')
 let snap=await snapshot(v),prefs=dir+'/collection.json',pref=await v.adapter.exists(prefs)?JSON.parse(await v.adapter.read(prefs)):{}
 let entries=new Map(snap.state.entries.map(x=>[x.name,x])),changes=new Map(),saved=[]
 for(let item of items){
 let {path,j,a,t}=item,k=init.paths.q.findIndex(g=>g.includes(path)),i=k<0?-1:init.paths.q[k].indexOf(path),row=init.banks[k]?.[i];t=clean27(t)
 if(article){j=-1;a=0;row=[null,t];if(typeof item.title!=='string'||!item.title.trim())throw Error('缺少文章标题')}else  if(!row||!v.getAbstractFileByPath(path))throw Error('原题已移除，请核查待审词')
 let quote=j===-1?row[1]:j===-2?row[2]:row[3][j]
 if(!Number.isInteger(j)||!Number.isInteger(a)||a<0||typeof quote!=='string'||!valid(t)||t.length>60||clean27(quote.slice(a,a+(article?t.length:item.len||t.length)))!==t||/[\r\n]/.test(t))throw Error(article?'请检查待审词「'+t+'」，限 1–60 字并避开文件名特殊符号':'请重新圈选第 '+row[8]+' 题的词语')
 let x=entries.get(t)
 if(!x){
 let folder=item.folder||pref.folder||'00 收件箱'
 if(!snap.state.folders.includes(folder))throw Error('收词目录不存在，请在收词设置里重新选择')
 checkFolder(folder)
 let id;do{id='lex-'+String(snap.state.next++).padStart(4,'0')}while(snap.known.has(id))
 x={id,name:t,folder,review:item.review??(pref.review!==false)};entries.set(t,x)
 }
 let before=snap.known.get(x.id),target=before?.path||lexPath(x)
 let c=changes.get(target)
 if(!c){
 let raw=before?.raw??['---','type: lexicon','id: '+x.id,'title: '+JSON.stringify(t),'review_enabled: '+!!x.review,'---','# '+t,'',...keys.flatMap(h=>['## '+h,h==='释义'?String(item.def||'').replace(/\r?\n/g,' '):'',''])].join('\n')
 c={path:target,old:before?.raw??null,next:raw};changes.set(target,c)
 }
 if(item.def)c.next=appendDef34(c.next,item.def)
 let where=j===-1?'题干':j===-2?'问题':'选项'+'ABCD'[j]
 let line=article?'':'- [['+path.slice(0,-3)+'|'+init.papers[k].title+' · 第 '+row[8]+' 题 · '+where+']]　'+quote.replace(/\r?\n/g,' ')
 if(article)line='- 圈读 · '+clean(item.title).replace(/[\[\]]/g,'')+' · '+t
 if(!/^## 真题出处\r?$/m.test(c.next))c.next=c.next.trimEnd()+'\n\n## 真题出处\n'
 if(!c.next.includes(article?line:line.split(']]')[0]+']]'))c.next=c.next.replace(/^## 真题出处\r?$/m,h=>h.trimEnd()+'\n'+line)
 if(item.web?.length)c.next=webAdd(c.next,item.web);if(!valid(t)||lexRead(c.next,target)?.id!==x.id)throw Error("词条格式异常，未写入")
 saved.push({path,j,a,t,id:x.id,len:item.len||t.length})
 }
 let writes=[...changes.values()].filter(c=>c.old!==c.next)
 if(writes.length){
 await v.adapter.write(dir+'/collection-backup-'+Date.now()+'.json',JSON.stringify(writes))
 await applyBatch(v,writes)
 }
 for(let c of changes.values()){
 let doc=v.getAbstractFileByPath(c.path)
 if(!doc)throw Error('未找到写入的词条，已保留待审')
 let raw=await v.read(doc)
 if(raw!==c.next||!lexRead(raw,c.path))throw Error('词条回读不一致，已保留待审')
 }
 return saved
}

async function snapshot(v){
 let state={entries:[],folders:[],next:1},known=new Map()
 let files=v.getAllLoadedFiles().filter(f=>f.path.startsWith(ROOT)).sort((a,b)=>a.path.localeCompare(b.path,'zh-CN'))
 let docs=files.filter(f=>f.extension==='md'),raws=new Map()
 for(let i=0;i<docs.length;i+=16)await Promise.all(docs.slice(i,i+16).map(async f=>raws.set(f.path,await (v.cachedRead?v.cachedRead(f):v.read(f)))))
 for(let f of files){
 if(f.children){state.folders.push(f.path.slice(ROOT.length));continue}
 if(f.extension!=='md')continue
 let raw=raws.get(f.path),x=lexRead(raw,f.path)
 if(!x)continue
 if(known.has(x.id))throw Error('词条 ID 重复：'+x.id)
 state.entries.push(x);known.set(x.id,{raw,path:f.path});state.next=Math.max(state.next,(Number(x.id.slice(4))||0)+1)
 }
 return {state,known}
}
const legacyId58=n=>["P-HN-2023-3b012ef0b6-01-001","P-HN-2023-3b012ef0b6-01-002","P-HN-2023-3b012ef0b6-01-003","P-HN-2023-3b012ef0b6-01-004","P-HN-2023-3b012ef0b6-01-005","P-HN-2023-3b012ef0b6-01-006","P-HN-2023-3b012ef0b6-01-007","P-HN-2023-3b012ef0b6-02-001","P-HN-2023-3b012ef0b6-02-002","P-HN-2023-3b012ef0b6-02-003","P-HN-2023-3b012ef0b6-02-004","P-HN-2023-3b012ef0b6-02-005","P-HN-2023-3b012ef0b6-02-006","P-HN-2023-3b012ef0b6-02-007","P-HN-2023-3b012ef0b6-02-008","P-HN-2023-3b012ef0b6-02-009","P-HN-2023-3b012ef0b6-02-010","P-HN-2023-3b012ef0b6-02-011","P-HN-2023-3b012ef0b6-02-012","P-HN-2023-3b012ef0b6-02-013","P-HN-2023-3b012ef0b6-03-001","P-HN-2023-3b012ef0b6-03-002","P-HN-2023-3b012ef0b6-03-003","P-HN-2023-3b012ef0b6-03-004","P-HN-2023-3b012ef0b6-03-005","P-HN-2023-3b012ef0b6-03-006","P-HN-2023-3b012ef0b6-03-007","P-HN-2023-3b012ef0b6-03-008","P-HN-2023-3b012ef0b6-03-009","P-HN-2023-3b012ef0b6-03-010","P-HN-2023-3b012ef0b6-03-011","P-HN-2023-3b012ef0b6-03-012","P-HN-2023-3b012ef0b6-03-013","P-HN-2023-3b012ef0b6-03-014","P-HN-2023-3b012ef0b6-03-015","P-HN-2023-3b012ef0b6-03-016","P-HN-2023-3b012ef0b6-03-017","P-HN-2023-3b012ef0b6-03-018","P-HN-2023-3b012ef0b6-03-019","P-HN-2023-3b012ef0b6-03-020","P-HN-2023-3b012ef0b6-03-021","P-HN-2023-3b012ef0b6-03-022","P-HN-2023-3b012ef0b6-03-023","P-HN-2023-3b012ef0b6-03-024","P-HN-2023-3b012ef0b6-03-025","P-HN-2023-3b012ef0b6-03-026","P-HN-2023-3b012ef0b6-03-027","P-HN-2023-3b012ef0b6-03-028","P-HN-2023-3b012ef0b6-03-029","P-HN-2023-3b012ef0b6-03-030","P-HN-2023-3b012ef0b6-03-031","P-HN-2023-3b012ef0b6-03-032","P-HN-2023-3b012ef0b6-03-033","P-HN-2023-3b012ef0b6-03-034","P-HN-2023-3b012ef0b6-03-035","P-HN-2023-3b012ef0b6-04-001","P-HN-2023-3b012ef0b6-04-002","P-HN-2023-3b012ef0b6-04-003","P-HN-2023-3b012ef0b6-04-004","P-HN-2023-3b012ef0b6-04-005","P-HN-2023-3b012ef0b6-04-006","P-HN-2023-3b012ef0b6-04-007","P-HN-2023-3b012ef0b6-04-008","P-HN-2023-3b012ef0b6-04-009","P-HN-2023-3b012ef0b6-04-010","P-HN-2023-3b012ef0b6-05-001","P-HN-2023-3b012ef0b6-05-002","P-HN-2023-3b012ef0b6-05-003","P-HN-2023-3b012ef0b6-05-004","P-HN-2023-3b012ef0b6-05-005","P-HN-2023-3b012ef0b6-05-006","P-HN-2023-3b012ef0b6-05-007","P-HN-2023-3b012ef0b6-05-008","P-HN-2023-3b012ef0b6-05-009","P-HN-2023-3b012ef0b6-05-010","P-HN-2023-3b012ef0b6-05-011","P-HN-2023-3b012ef0b6-05-012","P-HN-2023-3b012ef0b6-05-013","P-HN-2023-3b012ef0b6-05-014","P-HN-2023-3b012ef0b6-05-015","P-HN-2023-3b012ef0b6-05-016","P-HN-2023-3b012ef0b6-05-017","P-HN-2023-3b012ef0b6-05-018","P-HN-2023-3b012ef0b6-05-019","P-HN-2023-3b012ef0b6-05-020","P-HN-2023-3b012ef0b6-05-021","P-HN-2023-3b012ef0b6-05-022","P-HN-2023-3b012ef0b6-05-023","P-HN-2023-3b012ef0b6-05-024","P-HN-2023-3b012ef0b6-05-025","P-HN-2023-3b012ef0b6-05-026","P-HN-2023-3b012ef0b6-05-027","P-HN-2023-3b012ef0b6-05-028","P-HN-2023-3b012ef0b6-05-029","P-HN-2023-3b012ef0b6-05-030","P-HN-2023-3b012ef0b6-05-031","P-HN-2023-3b012ef0b6-05-032","P-HN-2023-3b012ef0b6-05-033","P-HN-2023-3b012ef0b6-05-034","P-HN-2023-3b012ef0b6-05-035","P-HN-2023-3b012ef0b6-05-036","P-HN-2023-3b012ef0b6-05-037","P-HN-2023-3b012ef0b6-05-038","P-HN-2023-3b012ef0b6-05-039","P-HN-2023-3b012ef0b6-05-040","P-HN-2023-3b012ef0b6-06-001","P-HN-2023-3b012ef0b6-06-002","P-HN-2023-3b012ef0b6-06-003","P-HN-2023-3b012ef0b6-06-004","P-HN-2023-3b012ef0b6-06-005","P-HN-2023-3b012ef0b6-06-006","P-HN-2023-3b012ef0b6-06-007","P-HN-2023-3b012ef0b6-06-008","P-HN-2023-3b012ef0b6-06-009","P-HN-2023-3b012ef0b6-06-010","P-HN-2023-3b012ef0b6-06-011","P-HN-2023-3b012ef0b6-06-012","P-HN-2023-3b012ef0b6-06-013","P-HN-2023-3b012ef0b6-06-014","P-HN-2023-3b012ef0b6-06-015"][n-1]

async function erase26(v,dir,id,word,keep,expected){
 const snap=await snapshot(v),before=snap.known.get(id)
 if(!before)throw Error('词条已移动或删除，请刷新词典')
 const {path,raw}=before,f=v.getAbstractFileByPath(path)
 if(!f||!path.startsWith(ROOT)||expected&&(expected.path!==path||expected.raw!==raw))throw Error('词条已更新，请刷新后再操作')
 if(word){
 if(keep)return
 let pos=word.j===-1?'题干':word.j===-2?'问题':'选项'+'ABCD'[word.j]
 if(!word.path?.endsWith('.md')||lexRead(raw,path).name!==word.t)throw Error('出处与当前词条不符')
 let section='',changed=false
 const next=raw.split('\n').filter(line=>{
 if(line.startsWith('## '))section=line.slice(3).trim()
 if(section!=='真题出处'||!line.startsWith('- [['+word.path.slice(0,-3)+'|'))return true
 if(!line.split(']]')[0].replace(/\s/g,'').endsWith('·'+pos))return true
 changed=true;return false
 }).join('\n')
 if(changed){await v.adapter.write(dir+'/last-lexicon-backup.json',JSON.stringify(before));await applyBatch(v,[{path,old:raw,next}])}
 }else{
 if(!expected||await v.read(f)!==raw)throw Error('内容有变化，请先刷新词典')
 await v.adapter.write(dir+'/deleted-'+Date.now()+'-'+id+'.json',JSON.stringify(before))
 await v.trash(f,false)
 }
}

function attachLex(view,frame,root,v,dir,respond,map,known,init){
 let thisWords23=init.saved.words23||[];view.remember23=words=>thisWords23=words;let lex=null,last=null,active=false,inline=false;const prefs=dir+'/collection.json'
 function back(){if(lex&&inline&&view.stage23!=null)respond({kind:"reviewBack32"});lex?.remove();lex=null;frame.style.display='block';active=false}
 async function open(payload,focus){
 let html=await v.adapter.read(dir+'/dictionary.html'),snap=await snapshot(v)
 inline=!!payload;let pref=await v.adapter.exists(prefs)?JSON.parse(await v.adapter.read(prefs)):{};last=snap;view.stage23=payload?.stage23;lex?.remove();lex=root.ownerDocument.createElement('iframe');lex.setAttribute('sandbox','allow-scripts allow-downloads');lex.title='考公词典'
 let qs={},paths={q:[[],[]]}
 let k=init.papers.findIndex(x=>x.key==='P-HN-2023-3b012ef0b6')
 if(k>=0)init.banks[k].forEach((row,i)=>{qs[row[8]]=row;paths.q[1][row[8]-1]=map.q[k][i]})
 lex.srcdoc=html.replace('/*LEX_INIT*/',()=>JSON.stringify({state:snap.state,payload,pref,focus,art:"<svg class=\"art\" viewBox=\"0 0 430 175\" preserveAspectRatio=\"none\"><defs><linearGradient id=\"mist\"><stop stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#fff\"/></linearGradient><mask id=\"fade\"><rect width=\"430\" height=\"175\" fill=\"url(#mist)\"/></mask></defs><circle cx=\"315\" cy=\"52\" r=\"19\" fill=\"#cc744f\" opacity=\".76\"/><g mask=\"url(#fade)\"><polygon points=\"0,200 0,137.2 2,139.5128070233842 4,141.6689460176793 6,143.54644494748248 8,145.08427675070985 10,146.2937816184152 12,147.25251140642422 14,148.08204635874722 16,148.91525542534566 18,149.86105234759492 20,150.97530854014605 22,152.24507162794652 24,153.5899756220146 26,154.8805140982334 28,155.96871336652458 30,156.72370082709813 32,157.06345934798685 34,156.97498653843675 36,156.5179111212516 38,155.81066362343762 40,155.00256503799096 42,154.23864047095057 44,153.62574209436127 46,153.2082418921476 48,152.95920904682436 50,152.78919370060856 52,152.5704269438212 54,152.17047194365173 56,151.48704735891047 58,150.47545806330257 60,149.16187974204803 62,147.63920956159342 64,146.04646627640332 66,144.5367540356669 68,143.24160780860336 70,142.24042824756737 72,141.5424719901859 74,141.08579381812123 76,140.75339119314611 78,140.40259445309184 80,139.90050736385865 82,139.15682562644244 84,138.146006898998 86,136.91337669096885 88,135.56369084499647 90,134.23497343419913 92,133.06405639954016 94,132.15228086395686 96,131.53978186950366 98,131.19467763462535 100,131.0198356374496 102,130.87558426427032 104,130.61283410874927 106,130.10852329681688 108,129.29473074568253 110,128.17434976272986 112,126.81950278069371 114,125.35310125639842 116,123.91807889969058 118,122.64184177747006 120,121.60464724839557 122,120.81965912063706 124,120.22956510485143 126,119.72058516197527 128,119.15043917918864 130,118.38342262602625 132,117.32399676159352 134,115.94066213101614 136,114.27426185060969 138,112.42867238637191 140,110.54615106321023 142,108.77336578073852 144,107.22641368099377 146,105.96338325614337 148,104.9711679142204 150,104.16975038314006 152,103.43290062842675 154,102.6202122322116 156,101.6126270658181 158,100.34274498599478 160,98.81249302101432 162,97.09382421150241 164,95.31227195880695 166,93.61738391994427 168,92.1472722820557 170,90.99595802498614 172,90.19150277100424 174,89.69028048773876 176,89.38878934475649 178,89.15010901285154 180,88.8385222222135 182,88.35381957766185 184,87.65688312076136 186,86.78027823746646 188,85.82125277213079 190,84.91884830525828 192,84.22071724775248 194,83.84775865895001 196,83.86521875672442 198,84.26731849093821 200,84.97915806113087 202,85.87541792965709 204,86.81126348053596 206,87.65787289068157 208,88.33387650077053 210,88.82499798844523 212,89.18707763375609 214,89.53172835204701 216,89.9981293671459 218,90.71785880884667 220,91.78137355121616 222,93.21434428020451 224,94.96964405565484 226,96.93695944224041 228,98.96768208322804 230,100.90900084543073 232,102.63886543318552 234,104.09328227128003 236,105.27928385794819 238,106.27042323008133 240,107.1859261167327 242,108.15863659794678 244,109.29963744308478 246,110.66824156670731 248,112.25473656429206 250,113.98014187274397 252,115.71307219803467 254,117.2996114138736 256,118.59891388509199 258,119.51584547316742 260,120.02269828573004 262,120.16468485414234 264,120.04788480853281 266,119.81260897580476 268,119.59871142870051 270,119.51134645898944 272,119.59555336758325 274,119.82588538141684 276,120.11361047139991 278,120.32970453627934 280,120.33798600943955 282,120.03025338873258 284,119.35479261326664 286,118.33124078817619 288,117.04813003480935 290,115.64367320329504 292,114.27445428125436 294,113.079646517228 296,112.14947582279964 298,111.50560795571347 300,111.09821971692152 302,110.82043139798861 304,110.53652962367322 306,110.11703658700718 308,109.47200928005738 310,108.57439007612386 312,107.46767066337146 314,106.25597722360885 316,105.07899418910198 318,104.07786169291865 320,103.36039760654148 322,102.9741662257123 324,102.89400020730321 326,103.0270491430297 328,103.23414213470149 330,103.36226218412466 332,103.28021382442356 334,102.9087871886872 336,102.23807210989527 338,101.3277241963863 340,100.29016026509734 342,99.26084072316 344,98.36295799657125 346,97.67521887005977 348,97.21064952296065 350,96.9116510046301 352,96.66255124581922 354,96.31661235495835 356,95.73090866318482 358,94.80055935910814 360,93.48395261053986 362,91.81279842654924 364,89.88455654392264 366,87.83909532821839 368,85.82529299591556 370,83.96574957418991 372,82.32823542814447 374,80.91084800137517 376,79.64448771948787 378,78.41201968746418 380,77.07939909193676 382,75.53110621251761 384,73.7011795505883 386,71.59221171472127 388,69.27761889970635 390,66.88658973077524 392,64.57536032205995 394,62.49181123128778 396,60.74201863475168 398,59.36691574455805 400,58.334747803720774 402,57.55114025983616 404,56.88429084128235 406,56.199097128787955 408,55.3918474270485 410,54.41696888265224 412,53.29927555852038 414,52.128713357199416 416,51.03888802257188 418,50.174636692118845 420,49.65658952251969 422,49.5514080746951 424,49.85500015461168 426,50.49283620810826 428,51.33730738527555 430,52.237894633781124 430,200\" fill=\"#aac3b6\"/><polygon points=\"0,200 0,179.70253108066078 2,181.37353152448378 4,182.7905681909706 6,183.83749430751223 8,184.45987054801162 10,184.6763161905342 12,184.57227486490908 14,184.27774600963997 16,183.93445433888587 18,183.6605105773578 20,183.5212256293884 22,183.51322821760724 24,183.56577317621753 26,183.5589129745653 28,183.3540706649971 30,182.8295106388003 32,181.9119991774842 34,180.59687477889963 36,178.9515815046126 38,177.1017635368696 40,175.20328548086349 42,173.40698621243132 44,171.82475127144352 46,170.50516485288597 48,169.42465668713857 50,168.4962658598679 52,167.5938316107992 54,166.58564607821882 56,165.36929005549945 58,163.89908657089674 60,162.19941851495864 62,160.3606220499851 64,158.51843858128547 66,156.82203885726213 68,155.3984363183676 70,154.32199662267098 72,153.59650837611662 74,153.15421044238207 76,152.8720252537967 78,152.6010402638123 80,152.2020410665148 82,151.57842259736694 84,150.69845079110232 86,149.6014578850823 88,148.38649094501523 90,147.1862313458597 92,146.13261049550832 94,145.3225807713162 96,144.79246253164283 98,144.50718750892634 100,144.36711020289113 102,144.2307554376065 104,143.94796571144911 106,143.3953623831215 108,142.50546439907825 110,141.2823568963666 112,139.80009053770294 114,138.18421579793502 116,136.58098068947118 118,135.12173591763312 120,133.89125998713993 122,132.90775233030195 124,132.1193813114756 126,131.41821658421992 128,130.66811519495718 130,129.7397111172549 132,128.54391587871655 134,127.05570015499667 136,125.3223039980632 138,123.45383458770456 140,121.5985219301372 142,119.9086591532971 144,118.50553529063276 146,117.45191614639353 148,116.73878231007656 150,116.28954468153773 152,115.98068108283462 154,115.67371971313776 156,115.25071998582263 158,114.64454807374476 160,113.8565221065104 162,112.95709753779875 164,112.06941875982648 166,111.33976109643092 168,110.9020999670011 170,110.84548465635952 172,111.19220998527655 174,111.89213771611097 176,112.83456744033977 178,113.87476156796278 180,114.86864245853717 182,115.70717981769656 184,116.34206288734516 186,116.79638599095824 188,117.15774519465293 190,117.55544989169894 192,118.12744177801 194,118.98503291965714 196,120.18410766814794 198,121.70984959073476 200,123.47874211586935 202,125.35736130193058 204,127.19336678806638 206,128.8511094674097 208,130.24314322108367 210,131.34993015602615 212,132.22291887654765 214,132.9702458138158 216,133.72856395203664 218,134.62789982467683 220,135.75814681506472 222,137.14540259952986 224,138.743948981549 226,140.4458433086523 228,142.10577959560354 230,143.57513986111917 232,144.73690707947102 234,145.5329011688026 236,145.97667994991824 238,146.14895755204896 240,146.17667376747744 242,146.20085117792834 244,146.34112230047145 246,146.66562431909034 248,147.1736445329443 250,147.79527726134555 252,148.40818705450056 254,148.86738361747933 256,149.04072658674926 258,148.84147356992798 260,148.24990661727134 262,147.3187438555761 264,146.16101032758775 266,144.92333385137925 268,143.75119722112476 270,142.7546444104328 272,141.98282424553702 274,141.41358831213952 276,140.96067119817573 278,140.49667373541874 280,139.88619836285392 282,139.02099804498997 284,137.84850547026159 286,136.38672870254487 288,134.72183661019096 290,132.98899523724134 292,131.3411172662381 294,129.9131468034054 296,128.79059616882464 298,127.9900122300106 300,127.45613147745631 302,127.07639998664389 304,126.70928627547268 306,126.21944188879137 308,125.51109213233839 310,124.55147713044086 312,123.37860404025298 314,122.09141717775981 316,120.82480229285153 318,119.71555906993183 320,118.86769177825965 322,118.32553924501741 324,118.06134995857117 326,117.9803749949645 328,117.94226555076986 330,117.79357243231199 332,117.40342858920272 334,116.69371767779404 336,115.65638216940532 338,114.35367300072606 340,112.90131833340433 342,111.438769327598 344,110.09384246797637 346,108.95044686624993 348,108.02732599829969 350,107.27304239771625 352,106.57845227586732 354,105.80362977579362 356,104.81265735493052 358,103.50776722889493 360,101.85447191140362 362,99.89152227404738 364,97.72324059840759 366,95.49608580245233 368,93.36516332803012 370,91.45884926026727 372,89.85015562260435 374,88.54180955307604 376,87.46865830382852 378,86.51676760746501 380,85.55449214292551 382,84.46786472539883 384,83.19159333873438 386,81.72803114163784 388,80.14943065259793 390,78.58288812429325 392,77.18162506376629 394,76.08960255424572 396,75.40810054333528 398,75.1724178288654 400,75.34437565931425 402,75.82244400792048 404,76.46700058638928 406,77.13453342451542 408,77.7124139546955 410,78.14573359320909 412,78.44964549702254 414,78.70420729248885 416,79.03300985838402 418,79.57085145110943 420,80.42840248780854 422,81.66254645845763 424,83.25969545502261 426,85.136204229277 428,87.15582174419654 430,89.1599484777926 430,200\" fill=\"#82a99d\"/><polygon points=\"0,200 0,210.44914638624124 2,210.75687010004322 4,210.79516926063525 6,210.4577975687288 8,209.70012921094673 10,208.55040909100424 12,207.10342034312126 14,205.49812140183084 16,203.88472603542306 18,202.3892806455347 20,201.0844019692699 22,199.9733261030731 24,198.99115682006655 26,198.02298643664693 28,196.9344279876071 30,195.6070555372058 32,193.97004493012395 34,192.02023514779427 36,189.82566356968687 38,187.51167324773192 40,185.23295651726028 42,183.13834240286087 44,181.33691235264354 46,179.87370476700488 48,178.720922915728 50,177.78676749313973 52,176.93970295687654 54,176.04219164153213 56,174.98561566818475 58,173.7178203590539 60,172.25652423662214 62,170.68530616787174 64,169.13315124538568 66,167.74256778487432 68,166.6340913869626 70,165.87588184854954 72,165.46587685333813 74,165.3308967755066 76,165.34294904747824 78,165.3487733442217 80,165.20543031494066 82,164.81325958496242 84,164.13817882416484 86,163.21790660961707 88,162.1506283233285 90,161.06892261068288 92,160.10537361120768 94,159.3583279880039 96,158.86621780573995 98,158.59676988058288 100,158.45377366267508 102,158.29977637652325 104,157.98916972265067 106,157.40358296221288 108,156.48092696304585 110,155.23098249797505 112,153.73371468083673 114,152.12071884700623 116,150.54432749914685 118,149.14192347366426 120,148.00417303051134 122,147.15492812056632 124,146.5476858562552 126,146.07943580586976 128,145.61846560803343 130,145.03927563797194 132,144.2560113669355 134,143.24618418823425 136,142.0588291842961 138,140.80505942925726 140,139.6332878458143 142,138.69514374265776 144,138.1103922768579 146,137.93941265805557 148,138.1699442543592 150,138.72132092076765 152,139.4651369529177 154,140.25727011861093 156,140.97341187532973 158,141.53940154697372 160,141.94893873565144 162,142.26434371148852 164,142.60019098473367 166,143.0938392317426 168,143.8700933317774 170,145.00867485166975 172,146.5224931256283 174,148.35206758195335 176,150.37749985983615 178,152.44509912651205 180,154.40217743349098 182,156.13153205808402 184,157.57720821860502 186,158.75526963666638 188,159.7469736843528 190,160.67605397874863 192,161.67570203543536 194,162.85335892585437 196,164.26196104718792 198,165.88470064192444 200,167.63704936063692 202,169.38556299800763 204,170.9788733147629 206,172.283285473315 208,173.2142685469338 210,173.75612879927723 212,173.96504564727204 214,173.95472083920188 216,173.8681458128035 218,173.84238884343566 220,173.97501085503907 222,174.30031866181793 224,174.7812548988646 226,175.31889491085832 228,175.7772098541409 230,176.01701769177572 232,175.93079468147408 234,175.46980998827473 236,174.65692656250837 238,173.58192194826825 240,172.38046368040605 242,171.20187720238056 244,170.17358960187235 246,169.37094770642557 248,168.79979456130724 250,168.39606582497598 252,168.0425016211351 254,167.59837983096128 256,166.9349894202263 258,165.96815754114778 260,164.67986577656686 262,163.12366232382578 264,161.41254409508278 266,159.6922743501085 268,158.10666685512115 270,156.76333377570685 272,155.70828019851783 274,154.9155613606663 276,154.29452990054455 278,153.7128929106719 280,153.02992695043744 282,152.13171141615314 284,150.95974590005758 286,149.52593657363178 288,147.9102737520137 290,146.2417606211178 292,144.6672540931079 294,143.31583885124277 296,142.2674501255186 298,141.53342163905674 300,141.0537168817423 302,140.71151888289165 304,140.36160560061373 306,139.8655649607761 308,139.1252312715367 310,138.10616260254398 312,136.84541949471065 314,135.44175141308935 316,134.0306069659134 318,132.75010188315295 320,131.70629472785475 322,130.94629169392383 324,130.44578660785567 326,130.1141092630564 328,129.81556942564956 330,129.4018945308601 332,128.74784293202185 334,127.78129655736947 336,126.50048744370605 338,124.97416117144905 340,123.3246558553015 342,121.69805572922627 344,120.22874003071715 346,119.0070167930834 348,118.05777219189855 350,117.33536514418779 352,116.73601528130884 354,116.12464511343158 356,115.36959393717184 358,114.37668940798032 360,113.11431572218622 362,111.62331765137051 364,110.00928861938705 366,108.41910061168309 368,107.00738889369441 370,105.90116147512705 372,105.17116050124788 374,104.81694838247185 376,104.76933057675716 378,104.90948240792684 380,105.1000583609788 382,105.22063005949761 384,105.19874150151975 386,105.02894602680767 388,104.7751354538946 390,104.55556653209693 392,104.51423071077492 394,104.78556185086399 396,105.46111294824198 398,106.56635645412712 400,108.05328992634753 402,109.81066486501341 404,111.68934758509702 406,113.53662174586854 408,115.23105829154063 410,116.70944464661976 412,117.97921374660548 414,119.11336766598986 416,120.22917996791098 418,121.455935193241 420,122.8996500334737 422,124.61346099517533 424,126.5809764969639 426,128.7167168863315 428,130.88358104494125 430,132.92310767656505 430,200\" fill=\"#52847c\"/><polygon points=\"0,200 0,225.4531440961524 2,224.62002815955242 4,223.59024993599354 6,222.26331513161233 8,220.5995127365714 10,218.63112482980566 12,216.45606407075505 14,214.21549146775695 16,212.0608880149461 18,210.11863455174975 20,208.46076289941965 22,207.08902897950844 24,205.93619554209155 26,204.88419729039975 28,203.79472657268192 30,202.54473576833823 32,201.0581478686924 34,199.32599452114445 36,197.41003385752978 38,195.42894516625316 40,193.5304636261342 42,191.85626141178787 44,190.5081585265649 46,189.52392263737545 48,188.86857131389058 50,188.44329674568974 52,188.10982093646618 54,187.72421426400894 56,187.17189638190874 58,186.39525219758193 60,185.4071071137184 62,184.28677129498718 64,183.15963385619028 66,182.16531876766987 68,181.4222179610247 70,180.99710708032828 72,180.8873075971386 74,181.0197895433164 76,181.26746336493048 78,181.47870233356144 80,181.51289855894572 82,181.27337876411136 84,180.72965217743862 86,179.9235739401828 88,178.957944045598 90,177.97036020519096 92,177.09875080756086 94,176.44704802191944 96,176.05942318114555 98,175.90940619835675 100,175.9065622397909 102,175.91909555864243 104,175.80684597488323 106,175.456593992118 108,174.81102027238512 110,173.88421386102198 112,172.75991209343198 114,171.5728784689711 116,170.47794901088974 118,169.61429307459824 120,169.073603012127 122,168.87996254181263 124,168.98628232577255 126,169.2881337285467 128,169.65155147781167 130,169.94795605187184 132,170.08760439561496 134,170.04333956636 136,169.8587874815733 138,169.6389599337096 140,169.52553433998537 142,169.6628366874752 144,170.16283514503743 146,171.0776992885342 148,172.3866331419423 150,174.00020132264535 152,175.78109059857877 154,177.57623116535575 156,179.2524265720788 158,180.7267878688387 160,181.98454504550696 162,183.07990430735242 164,184.11977521783683 166,185.23438974416544 168,186.54204787840735 170,188.11666515232548 172,189.96611325203102 174,192.02670353238892 176,194.1752112223322 178,196.25554308842052 180,198.1135648694484 182,199.63160502591484 184,200.75422791882195 186,201.49900374920813 188,201.94967198787324 190,202.23340128327922 192,202.48773771708755 194,202.82535273929497 196,203.30523540319825 198,203.91739016721675 200,204.58478929755847 202,205.18209884377995 204,205.56658503318937 206,205.6136206250443 208,205.24807976500182 210,204.4639121715616 212,203.32707774280277 214,201.96109331662004 216,200.5186977619595 218,199.14653822035746 220,197.95148756150786 222,196.97680297902173 224,196.19392609593004 226,195.5118958999338 228,194.80203474131605 230,193.93182996558266 232,192.79968457717058 234,191.36200025690772 236,189.6459364505384 238,187.74469964935292 240,185.79649785034005 242,183.95229832726693 244,182.34027207607244 246,181.03562341003737 248,180.0431885278406 250,179.29706426114885 252,178.6773620865048 254,178.03999281119877 256,177.252199841452 258,176.22515398249934 260,174.93564425393683 262,173.43157055054385 264,171.81991108727317 266,170.2401291484626 268,168.8295489945227 270,167.68919696371145 272,166.85848947765913 274,166.30498284267327 276,165.9317109875307 278,165.6003297737602 280,165.16441493430358 282,164.50477299227052 284,163.55812981496763 286,162.3321809434441 288,160.90332505164605 290,159.3976398164552 292,157.95976057496293 294,156.7172823590219 296,155.749400501666 298,155.06746603693895 300,154.61221396234336 302,154.26833958057352 304,153.89285021468558 306,153.35024663550047 308,152.54591635867232 310,151.44955895221415 312,150.10290438543146 314,148.60983160193402 316,147.11130420545183 318,145.75125820223928 320,144.64179279672734 322,143.83618667772237 324,143.31634704307703 326,142.9977656546219 328,142.75077044367728 330,142.43287187123997 332,141.92428707873546 334,141.157946832575 336,140.13664083962323 338,138.9331055122255 340,137.67303382417316 342,136.5051672040783 344,135.56579098825574 346,134.94632375801734 348,134.67193181380185 350,134.69639897344067 352,134.914500180501 354,135.18883997719308 356,135.38457349849347 358,135.40349588123314 360,135.20913887242898 362,134.83671358796042 364,134.3854471928171 366,133.9951707509613 368,133.81287056398222 370,133.9573721697105 372,134.49078331752224 374,135.4036677789791 376,136.61756087903112 378,138.0041930375223 380,139.41669861793147 382,140.72515510755989 384,141.84774000227299 386,142.7698686578853 388,143.54662234287179 390,144.2878704558492 392,145.12973176474617 394,146.19936819773957 396,147.58174122441196 398,149.29648445767327 400,151.29057334380002 402,153.44860902640926 404,155.6182245773456 406,157.64442267116505 408,159.4044700372272 410,160.8348402406188 412,161.9436452119214 414,162.80555026075317 416,163.5404568043466 418,164.28121146845953 420,165.13828647416477 422,166.1701166125853 424,167.36639136189757 426,168.64842635879603 428,169.88655372054788 430,170.930300231772 430,200\" fill=\"#225f57\"/></g><path stroke=\"#43645a\" fill=\"none\" d=\"M199 49q6-2 10 3q2-5 8-6m8-10q4-1 7 2q2-4 7-4m-48 26q4-1 7 2q2-4 7-4\"/></svg>",ids:[...new Set([...(thisWords23||[]).map(x=>x.id),...snap.state.entries.filter(x=>x.refs.length).map(x=>x.id)].filter(id=>snap.known.has(id)))],pad59:ios59,qs,paths}).replaceAll('<','\\u003c'))
 if(inline){root.style.position='relative';lex.style.cssText='position:absolute;inset:0 0 0 68px;z-index:10;background:transparent;width:calc(100% - 68px);height:100%;border:0';lex.title='精读收词'}else frame.style.display='none';root.appendChild(lex);active=true
 }
 view.closeLex=back;view.openLex=open
 const lexRx58=ev=>{
 if(!lex||ev.source!==lex.contentWindow)return
 const msg=ev.data,l=lex
 if(msg.kind==='bounds'&&inline&&msg.rect?.length===4&&msg.rect.every(Number.isFinite)){lex.style.clipPath='inset('+msg.rect.map(x=>Math.max(0,x-5)+'px').join(' ')+' round 14px)';return}
 if(msg.kind==='browse'){
 let url=webUrl(msg.url)
 if(url&&active)root.ownerDocument.defaultView.open(url,'_blank','noopener,noreferrer')
 return
 }
 view.queue=view.queue.then(async()=>{
 if(!active||l!==lex)return
 if(msg.kind==='delete26'&&!inline){await erase26(v,dir,msg.id,null,false,last.known.get(msg.id));thisWords23=thisWords23.filter(w=>w.id!==msg.id);respond({kind:'removed26',id:msg.id});view.removed26?.(msg.id);last=await snapshot(v);l.contentWindow.postMessage({kind:'doneLex',state:last.state},'*');return}
 if(msg.kind==='back'){back();if(msg.ref){
 let path=msg.ref.path,k=path?map.q.findIndex(g=>g.includes(path)):-1,i=k>=0?map.q[k].indexOf(path):-1
 if(k<0&&(!path||path.startsWith('题库/河南/2023/'))&&msg.ref.paper!==0){k=map.meta58.findIndex(x=>x.key==='P-HN-2023-3b012ef0b6');i=map.q[k]?.findIndex(p=>p.endsWith('/'+legacyId58(msg.ref.n)+'.md'))??-1}
 if(k>=0&&i>=0)respond({kind:'jump-source',paper:k,i,j:msg.ref.j});else new Notice('来源题目已移除或不在当前题库')
 };return}
 if(msg.kind==='prefs'&&inline){if(!last.state.folders.includes(msg.folder))throw Error('请选择文件夹');await v.adapter.write(prefs,JSON.stringify({folder:msg.folder,review:!!msg.review}));back();new Notice('收词设置已保存');return}
 if(msg.kind==='refresh')return open(null)
 if(msg.kind==='openFile'){let entry=last.known.get(msg.id);if(entry)await view.app.workspace.openLinkText(entry.path,'',true);return}
  if(msg.kind==='getURL'){
 let url=''
 try{if(!Platform?.isMobile)url=webUrl(require('electron').clipboard.readText().trim())}catch{}
 l.contentWindow?.postMessage({kind:'linkBack',url},'*');return
 }
 if(msg.kind==='saveLex'&&Array.isArray(msg.batch)){
 let changes=[],seen=new Set()
 if(!inline||!msg.batch.length||msg.batch.length>16)throw Error('无效的辨析组')
 for(let {x,raw,lines} of msg.batch){
 let oldEntry=last.known.get(x.id),target=lexPath(x),old=oldEntry?.raw??null
 if(!valid(x.name)||!last.state.folders.includes(x.folder)||oldEntry&&oldEntry.path!==target||seen.has(x.id)||lexRead(raw,target)?.id!==x.id)throw Error('词条路径或编号冲突')
 checkFolder(x.folder);seen.add(x.id)
 let next=lexWrite(old,raw)
 for(let line of lines){
 if(next.split(/\r?\n/).includes(line))continue
 if(!/^## 辨析记录\r?$/m.test(next))next=next.trimEnd()+'\n\n## 辨析记录\n'
 next=next.replace(/^## 辨析记录\r?$/m,()=> '## 辨析记录\n'+line)
 }
 if(old!==next)changes.push({path:target,old,next})
 }

 if(changes.length){
 await v.adapter.write(dir+'/group-backup-'+Date.now()+'.json',JSON.stringify(changes))
 await applyBatch(v,changes)
 for(let c of changes)if(known.has(c.path))known.set(c.path,c.next)
 }
 back();new Notice(changes.length?'辨析已保存 · '+seen.size+' 个词条':'本组已收录');return
 }

 if(msg.kind!=='saveLex')return;if(inline&&msg.x&&view.stage23!=null){respond({kind:'stage23',n:view.stage23,x:msg.x});back();return}
 let {x,folder,raw}=msg
 if(folder){checkFolder(folder);await v.createFolder(ROOT+folder)}
 else{
 if(!valid(x.name)||!/^lex-[\w-]+$/.test(x.id)||!last.state.folders.includes(x.folder))throw Error('请检查文件名和目录')
 checkFolder(x.folder)
 const before=last.known.get(x.id),target=lexPath(x),old=before?.raw||null
 if(before&&before.path.split('/').pop()!==x.name+'.md')throw Error('无法覆盖同名词条')
 let original=before&&v.getAbstractFileByPath(before.path)
 if(before&&(!original||await v.read(original)!==old))throw Error('原词条已改动，请刷新后再试')
 if(before?.path!==target&&v.getAbstractFileByPath(target))throw Error('目标文件已经存在')
 if(before)await v.adapter.write(dir+'/last-lexicon-backup.json',JSON.stringify(before))
 let changes=[],linked=msg.source

 let next=lexWrite(old,raw)
 if(!before||next!==old)changes.push({path:before?.path||target,old,next})
 if(before&&before.path!==target){
 if(changes.length)throw Error('请先保存编辑，再移动词条')
 await view.app.fileManager.renameFile(original,target)
 }else if(changes.length)await applyBatch(v,changes)
 for(let c of changes)if(known.has(c.path))known.set(c.path,c.next)
 }
 if(inline){let check=v.getAbstractFileByPath(lexPath(x));if(!check||lexRead(await v.read(check),check.path)?.id!==x.id)throw Error('未确认词条写入，请重新打开词典核对');if(msg.source){let r=msg.source,a=r.quote?.indexOf(x.name);if(a>=0)respond({kind:'saved23',saved:[{id:x.id,t:x.name,j:r.j,path:r.path,a}]})}back();new Notice('已保存到考公词典 · '+x.name);return}
 last=await snapshot(v);l.contentWindow?.postMessage({kind:'doneLex',state:last.state},'*')
 }).catch(async err=>{new Notice('词典：'+err.message,7000);l.contentWindow?.postMessage({kind:'failLex',state:last.state,error:err.message},'*')})
 };let bus=root.ownerDocument.defaultView;bus.addEventListener('message',lexRx58);view.clean58.push(()=>bus.removeEventListener('message',lexRx58))
}


function parse58(raw,file,legacy){
 let f=FM(raw)||{},s=raw.split(recMark)[0].replace(/\r/g,'')
 let id=String(f.question_id||f.id||file.path),no=Number(f.question_no)||Number(file.basename.match(/\d+/)?.[0])||1
 let old=legacy.get(id),key=String(f.paper_id||old?.key||f.paper_title||file.parent?.path||'题库')
 let title=String(f.paper_title||old?.title||key),type=String(f.question_type||old?.type||'未分类'),mod=String(f.major_module||f.module||old?.mod||'其他')
 let ans=String(f.answer||s.match(/(?:正确)?答案(?:\*\*)?[：:]\s*([A-D]+)/)?.[1]||'').trim().toUpperCase()
 let norm=x=>String(x||'').replace(/<img\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>|!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]|!\[[^\]]*\]\(([^)]+)\)/gi,(_,a,b,c)=>'〔图:'+(a||b||c).split('/').pop()+'〕').replace(/<br\s*\/?>|<\/(?:p|div|tr)>/gi,'\n').replace(/<\/?[a-z][^>]*>/gi,'').replace(/&nbsp;|\u00a0/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\*\*/g,'').replace(/\n{3,}/g,'\n\n').trim()
 let parts=s.split(/^##[ \t]+/m).slice(1),get=name=>parts.find(x=>x.split('\n')[0].trim()===name)?.split('\n').slice(1).join('\n').split('\n?')[0]||''
 let body=get('题目'),stem,ask,opts,why,anchor
 if(body){
 let pieces=body.split(/^[ \t]*- +\*\*[A-D]\*\*[.．、]\s*/gm)
 let text=norm(pieces.shift()),material=norm(parts.filter(x=>x.startsWith('材料')).map(x=>x.slice(x.indexOf('\n')+1)).join('\n'))
 opts=pieces.map(norm)
 let i=text.lastIndexOf('\n'),last=text.slice(i+1)
 if(material){stem=material;ask=text}
 else if(i>0&&last.length<155&&/[？?：:。]|下列|以上|这段/.test(last)){stem=text.slice(0,i);ask=last}
 else{stem=text;ask='请选择正确选项'}
 why=norm(s.split(/^##[ \t]+题目\s*$/m)[1]?.split(/^\?\s*$/m)[1]?.split(/^## /m)[0]).replace(/^答案[：:]\s*[A-D]+\s*/,'').replace(/^官方解析[：:]?\s*/,'')
 anchor='题目'
 }else{
 stem=norm(get('题干'));ask=norm(get('问题'))||'请选择正确选项';opts=[...'ABCD'].map(c=>norm(get('选项'+c)));why=norm(get('解析'));anchor='题干'
 if(!stem){let lines=s.replace(/^---\n[\s\S]*?\n---\n/,'').split('\n?')[0].trim().split(/\n\s*\n/);if(lines.length>=6){opts=lines.splice(-4).map(t=>norm(t).replace(/^[A-D][.．、]\s*/,''));ask=norm(lines.pop());stem=norm(lines.join('\n'))}}
 }
 if(!stem||opts.length!==4||opts.some(x=>!x)||!/^[A-D]+$/.test(ans))throw Error('题干、四个选项或答案不完整')
 if(old)type=old.type
 else if(type==='片段阅读'){
 if(/标题|题目最/.test(ask))type='标题拟定'
 else if(/接下来|下文|接着/.test(ask))type='下文推断'
 else if(/意在|主旨|主要|概括|核心观点/.test(ask))type='中心理解'
 else if(/符合|理解|推断|正确|错误/.test(ask))type='细节判断'
 }else if(type==='语句表达'){if(/排序|顺序/.test(ask+stem))type='语句排序';else if(/填入|横线/.test(ask+stem))type='语句填入'}
 if(!/^[\u3400-\u9fffA-Za-z0-9 ·（）()、_-]{1,60}$/.test(type)||['constructor','prototype','__proto__'].includes(type))type='未分类'
 let cleanName=t=>t.replace(/[<>&"'\r\n|#\[\]]/g,' ').trim()
 let record=unpack(raw)
 if(record&&(!Array.isArray(record.tags)||record.tags.length!==7||!record.tags.every(Array.isArray)))throw Error('精读记录格式有误')
 return {key,title:cleanName(title),region:cleanName(String(f.region||old?.region||file.parent?.path.split('/')[1]||'其他')),year:Number(f.year)||0,no,path:file.path,id,record,raw,ans,imported:!!f.question_id,row:[type,stem,ask,opts,'ABCD'.indexOf(ans[0]),why||'原笔记未提供解析',cleanName(mod),id,no,anchor,ans]}
}
async function banks58(v,init,known,root,legacyRows){
 let files=v.getMarkdownFiles().filter(x=>x.path.startsWith('题库/')&&x.path.endsWith('.md')).sort((a,b)=>a.path.localeCompare(b.path,'zh-CN'))
 let legacy=new Map(legacyRows.map(([id,type,mod])=>[id,{key:'P-HN-2023-3b012ef0b6',type,mod,title:'2023年河南省公务员录用考试《行测》题（网友回忆版）',region:'河南'}]))
 let errors=[],rows=[],seen=new Map(),groups=new Map(),index=new Map(),i=0
 function progress(n){if(root.setText)root.setText('砚山 · 正在读取题库　'+n+' / '+files.length+'　　损坏或不兼容的笔记将单独列出。')}
 progress(0)
 await Promise.all(Array.from({length:ios59?5:12},async()=>{
 while(i<files.length){let j=i++,file=files[j]
 try{let raw=await v.read(file);rows[j]=parse58(raw,file,legacy)}catch(e){errors.push({path:file.path,reason:e.message.slice(0,100)})}
 if(j%300===299){progress(j+1);await new Promise(r=>setTimeout(r,0))}
 }
 }))
 for(let x of rows.filter(Boolean)){
 let other=seen.get(x.id)
 if(other){
 let keep=x.record&&!other.record||!other.record&&x.imported&&!other.imported
 errors.push({path:(keep?other:x).path,reason:'同一题号已合并显示，原文件保留'})
 if(!keep)continue
 }
 seen.set(x.id,x)
 }
 for(let x of seen.values()){
 if(!groups.has(x.key))groups.set(x.key,[])
 groups.get(x.key).push(x)
 }
 let sorted=[...groups.values()].map(g=>g.sort((x,y)=>x.no-y.no||x.id.localeCompare(y.id))).sort((a,b)=>b[0].year-a[0].year||a[0].title.localeCompare(b[0].title,'zh-CN'))
 init.banks=[];init.papers=[];init.paths.q=[];init.records=[];init.report=errors
 for(let [k,g] of sorted.entries()){
 let head=g.find(x=>x.imported)||g[0]
 init.papers.push({key:head.key,title:head.title,year:head.year,region:head.region})
 init.paths.q.push(g.map(x=>x.path));init.records.push({})
 init.banks.push(g.map((x,j)=>{
 index.set(x.id,[k,j]);known.set(x.path,x.raw)
 if(x.record)init.records[k][j]={guess:'',pit:'',note:'',...x.record}
 if(!Object.hasOwn(init.paths.t,x.row[0]))init.paths.t[x.row[0]]='技巧/自建/'+x.row[0]+'.md'
 return x.row
 }))
 }
 let old=init.saved,loc=(k,j)=>index.get(old.ids58?.[k]?.[j]??(+k===1&&!old.ids58?legacyRows[j]?.[0]:null)),pending={},unmatched={...old.unmatched58}
 for(let [key,r] of Object.entries(old.pending||{})){
 let [k,j]=key.split(':'),p=loc(k,j)
 if(p)pending[p.join(':')]=r
 else unmatched[old.ids58?.[k]?.[j]||(+k===1?legacyRows[j]?.[0]:null)||'legacy:'+key]=r
 }
 for(let [id,r] of Object.entries(unmatched))if(index.has(id)){pending[index.get(id).join(':')]=r;delete unmatched[id]}
 let pos=sorted.map(()=>0),paper=0
 for(let [k,j] of Object.entries(old.pos||{})){let p=loc(k,j);if(p){pos[p[0]]=p[1];if(+k===old.paper)paper=p[0]}}
 let ids58=init.banks.map(g=>g.map(x=>x[7]))
 let same=JSON.stringify(ids58[paper])===JSON.stringify(old.ids58?.[old.paper]||legacyRows.map(x=>x[0]))
 init.saved={...old,pending,unmatched58:unmatched,pos,paper,run:same?old.run:null,ids58}
 init.paths.meta58=init.papers
 return sorted.length
}


// Shared, editable Markdown. Only the marked section belongs to the reading view.
function notePath41(type){
 return '题型笔记/'+encodeURIComponent(type).replace(/(?:%[89A-F][0-9A-F])+/gi,s=>decodeURIComponent(s)).replace(/[. ]+$/g,s=>'%2E'.repeat(s.length))+'.md'
}
function blank41(){return {thought:'',guess:'',pits:[]}}
function sameNote41(a,b){
 const keys=['thought','guess','pits','name','text','links','id','title']
 return JSON.stringify(a,keys)===JSON.stringify(b,keys)
}
function md41(t){
 const text=value=>{
  if(typeof value!=='string'||/<!--\s*\/?ys:personal|^# (?:蒙题思路|坑点)$|^## #|^  - \[\[/m.test(value))throw Error('题型笔记中含有保留的标题或标记，请调整后再保存')
  return value
 }
 const out=['<!-- ys:personal -->','# 个人思路',text(t.thought),'','# 蒙题思路',text(t.guess),'','# 坑点']
 let names=new Set()
 for(let p of t.pits){
  if(!p.name||/[\r\n]/.test(p.name)||names.has(p.name))throw Error('坑点标签为空或重复')
  names.add(p.name)
  out.push('','## #'+text(p.name),text(p.text))
  for(let link of p.links){
   if(!link.id.endsWith('.md')||/[\n\r|\[\]]/.test(link.id))throw Error('原题链接无效')
   out.push('  - [['+link.id.slice(0,-3)+'|'+link.title.replace(/[\r\n|\[\]]/g,' ')+']]')
  }
 }
 return out.concat('<!-- /ys:personal -->').join('\n')
}
function read41(raw){
 if(raw==null)return blank41()
 let chunks=raw.replace(/\r\n/g,'\n').split(/<!-- \/?ys:personal -->/)
 if(chunks.length===1)return blank41()
 let block='<!-- ys:personal -->'+chunks[1]+'<!-- /ys:personal -->'
 let match=block.match(/^<!-- ys:personal -->\n# 个人思路\n([\s\S]*?)\n\n# 蒙题思路\n([\s\S]*?)\n\n# 坑点([\s\S]*)\n<!-- \/ys:personal -->$/)
 if(!match||chunks.length!==3)throw Error('题型笔记结构已变化，请检查原文')
 let t={thought:match[1],guess:match[2],pits:[]}
 for(let part of match[3].split('\n\n## #').slice(1)){
  let [name,...lines]=part.split('\n'),links=[],m
  while(lines.length&&(m=lines.at(-1).match(/^  - \[\[([^|\]]+)\|([^\]]*)\]\]$/))){
    links.unshift({id:m[1]+'.md',title:m[2]});lines.pop()
  }
  t.pits.push({name,text:lines.join('\n'),links})
 }
 if(md41(t)!==block)throw Error('题型笔记内有未识别的内容，未覆盖')
 return t
}

async function loadNotes41(v,init){
 const paths=new Map()
 init.notes41={}
 init.errors41={}
 for(let type of new Set(init.banks.flat().map(x=>x[0]))){
  let path=notePath41(type)
  try{
   let file=v.getAbstractFileByPath(path),raw=file?await v.read(file):null
   init.notes41[type]=read41(raw)
   paths.set(path,{type,raw})
  }catch(error){init.errors41[type]=error.message}
 }
 return paths
}
function changeNote41(notes,x){
 let known=notes.get(x.path)
 if(!known||known.type!==x.typeNote)throw Error('题型笔记路径不匹配')
 let old=known.raw,actual=read41(old)
 if(!sameNote41(x.base41,actual))throw Error('题型笔记与草稿存在冲突，请先检查 '+x.path)
 let block=md41(x.value41)
 if(old?.includes('\r\n'))block=block.replace(/\n/g,'\r\n')
 let next=old==null?'---\ntype: yanshan_personal\nquestion_type: '+JSON.stringify(known.type)+'\n---\n\n'+block+'\n':
 old.includes('<!-- ys:personal -->')?old.replace(/<!-- ys:personal -->[\s\S]*?<!-- \/ys:personal -->/,()=>block):old+'\n\n'+block+'\n'
 read41(next)
 return {path:x.path,old,next}
}

class Study extends ItemView{
 constructor(leaf,plugin){super(leaf);this.plugin=plugin;this.queue=Promise.resolve()}
 getViewType(){return TYPE}
 getDisplayText(){return '砚山 · 三模式漫游'}
 getIcon(){return 'book-open'}
 async onOpen(){this.contentEl.addClass('ys-frame');this.app.workspace.onLayoutReady(()=>this.start().catch(err=>{this.contentEl.setText(err.message);new Notice(err.message)}))}
 async start(){
 if(!this.clean58){this.clean58=[];this.register(()=>this.clean58.splice(0).forEach(fn=>fn()))}
 this.clean58.splice(0).forEach(fn=>fn())

 let v=this.app.vault,dir=this.plugin.manifest.dir
 let [html,map,last]=await Promise.all([v.adapter.read(dir+'/app.html'),v.adapter.read(dir+'/index.json').then(JSON.parse),this.plugin.loadData()])

 let init={pad59:ios59,docs:{},saved:last||{},sources:{},paths:map},known=new Map(),templates=Object.values(map.t)
 let legacyRows=[["P-HN-2023-3b012ef0b6-01-001","时事政治","政治理论"],["P-HN-2023-3b012ef0b6-01-002","新思想","政治理论"],["P-HN-2023-3b012ef0b6-01-003","时事政治","政治理论"],["P-HN-2023-3b012ef0b6-01-004","时事政治","政治理论"],["P-HN-2023-3b012ef0b6-01-005","新思想","政治理论"],["P-HN-2023-3b012ef0b6-01-006","时事政治","政治理论"],["P-HN-2023-3b012ef0b6-01-007","时事政治","政治理论"],["P-HN-2023-3b012ef0b6-02-001","经济常识","常识判断"],["P-HN-2023-3b012ef0b6-02-002","科技常识","常识判断"],["P-HN-2023-3b012ef0b6-02-003","人文常识","常识判断"],["P-HN-2023-3b012ef0b6-02-004","人文常识","常识判断"],["P-HN-2023-3b012ef0b6-02-005","经济常识","常识判断"],["P-HN-2023-3b012ef0b6-02-006","人文常识","常识判断"],["P-HN-2023-3b012ef0b6-02-007","法律常识","常识判断"],["P-HN-2023-3b012ef0b6-02-008","人文常识","常识判断"],["P-HN-2023-3b012ef0b6-02-009","人文常识","常识判断"],["P-HN-2023-3b012ef0b6-02-010","科技常识","常识判断"],["P-HN-2023-3b012ef0b6-02-011","科技常识","常识判断"],["P-HN-2023-3b012ef0b6-02-012","人文常识","常识判断"],["P-HN-2023-3b012ef0b6-02-013","人文常识","常识判断"],["P-HN-2023-3b012ef0b6-03-001","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-002","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-003","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-004","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-005","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-006","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-007","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-008","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-009","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-010","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-011","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-012","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-013","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-014","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-015","逻辑填空","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-016","中心理解","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-017","中心理解","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-018","标题拟定","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-019","语句填入","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-020","语句排序","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-021","语句排序","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-022","细节判断","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-023","细节判断","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-024","中心理解","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-025","细节判断","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-026","中心理解","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-027","语句填入","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-028","语句填入","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-029","中心理解","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-030","细节判断","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-031","下文推断","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-032","中心理解","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-033","标题拟定","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-034","中心理解","言语理解与表达"],["P-HN-2023-3b012ef0b6-03-035","细节判断","言语理解与表达"],["P-HN-2023-3b012ef0b6-04-001","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-002","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-003","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-004","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-005","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-006","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-007","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-008","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-009","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-04-010","数学运算","数量关系"],["P-HN-2023-3b012ef0b6-05-001","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-002","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-003","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-004","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-005","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-006","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-007","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-008","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-009","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-010","图形推理","判断推理"],["P-HN-2023-3b012ef0b6-05-011","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-012","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-013","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-014","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-015","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-016","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-017","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-018","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-019","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-020","定义判断","判断推理"],["P-HN-2023-3b012ef0b6-05-021","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-022","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-023","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-024","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-025","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-026","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-027","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-028","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-029","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-030","类比推理","判断推理"],["P-HN-2023-3b012ef0b6-05-031","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-032","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-033","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-034","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-035","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-036","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-037","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-038","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-039","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-05-040","逻辑判断","判断推理"],["P-HN-2023-3b012ef0b6-06-001","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-002","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-003","比重","资料分析"],["P-HN-2023-3b012ef0b6-06-004","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-005","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-006","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-007","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-008","增长","资料分析"],["P-HN-2023-3b012ef0b6-06-009","增长","资料分析"],["P-HN-2023-3b012ef0b6-06-010","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-011","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-012","增长","资料分析"],["P-HN-2023-3b012ef0b6-06-013","增长","资料分析"],["P-HN-2023-3b012ef0b6-06-014","综合","资料分析"],["P-HN-2023-3b012ef0b6-06-015","增长","资料分析"]]
 let mount58=async()=>{
 if(!await banks58(v,init,known,this.contentEl,legacyRows)){
 let el=this.contentEl;el.empty();el.createEl('h2',{text:'题库中没有可用的题目'});el.createEl('p',{text:'请将含题干、四个选项和答案的 Markdown 放入题库。'});for(let x of init.report.slice(0,8))el.createEl('p',{text:x.path+' · '+x.reason})
 el.createEl('button',{text:'刷新题库'}).onclick=()=>this.start().catch(err=>el.setText(err.message));return false}
 return true
 }
 if(!await mount58())return
 const notes41=await loadNotes41(v,init)

 function relocate(obj){
 if(!obj)return
 for(let k of Object.keys(obj)){
 let val=obj[k]
 if(typeof val==='string'&&val.startsWith('技巧词条/'))obj[k]='技巧/'+val.split('/')[1]+'/'+val.split('/').pop()
 else if(val&&typeof val==='object')relocate(val)
 }
 }
 relocate(init.saved);relocate(init.records)
 let root=this.contentEl;root.empty()
 let frame=document.createElement('iframe');frame.setAttribute('sandbox','allow-scripts allow-downloads');frame.title='砚山三模式'
 let respond=x=>frame.contentWindow?.postMessage(x,'*')
 attachLex(this,frame,root,v,dir,respond,map,known,init)
 const basePaths={...map.t}
async function collect(){
 let catalog=[],warnings=[],raws=new Map()
 for(let f of v.getMarkdownFiles()){
 let match=f.path.match(/^技巧\/([^/]+)\/(?:.*\/)?([^/]+)\.md$/i)
 if(!match)continue
 let raw=await v.read(f);raws.set(f.path,raw);let teacher=match[1],title=match[2],type=Object.hasOwn(basePaths,title)?title:title.replace(/题$/,'')
 let lines=trimRefs(raw).replace(/^---\r?\n[\s\S]*?\n---\r?\n/,'').replace(/^(?:~~~|\x60\x60\x60)[\s\S]*?^(?:~~~|\x60\x60\x60).*$/gm,'')
 let heads=Array.from(lines.matchAll(/^#\s+(.+)$/gm),x=>x[1].trim())
 if(!heads.length||new Set(heads).size!==heads.length){warnings.push(f.path+' 缺少一级标题或标题重复');continue}
 if(!Object.hasOwn(basePaths,type))type=title
 let fm={}
 try{fm=FM(raw)||{}}catch{warnings.push(f.path+' 元数据格式有误，按文件名识别')}
 if(fm.format!=='skill_card'&&typeof fm.question_type==='string'&&fm.question_type.trim()){
 type=fm.question_type.trim()
 if(!Object.hasOwn(basePaths,type)&&Object.hasOwn(basePaths,type.replace(/题$/,'')))type=type.replace(/题$/,'')
 }
 if(type==='数量关系')type='数学运算'
 if(['__proto__','constructor','prototype'].includes(type))continue
 if(catalog.some(x=>x.teacher===teacher&&x.type===type)){warnings.push(f.path+' 题型重复');continue}
 let id='md-'+f.path
 if(basePaths[type]===f.path){try{id=FM(raw)?.id||id}catch{}}
 let extra={}
 if(/^format: skill_card\r?$/m.test(raw)){try{let m=FM(raw);if(m.skill&&m.question_type)extra={skillType:String(m.question_type),skillTitle:String(m.skill),order:Number(m.order)||0}}catch{}}
 catalog.push({type,teacher,path:f.path,id,raw:trimRefs(raw),...extra})
 }
 catalog.sort((a,b)=>(a.order||0)-(b.order||0)||a.path.localeCompare(b.path,'zh-CN'))
 return {catalog,warnings,raws}
}
async function updateCatalog(){
 let {catalog,warnings,raws}=await collect()
 templates.length=0
 for(let x of catalog){if(known.has(x.path)&&known.get(x.path)!==raws.get(x.path)&&init.saved.templates?.[x.id])throw Error('原文已更改，请先检查草稿');known.set(x.path,raws.get(x.path));templates.push(x.path)}
 for(let [type,path] of Object.entries(basePaths)){
 let x=catalog.find(x=>x.path===path)||catalog.find(x=>x.type===type)
 map.t[type]=x?.path||'技巧/自建/'+type+'.md'
 if(!x&&!v.getAbstractFileByPath(map.t[type])){known.set(map.t[type],null);templates.push(map.t[type])}
 }
 return {catalog,warnings,folders57:v.getAllLoadedFiles().filter(f=>f.children&&/^技巧\/[^/]+$/.test(f.path)).map(f=>f.path.split('/')[1]),defaults:{...map.t}}
}
Object.assign(init,await updateCatalog())
function remap58(k,i,r){
 let t=init.banks[k]?.[i]?.[0]
 if(t&&r?.techPath&&!templates.includes(r.techPath)&&!v.getAbstractFileByPath(r.techPath)){
 r.previousTechPath=r.techPath;r.techPath=map.t[t]
 }
}
init.records.forEach((g,k)=>Object.entries(g).forEach(([i,r])=>remap58(k,i,r)))
for(let [key,r] of Object.entries(init.saved.pending||{})){let [k,i]=key.split(':');remap58(k,i,r)}

for(let x of init.catalog)if(map.t[x.type]===x.path)init.docs[x.type]=x
let readable=new Set()
let playing=null,rev=0,win=root.ownerDocument.defaultView,synth=win.speechSynthesis
function silence(){rev++;if(playing){if(playing.kill)playing.kill();else synth?.cancel();playing=null}}
this.clean58.push(silence)
function speak(msg){
 silence()
 let voices=synth?.getVoices().filter(x=>x.localService&&/^zh|^cmn/i.test(x.lang))||[]
 let n=rev
 if((!voices.length||msg.voice==='Windows 中文')&&win59){
 let cp=require('child_process').spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Speech;$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;$s.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::NotSet,[System.Speech.Synthesis.VoiceAge]::NotSet,0,[cultureinfo]'zh-CN');$s.Rate="+Math.max(-3,Math.min(5,Math.round((Number(msg.rate)||1)*6-6)))+";$s.Speak([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::ReadLine())));$s.Dispose()"],{windowsHide:true,stdio:['pipe','ignore','ignore']})
 playing=cp;cp.stdin.on('error',()=>{});cp.stdin.end(Buffer.from(msg.text).toString('base64')+'\n')
 let end=code=>{if(rev===n&&playing===cp){playing=null;respond({kind:code===0?'audioEnd':'audioError',token:msg.token})}}
 cp.once('error',()=>end(1));cp.once('exit',end);return
 }
 if(!synth||!win.SpeechSynthesisUtterance||!voices.length&&!ios59)return respond({kind:'audioError',token:msg.token})
 let u=new win.SpeechSynthesisUtterance(msg.text)
 playing=u;u.lang='zh-CN';if(voices.length)u.voice=voices.find(x=>x.name===msg.voice)||voices[0];u.rate=msg.rate
 u.onend=()=>{if(rev===n){playing=null;respond({kind:'audioEnd',token:msg.token})}}
 u.onerror=()=>{if(rev===n){playing=null;respond({kind:'audioError',token:msg.token})}}
 try{synth.speak(u)}catch{u.onerror()}
}
async function listReview(){
 let notes=v.getMarkdownFiles().map(f=>({path:f.path,name:f.basename,group:f.parent?.path||'/'})).sort((a,b)=>a.path.localeCompare(b.path,'zh-CN',{numeric:true}))
 readable=new Set(notes.map(x=>x.path))
 let folders=v.getAllLoadedFiles().filter(f=>f.children&&f.path!=='/').map(f=>f.path).sort((a,b)=>a.localeCompare(b,'zh-CN'))
 let words=[],catalog=[]
 try{words=(await snapshot(v)).state.entries}catch(err){new Notice('词典读取失败：'+err.message)}
 try{catalog=(await collect()).catalog}catch(err){new Notice('技巧读取失败：'+err.message)}
 let voices=synth?.getVoices().filter(x=>x.localService&&/^zh|^cmn/i.test(x.lang)).map(x=>x.name)||[]
 if(ios59&&!voices.length)voices.push('系统中文');if(win59)voices.push('Windows 中文');const drills=[]
 for(const x of notes.filter(n=>n.path.startsWith('理论体系/政治理论/'))){
 const f=v.getAbstractFileByPath(x.path)
 if(f)try{let raw=await (v.cachedRead?v.cachedRead(f):v.read(f));if(/^type: politics_drill\s*$/m.test(raw))drills.push({...x,raw})}catch{new Notice('听练读取失败：'+x.name)}
 }
 let math=catalog.find(x=>x.path==='技巧/花生/数学运算.md');if(math)drills.push(math);respond({kind:'library',drills,catalog,files:[],voices,words,notes,folders})
}
viewBridge(this)
function viewBridge(view){view.listen=()=>listReview();if(view.pendingReview)frame.addEventListener('load',()=>listReview(),{once:true})}

 const execute=async (msg,answer=respond)=>{
 if(msg.kind==='section57'){
 let {path,heading,body,expected,add}=msg
 if(!templates.includes(path)||!known.has(path)||!path.startsWith('技巧/'))throw Error('请刷新技巧后重试')
 let old=known.get(path)
 if(old!=null&&trimRefs(old)!==expected)throw Error('笔记已更新，请重新打开章节')
 if(!heading?.trim()||/[\r\n]|<!-- ys:/.test(heading)||/^#\s|<!-- \/?ys:/m.test(body))throw Error('每次只能写一个章节，子标题请用 ##')
 let raw=old??expected,lines=raw.replace(/\r/g,'').split('\n'),starts=[],fence=''
 for(let [i,line] of lines.entries()){
 let code=line.match(/^ {0,3}(\x60{3,}|~{3,})/)
 if(code){if(!fence)fence=code[1][0];else if(fence===code[1][0])fence='';continue}
 let h=!fence&&line.match(/^#\s+(.+)/)
 if(h)starts.push({i,title:h[1].trim()})
 }
 if(fence)throw Error('原文代码块未闭合')
 let j=starts.findIndex(h=>h.title===heading)
 if(j>=0&&add)throw Error('已有同名章节')
 let first=j<0?lines.length:starts[j].i,last=j<0?lines.length:starts[j+1]?.i??lines.length
 let segment=lines.slice(first,last).join('\n')
 let meta=segment.match(/<!-- ys:skill .*? -->/)?.[0]||''
 let links=segment.match(/<!-- ys:refs -->[\s\S]*?<!-- \/ys:refs -->/g)||[]
 let content=body.trim().split('\n')
 for(let link of [...links]){
 let idx=content.findIndex(x=>x.startsWith('- ')&&link.includes(']]　'+(x.slice(2).trim().match(/^\*\*(.+?)\*\*/)?.[1]||x.slice(2).trim().replaceAll('**',''))+'　'))
 if(idx>=0){content.splice(idx+1,0,link);links.splice(links.indexOf(link),1)}
 }
 let replacement=['# '+heading,meta,content.join('\n'),...links].filter(Boolean).join('\n\n')
 lines.splice(first,last-first,...(j<0?['']:[]),replacement,'')
 let next=lines.join(raw.includes('\r\n')?'\r\n':'\n')
 if(trimRefs(next).split(/^\s*# /m).length<starts.length+1)throw Error('章节结构不完整')
 await v.adapter.write(dir+'/section-backup.json',JSON.stringify({path,old,time:Date.now()}))
 await applyBatch(v,[{path,old,next}])
 known.set(path,next)
 return answer({kind:'sectionSaved57',path,heading,raw:trimRefs(next)})
}

 
 if(msg.kind==='rescan58'){
 if(this.reloading58)return
 this.reloading58=true
 try{await this.start()}catch(err){root.setText('题库读取失败：'+err.message)}finally{this.reloading58=false}
 return
 }
 if(msg.kind==='SCAN')return respond({kind:'catalog',silent:msg.silent,...await updateCatalog()})
 if(msg.kind==='readNote'&&readable.has(msg.path)){
 let f=v.getAbstractFileByPath(msg.path),raw=''
 try{if(f)raw=trimRefs((await v.cachedRead(f)).split(recMark)[0])}catch{}
 respond({kind:'noteBody',path:msg.path,raw});return
 }
 if(msg.kind==='library')return listReview()
 if(msg.kind==='def34'){let old=(await snapshot(v)).known.get(msg.id);if(!old)throw Error('词条已移动或删除');let next=appendDef34(old.raw,msg.text);if(next!==old.raw){let writes=[{path:old.path,old:old.raw,next}];await v.adapter.write(dir+'/collection-backup-'+Date.now()+'.json',JSON.stringify(writes));await applyBatch(v,writes)}respond({kind:'defOK34'});return}
 if(msg.kind==='speak')return speak(msg)
 if(msg.kind==='silence')return silence()
 if(msg.kind==='unlink26'){try{let word=msg.word;await erase26(v,dir,word.id,word,msg.keep);respond({kind:'removed26',word,id:word.id})}catch(err){respond({kind:'fail23',message:err.message})}return}
 if(msg.kind==='collect23'){
 try{let saved=await collect23(v,dir,init,msg.items);respond({kind:'saved23',saved})}catch(err){respond({kind:'fail23',message:err.message});new Notice(err.message)}
 return
 }
 if(msg.kind==="lexicon"){let a=msg.payload;if(a&&map.q[a.paper]?.[a.i]){a.path=map.q[a.paper][a.i];a.title=init.papers[a.paper].title;a.no=init.banks[a.paper][a.i][8]}return this.openLex(a,msg.focus23)}
 if(msg.kind==='draft'){init.saved.templates=msg.data.templates||{};this.remember23(msg.data.words23||[]);await this.plugin.saveData({...msg.data,ids58:init.saved.ids58,unmatched58:init.saved.unmatched58});return}
 if(msg.kind==='open'){if((known.has(msg.path)||readable.has(msg.path)||msg.path.startsWith(ROOT))&&v.getAbstractFileByPath(msg.path))await this.app.workspace.openLinkText(msg.path+(msg.heading&&typeof msg.heading==='string'?'#'+msg.heading:''),'',true);else new Notice('还没有此笔记，请先确认写入。');return}
 if(msg.kind!=='write')return
 let changes=[]
 for(let x of msg.entries){
 if(x.typeNote){if(changes.some(y=>y.path===x.path))throw Error('重复的题型笔记');changes.push(changeNote41(notes41,x));continue}
 if(x.path.startsWith('题库/')&&!v.getAbstractFileByPath(x.path))throw Error('原题已移除，请刷新题库')
 if((x.path.startsWith('技巧/')&&!templates.includes(x.path))||!known.has(x.path)||changes.some(y=>y.path===x.path))throw Error('未知或重复的笔记路径')
 let old=known.get(x.path),next=templates.includes(x.path)?prepareTemplate(x.raw,x.refs):questionBody(old,x)
 if(next!==old)changes.push({path:x.path,old,next})
 }
 if(changes.length){
 let backup=dir+'/last-backup.json'
 await v.adapter.write(backup,JSON.stringify({time:new Date().toISOString(),files:changes.map(({path,old})=>({path,old}))}))
 await applyBatch(v,changes)
 for(let c of changes){if(notes41.has(c.path))notes41.get(c.path).raw=c.next;else known.set(c.path,c.next)}
 }
 respond({kind:'written',n:changes.length})
 }
 let receive58=event=>{
 if(event.source!==frame.contentWindow||!event.data?.kind)return
 if(event.data.kind==='pic58'){
 let n=event.data.n;image34(v,n).catch(()=> '').then(url=>respond({kind:'img58',n,url}));return






 }

 let msg=event.data
 this.queue=this.queue.then(()=>execute(msg)).catch(err=>{respond({kind:'failed',message:err.message});new Notice('砚山：'+err.message,9000)})
 }
 const bus58=root.ownerDocument.defaultView;bus58.addEventListener('message',receive58);this.clean58.push(()=>bus58.removeEventListener('message',receive58))
 frame.srcdoc=html.replace('/*YS_INIT*/',()=>JSON.stringify(init).replaceAll('<','\\u003c'));root.appendChild(frame);if(this.pendingLex){this.pendingLex=false;await this.openLex(null)}

if(root.ownerDocument?.createElement&&root.style&&root.ownerDocument.createElement('div')?.append){
 const make=t=>root.ownerDocument.createElement(t),rail=make('div'),names=['圈读','资料馆','技巧','历史','词典','卷子精读','蒙题模式','考试模式','听复习','操作']
 this.removed26=id=>reader?.contentWindow?.postMessage({kind:"erased26",id},"*");let reader=null,visible=5,article=dir+'/article25.json'
 root.style.cssText='position:relative;padding-left:68px!important;box-sizing:border-box;height:100%;overflow:hidden'
 rail.style.cssText='position:absolute;left:0;top:0;bottom:0;width:68px;display:flex;flex-direction:column;gap:2px;background:#123d39;padding:8px 4px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;scrollbar-width:none;box-sizing:border-box'
 const label=make('strong');label.textContent='砚山';label.style.cssText='text-align:center;color:#efdeb5;padding:10px 0;font-size:18px';label.style.flexShrink='0';rail.append(label)
 label.innerHTML='<svg viewBox="0 0 44 38" fill="none" width="38" style="display:block;margin:auto"><path d="M3 31L16 7l7 13 5-9 13 20H3M13 31l8-14 8 14" stroke="#efdeb5" stroke-width="2.5" stroke-linejoin="round"/><circle cx="32" cy="5" r="3" fill="#e3946c"/></svg>砚山';label.style.cursor='pointer';label.title='学习进度 · 每日任务 · 考试倒计时';label.tabIndex=0;label.setAttribute('role','button');label.onclick=()=>{this.closeLex?.();if(reader)reader.style.display='none';frame.style.display='block';respond({kind:'home34'})};label.onkeydown=ev=>{if(ev.key==='Enter')label.click()}
 let buttons=[]
 function select(i){visible=i;explain28(['圈读','资料馆','书架','','词典','精读','笔','笔','听复习'][i]);buttons.forEach((b,j)=>{b.style.background=i===j?'#39675f':'transparent';b.style.color=i===j?'white':'#c4d9d3'})}

 async function shelf27(){
 const {catalog,raws}=await collect(),books=[],links=[]
 for(let x of catalog){
 let raw=raws.get(x.path),mod='',refs=[],heading=''
 try{mod=FM(raw)?.module||''}catch{}
 if(!mod)mod=init.banks.flat().find(row=>row[0]===x.type)?.[6]||'题型方法'
 books.push({name:x.type,teacher:x.teacher,path:x.path,mod})
 for(let line of raw.split(/\r?\n/)){
 if(line.startsWith('# '))heading=line.slice(2).trim()
 let m=line.match(/^> \[\[([^|#\]]+)(?:#[^|\]]*)?\|(.+) · (选项[A-D]|题干|问题|坑点|蒙题技巧)\]\]　([^　]+)/)
 if(!m)continue
 let p=m[1]+'.md',k=map.q.findIndex(a=>a.includes(p));if(k<0)continue
 refs.push({k,i:map.q[k].indexOf(p),chapter:heading,title:m[2],pos:m[3],label:m[4],txt:line.slice(m[0].length).trim()})
 }
 links.push({path:x.path,refs})
 }
 return {books,links,catalog}
 }
  const link28=async (a,reply)=>{
  const link=String(a.target||'').trim(),source=String(a.source||'')
  if(!link||/[\u0000-\u001f]/.test(link))throw Error('链接为空或格式不正确')
  if(/^https?:\/\//i.test(link)&&a.kind==='link28'){let url=webUrl(link);if(!url)throw Error('链接无效');root.ownerDocument.defaultView.open(url,'_blank','noopener');return}
  if(/^[a-z][a-z0-9+.-]*:|^\/\//i.test(link))throw Error('仅支持库内文件和网页')
  const cache=this.app.metadataCache,hash=link.indexOf('#'),name=hash<0?link:link.slice(0,hash),anchor=hash<0?'':link.slice(hash)
  let file=name?(v.getAbstractFileByPath(name)||v.getAbstractFileByPath(name+'.md')||cache.getFirstLinkpathDest(name,source)):v.getAbstractFileByPath(source)
  if(!file&&name.startsWith('.')){
   let parts=source.split('/').slice(0,-1)
   for(let bit of name.split('/'))if(bit==='..')parts.pop();else if(bit&&bit!=='.')parts.push(bit)
   file=cache.getFirstLinkpathDest(parts.join('/'),source)
  }
  if(a.kind==='embed28'&&/\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(name)){
   let image=await image34(v,name,file)
   if(!image)throw Error('找不到引用图片')
   return reply({kind:'embedded28',rid:a.rid,image})
  }
  if(!file?.extension)throw Error('没有找到 '+link+'，请检查路径或刷新书架')
  if(a.kind==='link28'){
   if(a.read&&!anchor){if(editing28)throw Error('请先保存或取消当前章节编辑')
    const k=map.q.findIndex(q=>q.includes(file.path))
    if(k>=0){
     if(reader)reader.style.display='none'
     frame.style.display='block';select(5)
     return respond({kind:'nav25',ref:{k,i:map.q[k].indexOf(file.path),pos:'题干'}})
    }
    new Notice('该题尚未加载，已改为打开原文')
   }
   if(!anchor&&file.path.startsWith('题库/')&&file.extension==='md'){
    return this.app.workspace.getLeaf('tab').openFile(file,{state:{mode:'preview'}})
   }
   return this.app.workspace.openLinkText(file.path+anchor,source,true)
  }
  if(file.extension!=='md')throw Error('点击链接在 Obsidian 中查看附件')
  let text=await v.cachedRead(file)
  if(anchor){
   let data=cache.getFileCache(file),part=data&&require('obsidian').resolveSubpath(data,anchor)
   if(!part)throw Error('找不到标题或块 '+anchor)
   let first=part.block||part.current||part.start,after=part.next
   if(!first?.position)throw Error('该引用请在原文中查看')
   text=text.slice(first.position.start.offset,part.block?first.position.end.offset:after?.position.start.offset)
  }
  reply({kind:'embedded28',rid:a.rid,text,path:file.path})
 }
 const handleSkill28=(a,reply)=>link28(a,reply).catch(err=>{
  if(a.kind==='embed28')reply({kind:'embedded28',rid:a.rid,error:err.message})
  else new Notice(err.message)
 })
 const note28={书架:['按题型合并','从技巧文件夹读取老师与题型。同题型只放一张封面，切换老师后按章节名定位。','路径 → 老师 → 题型 → 章节','技巧/老师/题型.md','teacher · question_type · # 一级标题'],
  双链:['双链与引用','题名打开原文，精读按钮查找同一文件在试卷中的位置。嵌入在进入视野时读取。','当前文件 → 解析路径和锚点 → 在库内定位 → 显示内容','引用原文件，不复制笔记','[[路径|别名]] · #标题 · #^块 · ![[引用]]'],
  归档:['精读归档','读当前老师的技巧分类，按所选章节和标签写回，保存题目原句与回链。','题号 → 老师 → 章节 → 分类 → 原题回链','技巧/老师/题型.md','techPath · tags · chapter · label · txt'],
  精读:['卷子精读','按题库文件的题型匹配方法，单指左右换题。打开技巧卡片可归档。','卷名 → 题号 → 题型 → 老师笔记','题库/地区/年份/题号.md','question_no · question_type · techPath'],
  笔:['笔与手势','双指轻点在 380 毫秒内抬起，移动不超过 14 像素。单指横滑至少 64 像素，横向至少是纵向的 1.6 倍。','区分笔与手指 → 判断轨迹 → 匹配文字 → 标注或收词','插件目录/data.json 或 article25.json','pointerType · points · pen24'],
  圈读:['文章圈读','圈同一行的词后统一审核。擦除待审标注不会删掉已入库词。','选中原文 → 校正范围 → 统一收录 → 写入出处','考公词典/分类/词条.md','notes · pending · entry · parts'],
  资料馆:['资料馆','语录匹配习近平及指出、强调、提出、表示、讲话等提示词。中共会议与历史还会比对词典里的名称和别名。点击刷新后更新。','文档与解析 → 关键词 → 去重 → 日期排序','插件目录/archive33.json','text · part · date · aliases'],
  图推:['图推专项','按解析中的位置规律、数量规律、空间重构等词初分，排除「无明显」「没有明显」。一笔画归数量，对称性归属性。卷外图单独保存。','图形推理 → 题目图片 → 原题','资料馆/图推专项/卷外收集','question_type · 图片文件名'],
  词典:['词典','同名词条补充出处，新词默认待复习。','待审 → 查重 → 写入词条','考公词典/分类/词条.md','name · refs · review'],
  听复习:['听复习','按文件夹选择内容，根据今日任务累计进度。','选目录 → 提取段落 → 朗读 → 记录','插件目录/data.json','plan34 · days · goals']}
  Object.assign(note28,{
  馆藏文件:['馆藏文件','默认打开书架。单击侧面书封切换，点击中间书封进入圈读。展开笔记可定位原句。','获取文档 → 分组 → 切换书封 → 显示摘录','资料馆/来源网站/文章名.md · 插件目录/article25.json','page · chapters · notes · pending'],
  网页卡片:['网页卡片','先浏览官网，进入文章后下载。保留标题、列表、表格和链接；可下载的官网图片存为本地附件。','官网 → 具体文章 → 提取结构 → 保存 Markdown → 馆藏圈读','资料馆/网站名/年份/文章名.md','url · title · published · markdown · images · source'],
  图推方法:['图推方法研究','先读 tags，未命中时从解析匹配前三个候选规律，人工修改优先。考频按当前题目计数，薄弱分析仅用方法图内作答。','本库图推题 → tags 或解析候选 → 交叉图 / 立体图 → 改类与试做 → 保存研究记录','插件目录/graph30.json（保留上一版 graph30.json.bak）','path · tags · groups · notes · meta · historyMap；图片按需读取，不重复入存储'],
  粘贴收集:['粘贴收集','图片默认入卷外。地址按 bilibili.com、youtube.com、youtu.be、.mp4 等区分。正文先匹配会议、全会、大会，再识别图推、历史、政治资料。','识别剪贴板内容 → 分类 → 创建文件 → 显示路径','资料馆/粘贴收集 或 资料馆/图推专项/卷外收集','files · text/plain · 图片类型'],
  视频资源:['视频资源','合并收藏链接和资料馆内的 mp4、mov、webm、m4v 文件。','读取视频 → 卡片 → 打开链接或本地文件','资料馆/ · 插件目录/videos34.json','title · url · group · path'],
  习近平语录:['习近平语录','同句出现习近平，且其后 90 字内出现指出、强调、提出、表示、说、要求、讲话、阐述、谈到、认为、寄语、阐明、明确或冒号引号。可能含转述。','解析和库内原文 → 判断语境 → 会议和日期 → 手动刷新','插件目录/archive33.json','text · date · part · title'],
  中共重要会议:['中共重要会议','按会议词条集中的名称、别名和词典内重要会议目录匹配。只在点击刷新时重建汇总。','读会议词条 → 逐句检索 → 去重 → 排序',meetingFile33,'name · aliases · part · sort'],
  历史:['历史','从考公词典的历史、历史事件和中国历史目录匹配文件名、标题与别名。','读词典 → 找原句 → 标出处 → 日期排序','考公词典/历史事件/ 等目录','title · aliases · date · path'],
  表述演变:['表述演变','排除题面，合并圈读中主动摘入的表述。搜索可用空格分隔，选两条比较不同分句。','圈读摘入或刷新 → 搜主题 → 按日期 → 逐句对读','插件目录/article25.json · archive33.json','phrase28 · name · text · date'],
  历史四种读法:['历史四种读法','同一份纪年表按年、人物、国家和地点切换。未知日期单独展示。','导入纪年表 → 读取起止年 → 按视角分组','插件目录/article25.json','history · 起年 · 止年 · 人物 · 国家 · 地点'],
  相似例题:['相似例题','只找相同题型。优先显示解析中提到该章节的题目，未命中时列为同题型参考。','排除本题 → 比对题型 → 匹配解析 → 跳回原题','题库/地区/年份/题号.md','question_type · 解析 · question_no']
 })

 let dev28=null,locked28=false,last28='精读',lastPath29=''
 function explain28(key,path=''){
  if(!Object.hasOwn(note28,key))return
  last28=key;lastPath29=path
  if(!dev28||locked28)return
  let [title,why,flow,where,fields]=note28[key],body=dev28.lastChild
  body.replaceChildren()
  for(let [tag,t] of [['h4',title],['p',why],['div',flow],['h5','使用字段'],['code',fields],['h5','文件位置'],['code',path||where]]){
   let x=make(tag);x.textContent=t;if(tag==='div')x.style.cssText='color:var(--text-accent);font-weight:600;white-space:pre-line;line-height:1.55',x.textContent=t.split(' → ').join('\n ↓ \n')
   body.append(x)
  }
  if(!['习近平语录','中共重要会议','历史','表述演变','资料馆'].includes(key))return
  let details=make('details'),titleEl=make('summary'),input=make('textarea'),btn=make('button'),out=make('div')
  titleEl.textContent='查关键词与试匹配';titleEl.style.cssText='margin-top:14px;cursor:pointer;font-weight:600'
  input.placeholder='输入一句原文，只测试，不写入';input.style.cssText='width:100%;height:80px;margin:10px 0'
  btn.textContent='试匹配';out.style.cssText='white-space:pre-wrap;padding:8px 0'
  btn.onclick=async()=>{
   btn.disabled=true
   try{
    let text=input.value.trim().slice(0,3000)
    let {rows,terms}=await scan33(v,[],()=>{},{text})
    let type=key==='历史'?2:key==='中共重要会议'?1:0
    let list=terms.filter(x=>x.kind===type)
    out.textContent=(rows.length?rows.map(x=>['语录','会议','历史'][x.kind]+' · '+x.name+' · '+(x.date||'时间待考')).join('\n'):text?'未命中。可检查人名、引述词和别名。':'请输入原句后再测试。')+'\n\n'+(type?'词条及别名 · '+list.length+' 条\n'+list.map(x=>x.keys.join(' / ')).join('\n'):'原文、解析与圈读可匹配语录。题面不纳入语录。')
   }catch(err){out.textContent=err.message}finally{btn.disabled=false}
  }
  details.append(titleEl,input,btn,out);body.append(details)

 }
 function toggleDev28(){
  if(dev28){dev28.remove();dev28=null;root.classList.remove('dev29-open');return}
  dev28=make('div');dev28.style.cssText='position:absolute;right:14px;top:65px;width:min(284px,70%);background:var(--background-primary);box-shadow:0 6px 32px #0003;border:1px solid var(--background-modifier-border);border-radius:16px;z-index:105;padding:13px;font-size:13px;overflow-wrap:anywhere'
  let head=make('div'),body=make('div');head.textContent='⠿ 开发模式　';head.style.cssText='cursor:move;touch-action:none';body.style.cssText='max-height:55vh;overflow:auto'
  for(let [t,fn] of [['固定',e=>{locked28=!locked28;e.target.textContent=locked28?'跟随':'固定';if(!locked28)explain28(last28,lastPath29)}],['收起',e=>{body.hidden=!body.hidden;e.target.textContent=body.hidden?'展开':'收起'}],['×',toggleDev28]]){
   let b=make('button');b.textContent=t;b.onclick=fn;head.append(b)
  }
  head.onpointerdown=e=>{
   if(e.target!==head)return
   head.setPointerCapture(e.pointerId);let x=dev28.offsetLeft-e.clientX,y=dev28.offsetTop-e.clientY
   root.classList.remove('dev29-open')
   head.onpointermove=v=>{dev28.style.left=Math.max(0,Math.min(root.clientWidth-dev28.offsetWidth,x+v.clientX))+'px';dev28.style.top=Math.max(0,Math.min(root.clientHeight-50,y+v.clientY))+'px'}
   head.onlostpointercapture=()=>head.onpointermove=null
  }
  dev28.append(head,body);root.append(dev28);root.classList.add('dev29-open');locked28=false;explain28(last28,lastPath29)
 }

 const outside28='资料馆/图推专项/卷外收集'
 let graphCache28=[]
 async function resources28(a,reply){
  if(a.kind==='graphs28'){
   graphCache28=[]
   for(let [k,rows] of init.banks.entries())for(let [i,row] of rows.entries()){
    if(!/图形推理|图推/.test(row[0]))continue
    let pics=[...new Set([...([row[1],row[2],...row[3]].join('\n')).matchAll(/〔图:([^〕]+)〕/g)].map(x=>x[1]))]
    if(pics.length){let path=map.q[k][i],file=v.getAbstractFileByPath(path),cache=(file?this.app.metadataCache.getFileCache(file):null)||{};graphCache28.push({k,i,pics,year:init.papers[k].year,region:init.papers[k].region,paper:init.papers[k].name,tags30:[...(Array.isArray(cache.frontmatter?.tags)?cache.frontmatter.tags:[cache.frontmatter?.tags||'']),...(cache.tags||[]).map(t=>t.tag)].join(' '),stem:row[1],ask:row[2],options:row[3],answer:row[10],why:row[5],analysis:[...new Set([...row[5].matchAll(/〔图:([^〕]+)〕/g)].map(x=>x[1]))],title:init.papers[k].year+' '+init.papers[k].region+' · 第 '+row[8]+' 题',path})}
   }
   for(let f of v.getFiles().filter(f=>f.path.startsWith(outside28+'/')&&/\.(png|jpg|jpeg|gif|webp)$/i.test(f.path)))graphCache28.push({outside:true,pics:[f.path],title:f.basename,path:f.path})
   reply({kind:'graphs28',rows:graphCache28});return
  }
  if(a.kind==='graphImage28'){
   let x=graphCache28[a.index],file=x?.pics[a.part]||x?.analysis?.[a.part-x.pics.length]
   if(!file)return
   let image=await image34(v,file,x.outside?v.getAbstractFileByPath(file):null)
   reply({kind:'graphImage28',id:a.id,image});return
  }
   if(a.kind==='loadGraph30'){
    let path=dir+'/graph30.json',state=null
    if(await v.adapter.exists(path)){state=JSON.parse(await v.adapter.read(path));if(state.schema!==1||!Array.isArray(state.bank))throw Error('图推研究数据格式不符，请检查 '+path)}
    reply({kind:'loadedGraph30',state});return
   }
   if(a.kind==='saveGraph30'){
    let path=dir+'/graph30.json',state=a.state,raw=JSON.stringify(state)
    if(state?.schema!==1||!Array.isArray(state.bank)||!state.groups||typeof state.groups!=='object'||raw.length>12000000)throw Error('图推研究数据不完整或超过 12 MB，请先导出备份')
    if(await v.adapter.exists(path))await v.adapter.write(path+'.bak',await v.adapter.read(path))
    await v.adapter.write(path,raw);reply({kind:'savedGraph30',revision:a.revision,path});return
   }
   if(a.kind==='graphPictures30'){
    let x=graphCache28[a.index];if(!x||x.outside||x.path!==a.id)throw Error('题图来源已变化，请重新打开方法图')
    let images=[];for(let f of x.pics.slice(0,12)){let src=await image34(v,f);if(src)images.push(src)}
    reply({kind:'graphPictures30',id:a.id,images});return
   }
   const binary=a.buf instanceof ArrayBuffer
  const text=String(a.text||'').trim(),url=webUrl(text)
  let group=binary?outside28:/^https?:\/\/\S+$/i.test(text)&&url?'资料馆/粘贴收集/'+(/bilibili\.com|youtu\.be|youtube\.com|\.mp4\b/i.test(url)?'视频链接':'网页链接'):'资料馆/粘贴收集/'+(/会议|全会|大会/.test(text)?'会议资料':/图形推理|折纸盒|展开图|一笔画/.test(text)?'图推资料':/朝代|历史|遗址|战国|商鞅|河姆渡/.test(text)?'历史资料':/习近平|国务院|党中央|政府工作报告/.test(text)?'政治资料':'文字摘录')
  if(binary&&(!['png','jpeg','webp','gif'].includes(a.ext)||a.buf.byteLength>20*1024*1024))throw Error('请使用 20 MB 以内的 PNG、JPG、GIF 或 WebP')
  if(!binary&&(!text||text.length>500000))throw Error('请粘贴有效的正文或链接')
   let groupDir28=''
   for(let bit of group.split('/')){groupDir28+=(groupDir28?'/':'')+bit;if(!v.getAbstractFileByPath(groupDir28))await v.createFolder(groupDir28)}
   let path=groupDir28+'/'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+Math.random().toString(36).slice(-4)+'.'+(binary?a.ext:'md')
  if(binary)await v.createBinary(path,a.buf)
  else await v.create(path,'# '+group.split('/').pop()+'\n\n'+text+'\n')
  reply({kind:'collected28',path})
 }

 const icons27=['book-open','landmark','library','history','notebook-text','file-text','pencil','clipboard-list','headphones','circle-help']

 async function page25(i,focus,ok=false){
 if(editing28&&reader?.style.display!=='none')return new Notice('请先保存或取消当前章节编辑')
 if(!ok&&[5,6,7].includes(visible)&&[0,1,2,3,4].includes(i)&&frame.style.display!=='none'){respond({kind:'leave32',target:i});return}
 this.closeLex?.()
 if(reader)reader.style.display='none'
 frame.style.display='block';if(![5,6,7].includes(i)||![5,6,7].includes(visible))select(i)
 if(i===4)return this.openLex(null,focus)
 if([0,1,2,3].includes(i)){
 frame.style.display='none'
 let shelfData=i===2?await shelf27():null;if(visible!==i)return; if(!reader){
 let s=(await snapshot(v)).state,initial=await v.adapter.exists(article)?JSON.parse(await v.adapter.read(article)):{}
 reader=make('iframe');reader.title='圈读与资料馆';reader.setAttribute('sandbox','allow-scripts allow-downloads allow-popups')
 reader.srcdoc=(await v.adapter.read(dir+'/reader.html')).replace('/*reader25*/',()=>JSON.stringify({sites34,initial,entries:s.entries,folders:s.folders,i,shelfData}).replaceAll('<','\\u003c'))
 root.appendChild(reader)
 }else{reader.style.display='block';reader.contentWindow.postMessage({kind:'reader25',i,shelfData},'*')}
 return
 }
 respond({kind:'nav25',n:[-1,-1,3,-1,-1,0,1,2,4,5][i]})
 }
 names.push('开发模式');icons27.push('code-xml');names[2]='技巧宝典';;[5,0,1,2,4,6,7,8,10,9].forEach(i=>{let n=names[i];let b=make('button');b.textContent=n;b.style.cssText='display:flex;flex-direction:column;gap:4px;justify-content:center;align-items:center;flex:0 0 clamp(48px,calc((100dvh - 212px)/10),68px);min-height:48px;width:60px;font-size:12px;box-shadow:none;border:0;padding:0;border-radius:9px';let icon=make('span');require('obsidian').setIcon(icon,icons27[i]);icon.style.cssText='display:flex;--icon-size:20px';b.prepend(icon);b.setAttribute('aria-label',n);b.onclick=i===10?toggleDev28:()=>page25.call(this,i).catch(err=>{frame.style.display='block';new Notice(err.message)});rail.append(b);buttons[i]=b})
 select(5);root.appendChild(rail)
 let editing28=false,indexing33=false
 let activeRequest34=0,lastPage34=null
 let listener=ev=>{
 let a=ev.data
 if(!a||ev.source!==frame.contentWindow&&(!reader||ev.source!==reader.contentWindow))return
 const reply28=x=>ev.source.postMessage(x,'*')
 if(a.kind==='explain28'){explain28(a.key,a.path);return}
 if(a.kind==='link28'||a.kind==='embed28'){if(a.kind==='link28')explain28('双链',a.target);handleSkill28(a,reply28);return}
 if(ev.source===frame.contentWindow&&a?.kind==='go32'&&[0,1,2,3,4].includes(a.target)){page25.call(this,a.target,null,true).catch(err=>new Notice(err.message));return}
 if(ev.source===frame.contentWindow&&a?.kind==='active25'&&frame.style.display!=='none'&&visible!==8)select([5,6,7,2][a.n]??5)
 if(!reader||ev.source!==reader.contentWindow)return
 if(a.kind==='readerActive29'&&reader.style.display!=='none'&&[0,1,2].includes(a.i)){select(a.i);return}
 if(a.kind==='dev29'){toggleDev28();return}
 if(a.kind==='study29'){reader.style.display='none';frame.style.display='block';select(5);return}
 if(a.kind==='editing28'){editing28=!!a.busy;return}
 if(a.kind==='shelf28'){page25.call(this,2,null,true).catch(e=>new Notice(e.message));return}
 if(a.kind==='saveSkill28'){
  this.queue=this.queue.then(async()=>{
   if(!templates.includes(a.path))await updateCatalog()
   if(init.saved.templates?.[init.catalog.find(x=>x.path===a.path)?.id])throw Error('精读有未保存的技巧修改，请先处理')
   await execute({...a,kind:'section57'},response=>{
    reply28({...response,kind:'saved28'})
    for(let x of init.catalog)if(x.path===a.path)x.raw=response.raw
    respond({kind:'skillUpdate28',path:a.path,raw:response.raw})
   })
  }).catch(e=>reply28({kind:'saved28',path:a.path,error:e.message}));return
 }
 if(['collect28','graphs28','graphImage28','loadGraph30','saveGraph30','graphPictures30'].includes(a.kind)){
  this.queue=this.queue.then(()=>resources28.call(this,a,reply28)).catch(e=>reply28({kind:a.kind==='saveGraph30'?'savedGraph30':a.kind==='graphPictures30'?'graphPictures30':'resourceError28',revision:a.revision,id:a.id,error:e.message}));return
 }
 if(a.kind==='editWeb30'){
  this.queue=this.queue.then(async()=>{let close=await editWeb30(this.app,v,a.path,root,()=>reply28({kind:'refreshBooks37'}));this.clean58.push(close)}).catch(e=>new Notice(e.message));return
 }
 if(a?.kind==='original37'){try{original37(root,v,a.url,msg=>reader.contentWindow.postMessage(msg,'*'))}catch(err){new Notice(err.message)}return}
 if(['books34','fetch34','saveWeb34','export34','addVideo34','videos34','playVideo34','removeVideo34'].includes(a?.kind)){
  let reply=msg=>reader.contentWindow?.postMessage(msg,'*')
  if(a.kind==='fetch34'){
   activeRequest34=a.rid;lastPage34=null
   fetch34(a.url,root.ownerDocument).then(page=>{
    if(activeRequest34===a.rid){lastPage34=page;reply({kind:'web34',rid:a.rid,page})}
   }).catch(err=>reply({kind:'web34',rid:a.rid,error:err.message}))
   return
  }
  this.queue=this.queue.then(async()=>{
   if(a.kind==='export34'){
    let path=await save34(v,a.page)
    return new Notice('已保存至 '+path)
   }
   if(a.kind==='books34')return reply({kind:'books34',items:await books34(v)})
   if(a.kind==='saveWeb34'){
    if(a.rid!==activeRequest34||!lastPage34)throw Error('请重新打开文章')
    let path=await save34(v,lastPage34),book=(await books34(v)).find(x=>x.path===path)
    if(!book)throw Error('已保存，请重新打开资料馆')
    return reply({kind:'web34',rid:a.rid,book})
   }
   let file=dir+'/videos34.json',list=await v.adapter.exists(file)?JSON.parse(await v.adapter.read(file)):[]
   let local=v.getFiles().filter(f=>/^资料馆\/.+\.(mp4|mov|webm|m4v)$/i.test(f.path))
   if(a.kind==='playVideo34'){
    let video=local.find(x=>x.path===a.path)
    if(video)return this.app.workspace.getLeaf(true).openFile(video)
    throw Error('未找到视频')
   }
   if(a.kind==='addVideo34'){
    let url=webUrl(a.url.trim()),title=a.title.trim(),group=a.group.trim()||'视频链接'
    if(!url||!title)throw Error('请填写标题和完整视频链接')
    if(list.some(x=>x.url===url))throw Error('已收藏该链接')
    list.unshift({title,group,url})
   }
   if(a.kind==='removeVideo34')list=list.filter(x=>x.url!==a.url)
   if(a.kind!=='videos34')await v.adapter.write(file,JSON.stringify(list))
   reply({kind:'video34',list:[...list,...local.map(x=>({title:x.basename,group:x.parent.path,path:x.path}))]})
  }).catch(err=>{new Notice(err.message);reply({kind:a.kind==='saveWeb34'?'web34':'video34',rid:a.rid,error:err.message})})
  return
 }

 if(['load33','scan33','terms33','source33'].includes(a?.kind)){
  const reply=obj=>reader?.contentWindow?.postMessage(obj,'*'),cache=dir+'/archive33.json'
  ;(async()=>{
   if(a.kind==='source33'){
    const f=v.getAbstractFileByPath(a.path)
    if(f?.extension==='md')await this.app.workspace.getLeaf(true).openFile(f)
    else new Notice('原文已移动，请刷新汇总')
    return
   }
   if(a.kind==='terms33')return this.app.workspace.getLeaf(true).openFile(await terms33(v))
   if(indexing33)return
   if(a.kind==='load33'){
    if(await v.adapter.exists(cache)){
     let index=JSON.parse(await v.adapter.read(cache))
     if(!indexing33)reply({kind:'index33',index})
    }
    return
   }
   indexing33=true
   try{
    let index=await scan33(v,a.articles,(i,n)=>reply({kind:'progress33',text:'正在读取 '+i+' / '+n}))
    await v.adapter.write(cache,JSON.stringify(index))
    reply({kind:'index33',index})
   }finally{indexing33=false}
  })().catch(err=>reply({kind:'index33',error:'资料馆 · '+err.message}))
  return
 }

 if(a?.kind==='back27'){reader.style.display='none';frame.style.display='block';select(5);respond({kind:'nav25',ref:a.ref});return}
 if(a?.kind==='edit27'){if(v.getAbstractFileByPath(a.path)&&a.path.startsWith('技巧/'))this.app.workspace.openLinkText(a.path,'',true);return}
 if(a?.kind==='lex27'){page25.call(this,4,a.id);return}
 if(a?.kind==='read25'&&typeof a.text==='string'){silence();if(a.text)speak({text:a.text,rate:1});else new Notice('还没有摘录');return}
 if(a?.kind==='store25')this.queue=this.queue.then(()=>v.adapter.write(article,JSON.stringify(a.state))).catch(err=>new Notice('圈读笔记未保存 '+err.message))
 if(a?.kind==='collectArticle25')this.queue=this.queue.then(async()=>{
 let saved=await collect23(v,dir,init,a.items,true)
 reader.contentWindow.postMessage({kind:'articleOK',saved,entries:(await snapshot(v)).state.entries},'*')
 }).catch(err=>reader.contentWindow.postMessage({kind:'articleError',error:err.message},'*'))
 }
 bus58.addEventListener('message',listener);this.clean58.push(()=>bus58.removeEventListener('message',listener))
}

 }
}
module.exports=class extends Plugin{
 onload(){
 // Legacy question exports refer to a different attachment root. Repair only the
 // reading view, keeping the original Markdown and its offsets intact.
 this.registerMarkdownPostProcessor((el,ctx)=>{
  if(!ctx.sourcePath.startsWith('题库/'))return
  for(let img of el.querySelectorAll('img[src]')){
   let src=img.getAttribute('src')
   try{src=decodeURIComponent(src)}catch{continue}
   let match=src.match(/(?:^|\/)90-图片\/(题目图|公式图)\/([^/?#]+\.(?:png|jpe?g|webp|gif))(?:[?#].*)?$/i)
   if(!match||/^https?:/i.test(src))continue
   let vault=this.app.vault,path=match[1]+'/'+match[2]
   if(vault.getAbstractFileByPath('90-图片/'+path))continue
   let file=vault.getAbstractFileByPath('题库图片/'+path)
   if(file?.extension)img.src=vault.getResourcePath(file)
  }
 })
 this.app.workspace.onLayoutReady(()=>{
 const {workspace,vault}=this.app
 for(let leaf of workspace.getLeavesOfType('markdown')){
 let state=leaf.getViewState(),p=state.state?.file
 if(typeof p!=='string'||vault.getAbstractFileByPath(p))continue
 let next=p==='知识库/数量关系/数学运算回想练习.md'?'技巧/花生/数学运算.md':p.startsWith('知识库/政治理论/')?p.replace('知识库/','理论体系/'):''
 if(next&&vault.getAbstractFileByPath(next))leaf.setViewState({...state,state:{...state.state,file:next},active:false}).catch(()=>new Notice('原标签页已迁移，请打开 '+next))
 }
 })
 this.registerView(TYPE,leaf=>new Study(leaf,this))
 let open=async()=>{let w=this.app.workspace,l=w.getLeavesOfType(TYPE)[0];if(!l){l=w.getLeaf('tab');await l.setViewState({type:TYPE,active:true})}await w.revealLeaf(l);return l}
 this.addCommand({id:'open-reading',name:'打开题型精读',callback:open})
 this.addCommand({id:'open-lexicon',name:'打开考公词典',callback:async()=>{let l=await open();if(l.view.openLex)await l.view.openLex(null);else l.view.pendingLex=true}})
 this.addCommand({id:'listen-review',name:'听复习 · 技巧与词条',callback:async()=>{let l=await open();if(l.view.listen){l.view.closeLex?.();await l.view.listen();}else l.view.pendingReview=true}})
 this.addCommand({id:'open-three',name:'打开砚山三模式漫游',callback:open})
 this.addRibbonIcon('book-open','砚山 · 三模式漫游',open)
 }
}
