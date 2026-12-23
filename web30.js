// HTML is parsed inertly. Only Markdown and validated public URLs leave this module.
function article30(root,url){
 const safe=(value,image=false)=>{try{let u=new URL(value,url);return /^(https?:)$/.test(u.protocol)&&!u.username&&!u.password&&(!image||u.protocol==='https:')?u.href:''}catch{return ''}}
 const escape=s=>String(s||'').replace(/\\/g,'\\\\').replace(/([\[\]_*`<>])/g,'\\$1')
 const images=[]
 function inline(node){
  if(node.nodeType===3)return escape(node.textContent.replace(/\s+/g,' '))
  if(node.nodeType!==1)return ''
  let tag=node.tagName.toLowerCase(),inside=()=>[...node.childNodes].map(inline).join('')
  if(tag==='br')return '  \n'
  if(tag==='img'){let src=safe(node.getAttribute('src')||node.getAttribute('data-src'),true);if(!src)return '';let alt=escape(node.getAttribute('alt')||'插图');images.push(src);return '!['+alt+'](<'+src+'>)'}
  if(tag==='a'){let href=safe(node.getAttribute('href'));return href?'['+inside().trim()+'](<'+href+'>)':inside()}
  if(tag==='strong'||tag==='b')return '**'+inside().trim()+'**'
  if(tag==='em'||tag==='i')return '*'+inside().trim()+'*'
  if(tag==='code')return '`'+node.textContent.replace(/`/g,'ˋ')+'`'
  return inside()
 }
 function block(node,depth=0){
  if(node.nodeType===3)return node.textContent.trim()?inline(node).trim()+'\n\n':''
  if(node.nodeType!==1)return ''
  let tag=node.tagName.toLowerCase(),content=()=>[...node.childNodes].map(x=>block(x,depth)).join('')
  if(/^(script|style|nav|footer|header|aside|form|iframe|object|embed|noscript|button|input|svg)$/.test(tag))return ''
  if(/^h[1-6]$/.test(tag))return '#'.repeat(Math.max(2,+tag[1]))+' '+inline(node).trim()+'\n\n'
  if(tag==='p'||tag==='figcaption')return inline(node).trim()+'\n\n'
  if(tag==='img')return inline(node)+'\n\n'
  if(tag==='pre')return '```\n'+node.textContent.replace(/```/g,'ˋˋˋ')+'\n```\n\n'
  if(tag==='blockquote')return content().trim().split('\n').map(s=>'> '+s).join('\n')+'\n\n'
  if(tag==='ul'||tag==='ol')return [...node.children].map((li,i)=>'  '.repeat(depth)+(tag==='ol'?(i+1)+'. ':'- ')+[...li.childNodes].filter(n=>!['UL','OL'].includes(n.tagName)).map(inline).join('').trim()+'\n'+[...li.children].filter(n=>['UL','OL'].includes(n.tagName)).map(n=>block(n,depth+1)).join('')).join('')+'\n'
  if(tag==='table'){
   let rows=[...node.querySelectorAll('tr')].filter(r=>r.closest('table')===node).map(r=>[...r.children].map(c=>inline(c).trim().replace(/\|/g,'\\|').replace(/\n/g,'<br>'))),width=Math.max(0,...rows.map(r=>r.length))
   if(!width)return ''
   rows=rows.map(r=>[...r,...Array(width-r.length).fill('')]);rows.splice(1,0,Array(width).fill('---'));return rows.map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n\n'
  }
  if(tag==='hr')return '\n---\n\n'
  if(!node.querySelector('p,h1,h2,h3,h4,h5,h6,ul,ol,table,blockquote,div,section,article,pre'))return inline(node).trim()+'\n\n'
  return content()
 }
 return {markdown:block(root).replace(/\n{3,}/g,'\n\n').trim(),images:[...new Set(images)].slice(0,20)}
}
async function folders30(v,path){let at='';for(let part of path.split('/')){at+=(at?'/':'')+part;if(!v.getAbstractFileByPath(at))await v.createFolder(at)}}
async function assets30(v,page,dir){
 let markdown=page.markdown,warnings=[]
 for(let [i,url]of (page.images||[]).slice(0,12).entries()){
  try{
   site34(url)
   const res=await require('obsidian').requestUrl({url,method:'GET',throw:false})
   let type=String(res.headers?.['content-type']||res.headers?.['Content-Type']||'').split(';')[0].trim(),ext={'image/png':'png','image/jpeg':'jpg','image/gif':'gif','image/webp':'webp'}[type]
   if(res.status!==200||!ext||res.arrayBuffer.byteLength>3000000)throw Error('图片格式或大小不支持')
   await folders30(v,dir)
   let path=dir+'/'+(i+1)+'.'+ext
   if(!v.getAbstractFileByPath(path))await v.createBinary(path,res.arrayBuffer)
   markdown=markdown.replaceAll('(<'+url+'>)','(<'+path+'>)')
  }catch{warnings.push(url)}
 }
 return {markdown,warnings}
}
async function editWeb30(app,v,path,root,done){
 let file=v.getAbstractFileByPath(path)
 if(!file||!path.startsWith('资料馆/')||file.extension!=='md')throw Error('未找到资料馆 Markdown')
 let initial=await v.read(file),doc=root.ownerDocument,box=doc.createElement('section'),bar=doc.createElement('div'),preview=doc.createElement('div'),text=doc.createElement('textarea'),panes=doc.createElement('div'),status=doc.createElement('span'),component=new (require('obsidian').Component)()
 component.load();box.className='ys-web30';bar.className='ys-webbar30';panes.className='ys-webpanes30';preview.className='markdown-rendered';text.value=initial;text.setAttribute('aria-label','编辑网页 Markdown');status.textContent=path
 let generation=0,timer,closed=false
 async function render(){let id=++generation,next=doc.createElement('div');try{await require('obsidian').MarkdownRenderer.render(app,text.value,next,path,component);if(!closed&&id===generation)preview.replaceChildren(next)}catch(e){status.textContent='预览失败：'+e.message}}
 const close=()=>{closed=true;clearTimeout(timer);component.unload();box.remove()}
 function button(label,fn){let b=doc.createElement('button');b.textContent=label;b.onclick=fn;bar.append(b);return b}
 button('关闭编辑',()=>{if(text.value!==initial){status.textContent='有未保存修改，请先保存，或点「放弃修改」';return}close()})
 button('放弃修改',()=>{text.value=initial;close()})
 let save=button('保存 Markdown',async()=>{save.disabled=true;try{if(await v.read(file)!==initial)throw Error('原文已被其它窗口修改，请关闭后重开');await v.modify(file,text.value);initial=text.value;status.textContent='已保存 · '+path;done()}catch(e){status.textContent=e.message}finally{save.disabled=false}})
 bar.append(status);text.oninput=()=>{clearTimeout(timer);timer=setTimeout(render,180)};panes.append(preview,text);box.append(bar,panes);root.append(box);render()
 return close
}
