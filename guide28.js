function guide28(){
 let reader=typeof host25!=='undefined',exam=!reader&&(mode===1||mode===2)
 let tips=[['双指轻点','橡皮与上一支笔互换，电脑可点「橡皮」。'],['笔尖双击','在正文或题干上切换智能笔与涂鸦笔。'],['单指滑动',reader?'上下滚动阅读。':'上下滚动，左右换题，无需先提交。']]
 if(exam)tips.push(['笔尖三击','切换荧光笔，双击恢复上一支笔。'])
 if(reader||!exam||mode===1)tips.push(['字底划线',reader?'单线标对策，再划一次标关键词，波浪线标中心思想。':'单线标关键句，再划一次标关键词。'])
 tips.push(['圈词','同一行圈住想收的词，重圈调整范围，最后统一审核。'])
 if(!reader)tips.push(['选项',exam?'点选作答，画叉排除。':'单击选答案，长按归类，画叉排除。'])
 let body=tips.map(([h,t])=>'<p><strong>'+h+'</strong>　'+t+'</p>').join('')
 if(reader)modal('笔与手势',body);else pop('笔与手势',body)
}
document.addEventListener('pointerdown',e=>{
 let el=e.target
 if(el.closest('#lib29'))return
 let key=el.closest('.similar29')?'相似例题':el.closest('.ys-link28')?'双链':el.closest('.ys-md28,.ys-grid28,.ys-tabs28')?'书架':el.closest('.slot23,.ops24,.tags,.bar23')?'归档':el.closest('#surface,[data-qi],#ink24,#dock37,.bar')?'笔':null
 if(el.closest('button')){
  let t=el.closest('button').textContent
  if(/档|题干分析|问题分析|选项分析|结构分析/.test(t))key='归档'
  if(/图推|卷内真题|卷外收集/.test(t))key='图推'
  if(/收词|入库|统一收录/.test(t))key='词典'
  if(/切笔|橡皮|笔|？/.test(t))key='笔'
  if(/语录|会议|历史|表述/.test(t))key='资料馆'
 }
 if(key)parent.postMessage({kind:'explain28',key,path:el.closest('.ys-link28')?.dataset.to},'*')
},true)
addEventListener('message',ev=>{
 let x=ev.data
 if(ev.source!==parent||x?.kind!=='skillUpdate28')return
 let item=library.find(y=>y.path===x.path&&!y.virtual)
 if(!item)return
 item.raw=x.raw;safe42.clear();libraryEpoch42++
 if(init.paths.t[item.type]===item.path&&!data.templates[item.id])useDoc5(item.type,item)
 if(mode===0&&!run&&!D.open&&!editState57)draw()
})
