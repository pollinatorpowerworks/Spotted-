import {mkdirSync,writeFileSync,readFileSync,copyFileSync,existsSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const encoded=p=>readFileSync(p).toString('base64')
mkdirSync('dist/server',{recursive:true})
if(existsSync('.openai/hosting.json')){
 mkdirSync('dist/.openai',{recursive:true})
 copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
}
const icons={'/favicon.svg':encoded('favicon.svg'),'/favicon.ico':encoded('favicon.ico'),'/favicon.png':encoded('favicon.png'),'/apple-touch-icon.png':encoded('apple-touch-icon.png')}
const mark='data:image/svg+xml;base64,'+encoded('spotted.svg')
const html=read('index.html').replace('<script src="app.js" data-api="/api/game"></script>',()=>'<script>'+read('app.js')+'</script>').replaceAll('spotted.svg',mark).replace('ppw.svg','data:image/svg+xml;base64,'+encoded('ppw.svg'))
let offline=html
for(const [path,value] of Object.entries(icons))offline=offline.replace(path,'data:image/'+(path.endsWith('.svg')?'svg+xml':path.endsWith('.ico')?'x-icon':'png')+';base64,'+value)
writeFileSync('dist/Spotted!.html',offline)
writeFileSync('dist/server/index.js','const HTML='+JSON.stringify(html)+', ICONS='+JSON.stringify(icons)+', SW='+JSON.stringify(read('sw.js'))+';\n'+read('server.mjs'))
