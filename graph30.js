// This UI is a sandboxed child. All vault access goes through the reader bridge.
let ready30=false,revision30=0,pendingSave30=new Map(),excluded30=[],sourceRows30=[],imageCache30=new Map(),imageRequests30=new Set()
const send30=(kind,data={})=>parent.postMessage({kind,...data},'*')
function snapshot30(){
 const trim=q=>{let {imgs,files,index30,...rest}=q;return {...rest,imgs:q.path?[]:(imgs||[])}}
 return {schema:1,groups,aliases,bank:bank.map(trim),notes,tree,historyMap,meta,excluded:excluded30}
}
save=function(){
 if(!ready30)return Promise.resolve(false)
 $('status').textContent='正在保存到本库…'
 let revision=++revision30
 return new Promise(resolve=>{let timer=setTimeout(()=>{pendingSave30.delete(revision);$('status').textContent='保存尚未确认，请先导出研究备份';resolve(false)},15000);pendingSave30.set(revision,v=>{clearTimeout(timer);resolve(v)});send30('saveGraph30',{revision,state:snapshot30()})})
}
removeQ=function(){let q=list[page];if(!q)return;if(q.path)excluded30.push(q.path);bank=bank.filter(x=>x!==q);pool=pool.filter(x=>x!==q);save();draw()}
function restoreRemoved30(){for(let q of sourceRows30)if(excluded30.includes(q.path)&&!bank.some(x=>x.path===q.path)){bank.push(q);pool.push(q)}excluded30=[];save();options();draw()}
function ensureImages30(q,container){
 if(!q?.path||!container)return
 const key=q.id,images=imageCache30.get(key)
 if(images){q.imgs=images;container.replaceChildren();for(let src of images){let im=new Image();im.src=src;im.onclick=()=>{$('big').src=src;$('zoom').showModal()};container.append(im)}return}
 container.textContent='正在读取本库题图…'
 if(!imageRequests30.has(key)){imageRequests30.add(key);send30('graphPictures30',{id:key,index:q.index30})}
}
const showBase30=show
show=function(){
 showBase30();let q=list[page];if(!q?.path)return
 ensureImages30(q,$('pics'))
 let a=document.createElement('button');a.textContent='回到原题精读';a.onclick=()=>send30('graphOriginal30',{path:q.path});$('actions').prepend(a)
}
const paintBase30=paint
paint=function(limit=30){
 paintBase30(limit)
 for(let [i,button]of [...$('cards').children].entries()){
  let q=shown[i];if(!q?.path)continue
  let box=document.createElement('div');box.className='thumb30';button.prepend(box)
  let cached=imageCache30.get(q.id)
  if(cached){let im=new Image();im.src=cached[0];box.append(im)}
  else{box.textContent='题图';box.dataset.image30=q.id;box.dataset.index30=q.index30;observe30.observe(box)}
 }
}
const observe30=new IntersectionObserver(entries=>{
 for(let e of entries)if(e.isIntersecting){let el=e.target;observe30.unobserve(el);let id=el.dataset.image30;if(!imageRequests30.has(id)){imageRequests30.add(id);send30('graphPictures30',{id,index:+el.dataset.index30})}}
})
addEventListener('message',ev=>{
 if(ev.source!==parent)return
 let m=ev.data
 if(m?.kind==='startGraph30'&&!ready30){
  let data=m.state||{};groups={...groups,...data.groups,'待确认':['解析未命中']};aliases={...aliases,...data.aliases};notes=data.notes||{};tree=data.tree||{};historyMap=data.historyMap||{};meta=data.meta||{};excluded30=data.excluded||[]
  let old=new Map((data.bank||[]).map(q=>[q.path||q.id,q]))
  pool=m.rows.map(q=>{let prior=old.get(q.path);let tags=prior?.tags||matchTags(q.tagText||'');if(!tags.length)tags=q.hints.length?q.hints:['解析未命中'];return {...q,...prior,id:q.path,path:q.path,index30:q.index30,body:q.body,why:q.why,ans:q.ans,title:q.title,year:q.year,region:q.region,imgs:[],tags}})
  sourceRows30=pool.slice();pool=pool.filter(q=>!excluded30.includes(q.path));bank=[...pool,...(data.bank||[]).filter(q=>!q.path)];demos=[];ready30=true
  document.querySelector('header h1').textContent='图推方法研究';document.querySelector('header .chip').textContent='本库真题'
  document.querySelector('header nav:last-child').innerHTML='<button onclick="backup()">导出研究备份</button><button onclick="restoreRemoved30()">恢复移除题目</button><button onclick="rule()">＋ 添加规律</button>'
  $('manage').querySelector('button:last-child').remove()
  $('libraryHead').nextElementSibling.querySelector('.row button').remove()
  $('shelf').querySelector('.tip').textContent='本库题图按需读取。可拖放题卡到方法格，也可先选题卡再点方法格。'
  $('shelf').querySelector('nav').hidden=true
  document.querySelector('footer').lastChild.textContent='方法分类、备注与本页作答保存在当前库。薄弱分析仅统计此方法图内作答。'
  options();toggleLib(false);dim=m.mode==='space'?3:2;metric=m.mode==='weak'?2:m.mode==='frequency'?1:0;draw();dashboard()
  $('status').textContent='已读取 '+pool.length+' 道题。解析分类为候选，可编辑 / 改分类。'
 }
 if(m?.kind==='graphPictures30'){
  imageRequests30.delete(m.id)
  if(m.error){if(list[page]?.id===m.id&&$('pics'))$('pics').textContent=m.error;return}
  if(!m.images.length){if(list[page]?.id===m.id&&$('pics'))$('pics').textContent='未找到题图，请检查附件同步。';return}
  imageCache30.set(m.id,m.images);for(let q of [...bank,...pool])if(q.id===m.id)q.imgs=m.images
  if(list[page]?.id===m.id)ensureImages30(list[page],$('pics'))
  for(let el of document.querySelectorAll('[data-image30]'))if(el.dataset.image30===m.id){el.replaceChildren();let im=new Image();im.src=m.images[0];el.append(im)}
 }
 if(m?.kind==='savedGraph30'){pendingSave30.get(m.revision)?.(!m.error);pendingSave30.delete(m.revision);if(m.revision===revision30)$('status').textContent=m.error?'保存失败：'+m.error:'已保存到本库 · '+m.path}
})
send30('readyGraph30')
