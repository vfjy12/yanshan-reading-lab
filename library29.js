const menu29=[
 ['收藏'],['粘贴收集','paste28()',7,5],['馆藏文件','library()',-1,0],['网页卡片','web34()',4,17],['视频资源','videos34()',5,18],
 ['图推专项'],['卷内真题','openGraph29(false)',8,2],['卷外收集','openGraph29(true)',9,19],
 ['专题'],['习近平语录','archive33(0)',0,2],['中共重要会议','archive33(1)',1,1],['历史','archive33(2)',2,4],['表述演变','compare34()',6,20],['历史四种读法','timeView19()',3,0]]
paths[17]='M12 2a10 10 0 1 0 .01 0 M2 12h20 M12 2q-8 10 0 20q8-10 0-20'
paths[18]='M2 5h14v14H2z M16 10l6-4v12l-6-4'
paths[19]='M3 13l3-9h12l3 9v7H3z M3 13h5l2 3h4l2-3h5'
paths[20]='M6 7v10m0-5h9q3 0 3-4 M6 3a2 2 0 1 0 .01 0 M6 17a2 2 0 1 0 .01 0 M18 4a2 2 0 1 0 .01 0'
function openGraph29(outer){outside28=outer;graphs28()}
function tabs33(k){return '<i hidden data-lib29="'+k+'"></i>'}
function full(n,t,tools,html){
 if(n!==1){shell(n,t,'',tools);$('#stage').innerHTML='<div id="full">'+html+'</div>';return}
 let k=Number(html.match(/data-lib29="(-?\d+)"/)?.[1]??4),current=menu29.find(x=>x[2]===k)
 let scroll=$('#cats29')?.scrollTop||0
 shell(1,current?.[0]||t,'',tools+b('开发模式','send34("dev29")','on')+b('‹ 返回精读','send34("study29")'))
 $('#stage').innerHTML='<div id="lib29"><div id="cats29">'+menu29.map(([label,fn,id,g])=>fn?b(icon(g)+label,fn,id===k?'on':''):'<small>'+label+'</small>').join('')+'</div><div id="full"><div class="page29">'+html+'</div></div></div>'
 let nav=$('#cats29');nav.scrollTop=scroll
 nav.querySelector('button.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
 send34('explain28',{key:k===8||k===9?'图推':current?.[0]||'资料馆'})
}
function hall37(){library()}
function ridge29(){return '<svg viewBox="0 0 200 80" class="ridge" preserveAspectRatio="none">'+Array.from({length:19},(_,k)=>'<path d="M-5 '+(64+k)+' Q26 '+(24+2*k)+' 48 '+(43+k)+' T100 '+(35+k)+' Q139 '+(-21+3*k)+' 170 '+(28+1.7*k)+' T210 '+(29+k)+'"/>').join('')+'</svg>'}
function library(){
 const groups=['全部','政府文件','PDF','粘贴收集'],stock=Object.keys(docs).filter(i=>!isQ22(i)).map(id=>{
  let x=docs[id],kind=!x.chapters?2:x.path?.startsWith('资料馆/粘贴收集/')?3:1
  return {id,x,kind}
 })
 let list=stock.filter(y=>!shelf26||shelf26===y.kind),n=list.length
 if(focus26>=n)focus26=0
 let bar=b('打开 PDF',"$('#file').click()")+b('收录政府文章','addPage()','on')
 full(1,'馆藏文件',bar,tabs33(-1)+'<div class="apart"><h2>馆藏文件</h2><div class="row">'+b(all26?'叠放浏览':'全部展开','all26=!all26;library()')+b(icon(17)+'网页卡片','web34()','on')+'</div></div><div class="ys-tabs28">'+groups.map((g,i)=>b(g+'　'+stock.filter(y=>!i||y.kind===i).length,'shelf26='+i+';focus26=0;all26=false;library()',shelf26===i?'on':'')).join('')+'</div><div id="rack47"></div>')
 let rack=$('#rack47')
 if(!n){rack.innerHTML='<p style="padding:22px">该分类暂无资料</p>';return}
 const palette=[['#24514c','#bfdfcd'],['#975d4d','#f4c9ad'],['#3f536e','#bbcfe4'],['#675672','#edcdea']]
 let covers=list.map(({x,kind},i)=>{
  let [bg,tone]=palette[i%4]
  return '<button class="cover47" style="--cover:'+bg+';--tone:'+tone+'" title="'+esc(x.name)+'" data-idx="'+i+'"><span class="row">'+icon(kind===2?2:0)+groups[kind]+'</span><strong>'+esc(x.name)+'</strong><small>'+esc((x.meta||'').slice(0,38))+'</small>'+ridge29()+'</button>'
 }).join('')
 rack.innerHTML=all26?'<div class="all47">'+covers+'</div>':'<div id="stage47">'+covers+'</div><div class="row controls47"><button aria-label="上一本">‹</button><span></span><button aria-label="下一本">›</button></div><div id="desc47"></div>'
 const cards=[...rack.querySelectorAll('.cover47')],stage=$('#stage47'),pager=$('.controls47')
 let start,block=0
 function turn(d){
  focus26=(focus26+d+n)%n
  cards.forEach((el,i)=>{
   let offset=i-focus26;if(n>2&&Math.abs(offset)>n/2)offset+=offset>0?-n:n
   let dist=Math.abs(offset)
   el.style.setProperty('--shift',Math.max(-2,Math.min(2,offset)));el.style.setProperty('--dist',dist)
   el.style.zIndex=10-dist;el.style.pointerEvents=dist<2?'auto':'none';el.tabIndex=dist<2?0:-1
   el.setAttribute('aria-current',String(!offset));el.setAttribute('aria-hidden',String(dist>1))
  })
  let {id,x}=list[focus26],arg=JSON.stringify(id)
  pager.querySelector('span').textContent=(focus26+1)+'　/　'+n
  $('#desc47').innerHTML='<div class="apart"><div style="min-width:0"><h3>'+esc(x.name)+'</h3><small>'+esc(x.path||x.meta)+'</small></div><div class="row">'+(x.path?b('原文 ↗','send34("source33",{path:docs['+arg+'].path})')+(x.path.endsWith('.md')?b('预览 / 编辑','send34("editWeb30",{path:docs['+arg+'].path})'):''):x.chapters&&x.url&&host25.sites34.some(([,u])=>x.url.startsWith(new URL(u).origin+'/'))?b(icon(9)+'存为 MD','export34('+arg+')'):'')+b(icon(7)+'进入圈读','openDoc('+arg+')','solid')+'</div></div>'+digest25(id)
 }
 for(let [i,el] of cards.entries())el.onclick=()=>{
  if(performance.now()<block)return
  if(all26||i===focus26){focus26=i;openDoc(list[i].id)}else turn(i-focus26)
 }
 if(all26)return
 pager.firstElementChild.onclick=()=>turn(-1);pager.lastElementChild.onclick=()=>turn(1)
 for(let el of pager.querySelectorAll('button'))el.disabled=n<2
 wheel37(stage,pager,turn,n)
 stage.onpointerdown=e=>{if(e.isPrimary)start=[e.clientX,e.clientY];else start=null}
 stage.onpointercancel=()=>start=null
 stage.onpointerup=e=>{
  if(start&&Math.abs(e.clientX-start[0])>Math.max(42,Math.abs(e.clientY-start[1])*1.35)){block=performance.now()+350;turn(e.clientX<start[0]?1:-1)}
  start=null
 }
 turn(0)
}
