let groups28=[],module28='',query28='',edit28=null
function parts28(raw){
 let out=[],code='',body=[]
 function finish(){if(out.length)out.at(-1)[1]=body.join('\n').replace(/<!-- ys:skill .*? -->/g,'').trim();body=[]}
 for(let line of raw.replace(/^---\r?\n[\s\S]*?\n---\r?\n/,'').split(/\r?\n/)){
  let z=line.match(/^ {0,3}(\x60{3,}|~{3,})/)
  if(z)code=code?(code===z[1][0]?'':code):z[1][0]
  let h=!code&&line.match(/^#\s+(.+)/)
  if(h){finish();out.push([h[1].trim(),''])}else body.push(line)
 }
 finish();return out
}
function canLeave28(){
 if(!edit28)return true
 if(edit28.saving||$('#body28')?.value!==edit28.before){tell('请先保存或取消当前章节的编辑');return false}
 edit28=null;return true
}
function shelf(){
 if(!canLeave28())return
 let books=DATA.books,teachers=[...new Set(books.map(x=>x.teacher))],mods=[...new Set(books.map(x=>x.mod))]
 if(!teachers.includes(filter))filter=''
 if(!mods.includes(module28))module28=''
 function select(label,arr,current,change){return '<select aria-label="'+label+'" onchange="'+change+'=this.value;shelf()"><option value="">'+label+'</option>'+arr.map(t=>'<option '+(t===current?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'}
 full(3,'技巧宝典',b('推理第一步','practiceLogic()','on')+b('刷新书架','parent.postMessage({kind:"shelf28"},"*")','on'),'<div class="title"><h1>我的技巧书架</h1><small id="count28"></small></div><div class="ys-tabs28">'+select('全部模块',mods,module28,'module28')+select('全部老师',teachers,filter,'filter')+'<input type="search" placeholder="搜题型、老师或章节" value="'+esc(query28)+'" oninput="query28=this.value;grid28()"></div><div class="grid ys-grid28" id="grid28"></div>')
 grid28()
}
function practiceLogic(){
 const library=[],book=true,e=esc,pop=(t,h)=>modal(t,'<div style="display:grid;gap:10px;line-height:1.65">'+h+'</div>')
 for(let x of DATA.init22.catalog.filter(x=>x.type==='逻辑判断')){
 for(let chunk of x.raw.split(/^# /m).slice(1)){
 let [name,...lines]=chunk.split('\n')
 library.push({...x,virtual:true,skillType:x.type,skillTitle:name.trim(),raw:lines.join('\n').replace(/<!-- ys:skill .*? -->/,'')})
 }}
 function showSkill(k){const x=library[k];pop(x.skillTitle,'<p style="white-space:pre-line">'+esc(x.raw)+'</p>'+b('返回题型','reasoningHome()'))}

function reasoningCards(){
 return library.filter(x=>x.virtual&&x.skillType==='逻辑判断'&&x.teacher==='推理研习').map(x=>{
 const line=k=>x.raw.split(/\r?\n/).find(s=>s.startsWith(k))?.slice(k.length).trim()||''
 return {x,keys:line('识别词：').split('、').filter(Boolean),step:line('- '),test:line('? '),answer:line('推导：'),trap:line('易错：')}
 })
}
function reasoningHome(group='全部'){
 const cards=reasoningCards(), current=!book&&q()[0]==='逻辑判断',stem=current?q().slice(1,3).join(' '):''
 const hits=cards.map((c,i)=>({i,words:c.keys.filter(w=>stem.includes(w))})).filter(z=>z.words.length).sort((a,b)=>b.words.join('').length-a.words.join('').length)
 const groups=['全部',...new Set(cards.map(c=>c.x.skillTitle.split('｜')[0]))]
 const row=(i,w='')=>b(e(cards[i].x.skillTitle)+(w?'　<small>'+e(w)+'</small>':''),'reasoningShow('+i+')','choice')
 let top=current&&group==='全部'?(hits.length?'<small>题干线索 · 仅按字面匹配，请先判断是否适用</small>'+hits.slice(0,3).map(h=>row(h.i,h.words.join('、'))).join(''):'<small>未找到明确线索，请按题型选择。</small>'):''
 pop('推理第一步',cards.length?top+'<div class="flex wrap">'+groups.map(g=>b(e(g),'reasoningHomeByIndex('+groups.indexOf(g)+')',g===group?'on':'quiet')).join('')+'</div>'+cards.map((c,i)=>group==='全部'||c.x.skillTitle.startsWith(group+'｜')?row(i):'').join(''):'请在「技巧/推理研习」放入逻辑判断笔记，关闭窗口后刷新技巧。')
 D.scrollTop=0
}
function reasoningShow(i,reveal=false){
 const cards=reasoningCards(),c=cards[i]
 if(!c)return reasoningHome()
 const family=c.x.skillTitle.split('｜')[0]
 const refs=library.map((x,k)=>[x,k]).filter(([x])=>x.skillType==='逻辑判断'&&x.teacher!=='推理研习'&&({真假:/真假|矛盾|假设法/,翻译:/条件|前推后|后推前|除非|德摩根/,集合:/直言|三段论/,验证:/代入法|反例/,排序:/排序|代入法/,分组:/假设法|正推/,匹配:/代入法|假设法/}[family])?.test(x.skillTitle))
 pop(e(c.x.skillTitle),'<small>第一步</small><p>'+e(c.step)+'</p><small>自测 · 先口答</small><p>'+e(c.test)+'</p>'+
 (reveal?'<div class="chapter stack"><strong>'+e(c.answer)+'</strong><span>易错　'+e(c.trap)+'</span></div>'+b('下一题','reasoningShow('+((i+1)%cards.length)+')','on')+
 refs.slice(0,2).map(([x,k])=>b(e(x.teacher+' · '+x.skillTitle),'showSkillLogic('+k+')','quiet')).join(''):b('看推导与易错点','reasoningShow('+i+',true)','on'))+
 b('返回题型','reasoningHome()','quiet'))
 D.scrollTop=0
}

function reasoningHomeByIndex(i){reasoningHome(['全部',...new Set(reasoningCards().map(c=>c.x.skillTitle.split('｜')[0]))][i])}


 Object.assign(window,{reasoningHome,reasoningHomeByIndex,reasoningShow,showSkillLogic:showSkill})
 reasoningHome()
}
function grid28(){
 let groups=new Map(),n=0
 DATA.books.forEach((x,i)=>{
  if(filter&&filter!==x.teacher||module28&&module28!==x.mod||![x.name,x.teacher,x.mod,...x.ch.map(c=>c[0])].join(' ').includes(query28.trim()))return
  let key=x.name.trim().replace(/题$/,'')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(i);n++
 })
 groups28=[...groups.values()]
 $('#count28').textContent=groups.size+' 个题型 · '+n+' 份方法笔记 · 同一题型切换老师阅读'
 $('#grid28').innerHTML=groups28.map((ids,j)=>{
  let x=DATA.books[ids[0]],t=ids.map(i=>DATA.books[i].teacher)
  return b(art+'<span>'+esc(x.mod)+'　/　'+(ids.length===1?x.ch.length+' 章':ids.length+' 位老师')+'</span><h2>'+esc(x.name)+'</h2><span>'+esc(t.slice(0,3).join(' · '))+(t.length>3?' 等':'')+'</span>','openGroup28('+j+')','book" style="--bg:'+covers37[j%covers37.length])
 }).join('')||'<p>未找到对应的技巧，可以清除筛选后再试。</p>'
}
function openGroup28(i){book=groups28[i][0];card=0;readBook()}
function switchTeacher28(i){
 if(!canLeave28())return
 let title=DATA.books[book].ch[card]?.[0];book=i;card=Math.max(0,DATA.books[i].ch.findIndex(c=>c[0]===title));readBook()
}
function section28(i){if(canLeave28()){card=i;bookMode=1;readBook()}}
function readBook(){
 let x=DATA.books[book],n=x.ch.length
 if(!n)return shelf()
 if(card>=n)card=0
 let group=DATA.books.map((y,i)=>[y,i]).filter(([y])=>y.name.trim().replace(/题$/,'')===x.name.trim().replace(/题$/,''))
 let tabs='<div class="ys-tabs28">'+group.map(([y,i])=>b(esc(y.teacher),'switchTeacher28('+i+')',book===i?'solid':'')).join('')+'</div>'
 let nav='<div class="apart"><select style="max-width:54%" onchange="section28(+this.value)">'+x.ch.map(([h],i)=>'<option value="'+i+'" '+(card===i?'selected':'')+'>'+esc(h)+'</option>').join('')+'</select>'+b('上一章','section28('+(card+n-1)%n+')')+b('下一章','section28('+(card+1)%n+')','on')+'</div>'
 let body=x.ch.map(([h,t],i)=>{
  if((bookMode||edit28)&&card!==i)return ''
  return '<section style="margin:22px 0;border-top:1px solid var(--line);padding-top:16px"><div class="apart"><small>章节 '+(i+1)+' / '+n+'</small>'+(edit28?'':b('编辑本章','editBook27('+i+')','mini'))+'</div><h2>'+esc(h)+'</h2><div class="text28">'+skill28(t,x.path)+'</div><div class="refs28" data-index="'+i+'"></div></section>'
 }).join('')
 let editor=edit28?'<div class="ys-edit28"><b>编辑本章 · '+esc(x.teacher)+'</b><p>'+esc(x.path)+'</p><textarea id="body28" aria-label="章节原文">'+esc(edit28.before)+'</textarea><div class="apart">'+b('取消编辑','cancel28()')+b('保存章节','save28()','solid')+'</div></div>':''
 full(3,x.name,b('‹ 书架','shelf()')+(edit28?'':b('文档','bookMode=0;readBook()',!bookMode?'on':'')+b('卡片','bookMode=1;readBook()',bookMode?'on':'')+b('编辑原文','editBook27(card)','solid'))+b('在 OB 打开','parent.postMessage({kind:"edit27",path:DATA.books[book].path},"*")'),tabs+'<div class="'+(edit28?'ys-pair28':'')+'"><article><div class="hero">'+art+'<small>'+esc(x.teacher)+'　/　'+esc(x.mod)+'</small><h1>'+esc(x.name)+'</h1></div><div class="body">'+(edit28?'':nav)+body+'</div></article>'+editor+'</div>')
 for(let box of document.querySelectorAll('.refs28')){
  let h=x.ch[+box.dataset.index][0],used=new Set()
  for(let li of box.previousElementSibling.querySelectorAll('li')){
   let label=li.querySelector('strong')?.textContent||li.textContent.trim()
   li.insertAdjacentHTML('beforeend',links25(x,h,label,used))
  }
  box.innerHTML=links25(x,h,null,used)
 }
 if(edit28){
  let input=$('#body28'),timer
  input.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(input.isConnected) $('.text28').innerHTML=skill28(input.value,x.path)},150)}
 }
}
function editBook27(i){
 let x=DATA.books[book];card=i
 edit28={path:x.path,before:x.ch[i][1],heading:x.ch[i][0],expected:DATA.init22.catalog.find(y=>y.path===x.path).raw}
 readBook()
}
function cancel28(){if(!edit28.saving){edit28=null;readBook()}}
function save28(){
 if(edit28.saving)return
 edit28.saving=true;$('#body28').readOnly=true
 parent.postMessage({kind:'saveSkill28',path:edit28.path,expected:edit28.expected,heading:edit28.heading,body:$('#body28').value,add:false},'*')
}
addEventListener('message',ev=>{
 let m=ev.data
 if(ev.source!==parent||m?.kind!=='saved28'||!edit28||edit28.path!==m.path)return
 if(m.error){edit28.saving=false;$('#body28').readOnly=false;return tell(m.error)}
 DATA.init22.catalog.find(y=>y.path===m.path).raw=m.raw
 edit28=null;syncBooks25();readBook();tell('已保存到 '+m.path)
})
