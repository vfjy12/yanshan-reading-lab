const {Plugin,ItemView,Notice,parseYaml}=require('obsidian')
const {Platform,arrayBufferToBase64}=require('obsidian')
const ios59=!!Platform?.isIosApp,win59=!Platform?.isMobile&&typeof process!=='undefined'&&process.platform==='win32'
const TYPE='yanshan-reading-lab'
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
 result.push('<!-- ys:refs -->',...matched.map(x=>'> [['+x.target+'|'+clean(x.title)+' · '+x.pos+']]　'+clean(x.label)+'　'+clean(x.txt).slice(0,180)),'<!-- /ys:refs -->')
 }
 for(let line of lines){
 if(/^(\x60{3,}|~{3,})/.test(line))fence=!fence
 if(!fence&&/^# /.test(line)){flush();chapter=line.slice(2).trim()}
 result.push(line)
 if(!fence&&['关键词','关键句'].includes(chapter)&&line.startsWith('- '))flush(line.slice(2).trim())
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
function attachLex(view,frame,root,v,dir,respond,map,known,init){
 let lex=null,last=null,active=false,inline=false;const prefs=dir+'/collection.json'
 function back(){lex?.remove();lex=null;frame.style.display='block';active=false}
 async function open(payload){
 let html=await v.adapter.read(dir+'/dictionary.html'),snap=await snapshot(v)
 inline=!!payload;let pref=await v.adapter.exists(prefs)?JSON.parse(await v.adapter.read(prefs)):{};last=snap;lex?.remove();lex=root.ownerDocument.createElement('iframe');lex.setAttribute('sandbox','allow-scripts allow-downloads');lex.title='考公词典'
 let qs={},paths={q:[[],[]]}
 let k=init.papers.findIndex(x=>x.key==='P-HN-2023-3b012ef0b6')
 if(k>=0)init.banks[k].forEach((row,i)=>{qs[row[8]]=row;paths.q[1][row[8]-1]=map.q[k][i]})
 lex.srcdoc=html.replace('/*LEX_INIT*/',()=>JSON.stringify({state:snap.state,payload,pref,pad59:ios59,qs,paths}).replaceAll('<','\\u003c'))
 if(inline){root.style.position='relative';lex.style.cssText='position:absolute;inset:0;z-index:10;background:transparent;width:100%;height:100%;border:0';lex.title='精读收词'}else frame.style.display='none';root.appendChild(lex);active=true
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

 if(msg.kind!=='saveLex')return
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
 if(inline){back();new Notice('已保存到考公词典 · '+x.name);return}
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

 const execute=async msg=>{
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
 if(['关键词','关键句'].includes(heading))for(let link of [...links]){
 let idx=content.findIndex(x=>x.startsWith('- ')&&link.includes(']]　'+x.slice(2).trim()+'　'))
 if(idx>=0){content.splice(idx+1,0,link);links.splice(links.indexOf(link),1)}
 }
 let replacement=['# '+heading,meta,content.join('\n'),...links].filter(Boolean).join('\n\n')
 lines.splice(first,last-first,...(j<0?['']:[]),replacement,'')
 let next=lines.join(raw.includes('\r\n')?'\r\n':'\n')
 if(trimRefs(next).split(/^\s*# /m).length<starts.length+1)throw Error('章节结构不完整')
 await v.adapter.write(dir+'/section-backup.json',JSON.stringify({path,old,time:Date.now()}))
 await applyBatch(v,[{path,old,next}])
 known.set(path,next)
 return respond({kind:'sectionSaved57',path,heading,raw:trimRefs(next)})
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
 if(msg.kind==='speak')return speak(msg)
 if(msg.kind==='silence')return silence()
 if(msg.kind==="lexicon"){let a=msg.payload;if(a&&map.q[a.paper]?.[a.i]){a.path=map.q[a.paper][a.i];a.title=init.papers[a.paper].title;a.no=init.banks[a.paper][a.i][8]}return this.openLex(a)}
 if(msg.kind==='draft'){await this.plugin.saveData({...msg.data,ids58:init.saved.ids58,unmatched58:init.saved.unmatched58});return}
 if(msg.kind==='open'){if((known.has(msg.path)||readable.has(msg.path)||msg.path.startsWith(ROOT))&&v.getAbstractFileByPath(msg.path))await this.app.workspace.openLinkText(msg.path+(msg.heading&&typeof msg.heading==='string'?'#'+msg.heading:''),'',true);else new Notice('还没有此笔记，请先确认写入。');return}
 if(msg.kind!=='write')return
 let changes=[]
 for(let x of msg.entries){
 if(x.path.startsWith('题库/')&&!v.getAbstractFileByPath(x.path))throw Error('原题已移除，请刷新题库')
 if((x.path.startsWith('技巧/')&&!templates.includes(x.path))||!known.has(x.path)||changes.some(y=>y.path===x.path))throw Error('未知或重复的笔记路径')
 let old=known.get(x.path),next=templates.includes(x.path)?prepareTemplate(x.raw,x.refs):questionBody(old,x)
 if(next!==old)changes.push({path:x.path,old,next})
 }
 if(changes.length){
 let backup=dir+'/last-backup.json'
 await v.adapter.write(backup,JSON.stringify({time:new Date().toISOString(),files:changes.map(({path,old})=>({path,old}))}))
 await applyBatch(v,changes)
 for(let c of changes)known.set(c.path,c.next)
 }
 respond({kind:'written',n:changes.length})
 }
 let receive58=event=>{
 if(event.source!==frame.contentWindow||!event.data?.kind)return
 if(event.data.kind==='pic58'){
 let n=event.data.n
 if(typeof n!=='string'||!/^[\w.-]+\.(png|jpg|jpeg|webp|gif)$/i.test(n))return
 let file=v.getAbstractFileByPath('题库图片/'+(n.startsWith('formula')?'公式图/':'题目图/')+n)
 let send=url=>respond({kind:'img58',n,url})
 if(!file)return send('')
 v.readBinary(file).then(buf=>send('data:image/'+n.split('.').pop().replace(/^jpg$/,'jpeg')+';base64,'+(arrayBufferToBase64?arrayBufferToBase64(buf):btoa(Array.from(new Uint8Array(buf),n=>String.fromCharCode(n)).join(''))))).catch(()=>send(''))
 return
 }

 let msg=event.data
 this.queue=this.queue.then(()=>execute(msg)).catch(err=>{respond({kind:'failed',message:err.message});new Notice('砚山：'+err.message,9000)})
 }
 const bus58=root.ownerDocument.defaultView;bus58.addEventListener('message',receive58);this.clean58.push(()=>bus58.removeEventListener('message',receive58))
 frame.srcdoc=html.replace('/*YS_INIT*/',()=>JSON.stringify(init).replaceAll('<','\\u003c'));root.appendChild(frame);if(this.pendingLex){this.pendingLex=false;await this.openLex(null)}
 }
}
module.exports=class extends Plugin{
 onload(){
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
