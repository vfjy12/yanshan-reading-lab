const fs=require('node:fs')
const read=f=>fs.readFileSync(f,'utf8')
const files=['reader.html','app.html','dictionary.html','index.json']
let js=read('main.js')
for(const f of files){
 const expr="v.adapter.read(dir+'/"+f+"')"
 if(!js.includes(expr))throw Error('Missing reference: '+f)
 js=js.replaceAll(expr,()=>f==='index.json'?'Promise.resolve(assets59["index.json"])':'assets59['+JSON.stringify(f)+']')
}
const licenses=['marked','lucide','katex'].map(n=>read(n+'-LICENSE.txt')).join('\n')
const assets=Object.fromEntries(files.map(f=>[f,read(f)]))
js='/*'+licenses.replaceAll('*/','* /')+'*/\nconst assets59='+JSON.stringify(assets)+';\n'+js
new Function(js)
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/main.js',js)
for(const f of ['manifest.json','styles.css'])fs.copyFileSync(f,'dist/'+f)
