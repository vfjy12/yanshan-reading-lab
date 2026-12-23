const fs=require('node:fs')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const files=['reader.html','app.html','dictionary.html','index.json']
let js=read('main.js')
js=js.replace('/*web30*/',()=>read('web30.js'))
for(const f of files){
 const expr="v.adapter.read(dir+'/"+f+"')"
 if(!js.includes(expr))throw Error('Missing reference: '+f)
 js=js.replaceAll(expr,()=>f==='index.json'?'Promise.resolve(assets59["index.json"])':'assets59['+JSON.stringify(f)+']')
}
const licenses=['marked','lucide','katex'].map(n=>read(n+'-LICENSE.txt')).join('\n')
const assets=Object.fromEntries(files.map(f=>[f,read(f)]))
const graph=read('graph30.html').replace('</html>',()=>'<style>'+read('graph30.css')+'</style><script>'+read('graph30.js')+'</script></html>')
assets['reader.html']=assets['reader.html'].replace('/*library29*/',()=>read('library29.js')+'\nconst graphSource30='+JSON.stringify(graph).replaceAll('<','\\u003c')+';\n'+read('library30.js')).replace('</style>',()=>read('library29.css')+read('library30.css')+'</style>')
const app=assets['app.html'],start=app.indexOf('<script>/**\n * marked'),end=app.indexOf('</script>',start)
if(start<0||end<0)throw Error('Missing marked')
for(let file of ['app.html','reader.html']){
 const shared=read('skills28.js')+'\n'+read('guide28.js')+'\n'
 assets[file]=assets[file].replace('/*styles28*/',()=>read('skills28.css')).replace('/*shared28*/',()=>shared)
 if(file==='reader.html')assets[file]=assets[file].replace('</style>',()=>'</style>'+app.slice(start,end+9))
}
js='/*'+licenses.replaceAll('*/','* /')+'*/\nconst assets59='+JSON.stringify(assets)+';\n'+js
new Function(js)
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/main.js',js)
for(const f of ['manifest.json','styles.css'])fs.copyFileSync(f,'dist/'+f)
