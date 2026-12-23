const rules30=[['黑点数',/黑点(?:数量|数|个数)|黑色(?:圆|点).*?(?:个数|数量)/],['一笔画',/一笔画|笔画数|奇数点/],['点的数量',/交点数|交点的(?:个数|数量)|点的数量/],['线的数量',/线条数|直线数|曲线数|线的数量/],['面数量',/面数|封闭(?:区域|空间).*?(?:个数|数量)/],['元素数量',/元素.*?(?:种类|个数|数量)/],['角数量',/角的数量|直角数|锐角数/],['形状遍历',/遍历/],['黑白交替',/黑白|黑色.*?白色/],['叠加',/叠加/],['求同',/求同|相同.*?保留/],['求异',/求异|不同.*?保留/],['顺时针旋转',/旋转|顺时针|逆时针/],['左右平移',/平移|左右移动/],['翻转',/翻转|翻折/],['轴对称',/轴对称|对称轴/],['中心对称',/中心对称/],['曲直性',/曲直|全曲|全直/],['开闭性',/开闭|开放.*?封闭|封闭.*?开放/],['六面体',/六面体|纸盒|展开图|相对面/],['立体拼合',/立体.*?拼|立体.*?组合|凹凸/],['截面',/截面|剖开|切面/],['三视图',/三视图|俯视|左视|主视/],['相交',/相交/],['相离',/相离/],['包含',/包含关系/]]
let graphFrame30=null,graphMode30='map',graphPending30=false
function methodGraph30(mode='map'){
 graphMode30=mode;graphPending30=true
 full(1,'图推方法研究',b('返回图集','openGraph29(false)'),tabs33(8)+'<div class="ys-tabs28">'+[['map','方法交叉图'],['space','立体图'],['frequency','考频'],['weak','薄弱分析'],['rules','分类依据']].map(([k,t])=>b(t,'methodGraph30('+JSON.stringify(k)+')',mode===k?'on':'')).join('')+'</div><div id="method30"><p>正在读取本库图形推理题…</p></div>')
 send34('graphs28');send34('explain28',{key:'图推方法'})
}
function startMethod30(){
 if(!$('#method30'))return
 if(graphMode30==='rules'){
  $('#method30').innerHTML='<article class="body"><h2>分类依据</h2><p>先读笔记 tags；没有明确考点时，按解析匹配下表，依次取前三项。候选可能含解析中排除的规律，请人工复核。方法图中的编辑优先保留。</p><table><thead><tr><th>考点</th><th>解析匹配规则</th><th>命中</th><th>例题</th></tr></thead><tbody>'+rules30.map(([t,re])=>{let rows=pictures28.filter(x=>!x.outside&&re.test(x.why));return '<tr><td>'+esc(t)+'</td><td><code>'+esc(re.source)+'</code></td><td>'+rows.length+'</td><td>'+rows.slice(0,2).map(x=>b(esc(x.title),'back25('+x.k+','+x.i+',"题干")')).join('')+'</td></tr>'}).join('')+'</tbody></table></article>';return
 }
 graphFrame30=document.createElement('iframe');graphFrame30.title='图推方法交叉图与立体图';graphFrame30.id='graphEngine30';graphFrame30.setAttribute('sandbox','allow-scripts allow-downloads allow-modals');graphFrame30.srcdoc=graphSource30
 $('#method30').replaceChildren(graphFrame30)
}
const showGraphBase30=show28
show28=function(...args){graphPending30=false;showGraphBase30(...args);if(!outside28&&$('#graphs28')){let nav=document.createElement('div');nav.className='ys-tabs28';for(let [mode,text]of [['map','方法交叉图'],['space','立体图'],['frequency','考频'],['weak','薄弱分析'],['rules','分类依据']]){let bt=document.createElement('button');bt.textContent=text;bt.onclick=()=>methodGraph30(mode);nav.append(bt)}$('#graphs28').prepend(nav)}}
addEventListener('message',ev=>{
 let m=ev.data
 if(ev.source===graphFrame30?.contentWindow){
  if(m?.kind==='readyGraph30')send34('loadGraph30')
  if(['saveGraph30','graphPictures30'].includes(m?.kind))send34(m.kind,m)
  if(m?.kind==='graphOriginal30'){let x=pictures28.find(x=>x.path===m.path);if(x&&!x.outside)back25(x.k,x.i,'题干')}
  return
 }
 if(ev.source!==parent)return
 if(m?.kind==='graphs28'&&$('#method30')){graphPending30=false;startMethod30()}
 if(m?.kind==='loadedGraph30'&&graphFrame30?.isConnected){
  let rows=pictures28.filter(x=>!x.outside).map(x=>({id:x.path,path:x.path,index30:x.index,title:x.title,year:x.year,region:x.region,paper:x.paper||'',body:[x.stem,x.ask].join('\n').replace(/〔图:[^〕]+〕/g,''),ans:x.answer,why:x.why.replace(/〔图:[^〕]+〕/g,''),tagText:x.tags30||'',hints:rules30.filter(([,re])=>re.test(x.why)).slice(0,3).map(([t])=>t)}))
  graphFrame30.contentWindow.postMessage({kind:'startGraph30',rows,state:m.state,mode:graphMode30},'*')
 }
 if(m?.kind==='resourceError28'&&$('#method30'))$('#method30').textContent='无法读取图推研究：'+m.error+'。现有数据未覆盖，请检查后重新打开。'
 if(['savedGraph30','graphPictures30'].includes(m?.kind)&&graphFrame30?.isConnected)graphFrame30.contentWindow.postMessage(m,'*')
})
const renderWebBase30=render34
render34=function(x){
 renderWebBase30(x)
 if(x.markdown){let body=$('#web34');let content=document.createElement('article');content.className='webContent30';content.innerHTML=skill28(x.markdown,'');let details=body.querySelector('details');while(details?.nextSibling)details.nextSibling.remove();body.append(content)}
}
const openDocBase30=openDoc
openDoc=function(id,...args){
 openDocBase30(id,...args)
 let x=docs[id];if(!x?.path?.endsWith('.md')||!x.path.startsWith('资料馆/'))return
 let bt=document.createElement('button');bt.textContent='预览 / 编辑原文';bt.onclick=()=>send34('editWeb30',{path:x.path});document.querySelector('header .row:last-child')?.append(bt)
}
menu29.push(['说明'],['版本与功能对照','inheritance30()',30,6])
function inheritance30(){
 const rows=[
  ['三模式','保留三栏精读、章节滑动、本题想法、题型技巧、统一收词、蒙题和考试。','data.json；题库/；技巧/老师/题型.md'],
  ['笔与触控','沿用智能笔、涂鸦笔、荧光笔、橡皮及手指滚动；本版未重写手势。iPad 真机仍需验收。','data.json；article25.json'],
  ['技巧与词典','按题型归组并切换老师；双链、标题与块引用、嵌入继续支持；词典保留三栏和辨析。','技巧/；考公词典/'],
  ['方法图','原交叉图和立体图接入本库题库；tags 优先，解析规则给出候选；人工改类优先保留。','插件目录/graph30.json；上一版 .bak'],
  ['统计范围','考频只计算本库已接入图推题；薄弱分析仅使用方法图内作答，未合并三模式历史成绩。','graph30.json → historyMap'],
  ['网页','电脑先浏览原官网，点击下载后生成结构化 Markdown；iPad 使用正文阅读入口。','资料馆/网站名/年份/文章名.md'],
  ['图片与编辑','官网图片尽量存本地；无法下载的保留原始链接并提示。馆藏支持双栏预览编辑及冲突检查。','文章同级 附件/文章名/'],
  ['专题','语录、会议、历史和表述演变沿用原模块；点击刷新才扫描本库材料。','archive33.json；article25.json'],
  ['其它继承','馆藏书架、滚轮切换、粘贴收集、视频、听复习、每日任务、随行开发模式继续保留。','原模块对应文件'],
  ['待核验','全量库长时间性能、iPad 真机手势、所有官网兼容性、多考试倒计时及工作量统计。','不以桌面抽样测试代替真机验收']
 ]
 full(1,'版本与功能对照','',tabs33(30)+'<article class="body"><small>0.5.32 · 在原版本上整合</small><h1>功能继承与数据位置</h1><p>这里列出本版实现与验证边界。开发模式仍可正常操作其它模块，查看当前功能的数据字段和处理流程。</p><table><thead><tr><th>功能</th><th>本版范围</th><th>保存位置</th></tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table></article>')
}
