// One renderer for the library and question panels. Only the host can open a link.
const skill28=(()=>{
 const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const html=new marked.Marked({breaks:true,extensions:[{
  name:'wiki28',level:'inline',start:s=>s.search(/!?\[\[/),
  tokenizer(s){let m=s.match(/^(!?)\[\[([^\]\n]+?)\]\]/);if(m)return {type:'wiki28',raw:m[0],inner:m[2],embed:!!m[1]}},
  renderer(t){let [path,...alias]=t.inner.split('|'),title=alias.join('|').trim()||path.split('/').pop().replace(/\.md(?=#|$)/i,'')
   return '<a href="'+esc(path.trim())+'" data-embed="'+Number(t.embed)+'">'+esc(title)+'</a>'}
 }]})
 function render(raw,source='',depth=0){
  let formulas=[],tpl=document.createElement('template')
  raw=String(raw||'').replace(/^\uFEFF?---\r?\n[\s\S]*?\n---\r?\n/,'').replace(/\$\$([\s\S]*?)\$\$/g,(_,s)=>'YSFORMULA'+(formulas.push(s)-1)+'END')
  tpl.innerHTML=html.parse(raw)
  for(let el of tpl.content.querySelectorAll('*')){
   let tag=el.tagName,link=tag==='A'||tag==='IMG',url=link&&(el.getAttribute(tag==='A'?'href':'src')||'').trim(),embed=tag==='IMG'||el.getAttribute('data-embed')==='1'
   if(!/^(H[1-6]|P|BR|STRONG|EM|B|I|SPAN|BLOCKQUOTE|UL|OL|LI|CODE|PRE|TABLE|TR|TD|TH|THEAD|TBODY|HR|DEL|A|IMG|MARK|SUB|SUP|DIV)$/.test(tag)){el.replaceWith(document.createTextNode(el.textContent));continue}
   let label=el.getAttribute('alt')||el.textContent||url
   for(let attr of [...el.attributes])el.removeAttribute(attr.name)
   if(!link)continue
   if(!url||/^(?!https?:)[a-z][a-z0-9+.-]*:|^\/\/|[\u0000-\u001f]/i.test(url)){el.replaceWith(document.createTextNode(label||''));continue}
   let target=url
   if(!/^https?:/i.test(url))try{target=decodeURIComponent(url)}catch{}
   let wrapper=document.createElement('span'),a=document.createElement('a')
   a.className='ys-link28';a.href='#';a.textContent=label;a.title=target;a.dataset.to=target;a.dataset.source=source
   wrapper.append(a)
   if(/^题库\//.test(target)&&!target.includes('#')){
    let read=a.cloneNode();read.textContent='精读 ↗';read.dataset.read='1';read.classList.add('ys-jump28');wrapper.append(read)
   }
   if(embed&&depth<3&&!/^https?:/i.test(target)){
    wrapper.className='ys-embed28';wrapper.dataset.depth=depth
    let content=document.createElement('span');content.className='ys-body28';content.textContent='正在读取引用…';wrapper.append(content)
   }
   el.replaceWith(wrapper)
  }
  for(let quote of tpl.content.querySelectorAll('blockquote')){
   let first=quote.firstElementChild
   if(first?.tagName!=='P')continue
   let node=first.firstChild,match=node?.nodeType===3&&node.data.match(/^\s*\[!([\w-]+)\]([+-]?)\s*/)
   if(!match)continue
   node.data=node.data.slice(match[0].length)
   let head=document.createElement('div'),body=document.createElement('div')
   head.className='ys-title28';body.className='ys-note28';quote.className='ys-call28';quote.dataset.type=match[1].toLowerCase()
   if(match[2]){
    let toggle=document.createElement('button');toggle.type='button';toggle.className='ys-fold28';toggle.setAttribute('aria-label','折叠或展开引用');toggle.setAttribute('aria-expanded',String(match[2]==='+'));body.hidden=match[2]==='-';head.append(toggle)
   }
   while(first.firstChild&&first.firstChild.nodeName!=='BR')head.append(first.firstChild)
   if(!head.textContent.trim())head.append(match[1])
   if(first.firstChild?.nodeName==='BR')first.firstChild.remove()
   if(!first.hasChildNodes())first.remove()
   body.append(...quote.childNodes);quote.append(head,body)
  }
  return '<div class="ys-md28">'+tpl.innerHTML.replace(/YSFORMULA(\d+)END/g,(s,i)=>formulas[i]!=null&&window.katex?katex.renderToString(formulas[i].trim(),{throwOnError:false,displayMode:true,output:'mathml',trust:false}):s)+'</div>'
 }
 let seq=0
 const request=(a,kind,more={})=>parent.postMessage({kind,source:a.dataset.source,target:a.dataset.to,...more},'*')
 document.addEventListener('click',e=>{
  let fold=e.target.closest('.ys-title28')
  if(fold&&!e.target.closest('a')){
   let toggle=fold.querySelector('button')
   if(toggle){e.preventDefault();e.stopPropagation();let body=fold.nextElementSibling;body.hidden=!body.hidden;toggle.setAttribute('aria-expanded',String(!body.hidden))}
   return
  }
  let a=e.target.closest('a.ys-link28')
  if(a){e.preventDefault();e.stopPropagation();request(a,'link28',{read:!!a.dataset.read})}
 },true)
 const lazy=new IntersectionObserver(entries=>{
  for(let {target:x,isIntersecting} of entries)if(isIntersecting&&x.isConnected){
   lazy.unobserve(x);if(x.dataset.rid)continue
   x.dataset.rid=String(++seq);request(x.querySelector('a'),'embed28',{rid:seq})
  }
 },{rootMargin:'250px'})
 const observe=(node,on)=>{
  if(node.nodeType!==1)return
  if(node.matches('.ys-embed28'))lazy[on](node)
  for(let x of node.querySelectorAll('.ys-embed28'))lazy[on](x)
 }
 new MutationObserver(records=>{for(let r of records){
  for(let n of r.removedNodes)observe(n,'unobserve')
  for(let n of r.addedNodes)observe(n,'observe')
 }}).observe(document.documentElement,{childList:true,subtree:true})
 addEventListener('message',e=>{
  let m=e.data;if(e.source!==parent||m?.kind!=='embedded28'||!Number.isSafeInteger(m.rid))return
  let x=document.querySelector('.ys-embed28[data-rid="'+m.rid+'"]');if(!x)return
  let body=x.querySelector('.ys-body28')
  if(m.error)body.textContent=m.error
  else if(m.image){let img=new Image();img.alt=x.firstChild.textContent;img.src=m.image;body.replaceChildren(img)}
  else body.innerHTML=render(m.text,m.path,Number(x.dataset.depth)+1)
 })
 return render
})()
