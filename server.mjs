class GameError extends Error { name='GameError' }
const clean=(s,n=40)=>typeof s==='string'?s.trim().replace(/\s+/g,' ').slice(0,n):''
function apply(g,b,now){
 const name=clean(b.name), key=b.key
 if(!/^[a-f0-9-]{36}$/.test(key))throw new GameError('Missing player key.')
 if(b.action==='host'){
 if(!name||![30,60,90].includes(b.minutes))throw new GameError('Check name and duration.')
 return {host:key,teams:[{name,key}],minutes:b.minutes,finds:[],end:0}
 }
 if(b.action==='join'&&g.end)throw new GameError('Joining is closed. Ask the host for a new walk code.')
 if(b.action==='join'&&!g.end){
 if(g.teams.some(t=>t.key===key))return g
 if(!name||g.teams.some(t=>t.name.toLowerCase()===name.toLowerCase()))throw new GameError('Choose a different nickname.')
 if(g.teams.length>=20)throw new GameError('This walk is full.')
 g.teams.push({name,key});return g
 }
 if(b.action==='start'&&g.host===key&&!g.end){g.started=now;g.end=now+g.minutes*60000;return g}
 if(!g.end||now>=g.end)throw new GameError('This walk is not active.')
 if(b.action==='finish'&&g.host===key){g.end=now;return g}
 const i=g.teams.findIndex(t=>t.key===key)
 if(i<0||b.action!=='save'||!name||!Number.isInteger(b.cat)||b.cat<0||b.cat>6||!Number.isInteger(b.points)||b.points<0||b.points>10)throw new GameError('Check the entry.')
 const source=clean(b.source,80)
 if(b.points&&!source)throw new GameError('Add your ID source.')
 if(g.finds.some(f=>f.i===i&&f.id!==b.id&&f.points&&b.points&&f.name.toLowerCase()===name.toLowerCase()))throw new GameError('Already scored for this player or team.')
 if(!/^[a-f0-9-]{36}$/.test(b.id)||g.finds.some(f=>f.id===b.id&&f.i!==i))throw new GameError('Invalid entry.')
 if(g.finds.length>=500&&!g.finds.some(f=>f.id===b.id))throw new GameError('Walk is full.')
 g.finds=g.finds.filter(f=>f.id!==b.id)
 g.finds.unshift({i,id:b.id,name,cat:b.cat,points:b.points,source})
 return g
}
export async function api(b,store){
 const host=b.action==='host'
 const code=host?Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join(''):b.code
 if(!/^[A-Z2-9]{8}$/.test(code))throw new GameError('Check your walk code.')
 const path='walks/'+code
 for(let attempt=0;attempt<5;attempt++){
 const old=await store.get(path),now=Date.now()
 if(host&&old)throw new GameError('Try hosting again.')
 if(!host&&!old)throw new GameError('Walk not found. Check the code.')
 let g=old?await old.json():null
 if(g&&now-g.created>86400000){await store.delete(path);throw new GameError('Walk expired.')}
 if(b.action==='preview'){
 if(g.end)throw new GameError('Joining is closed. Ask the host for a new invitation.')
 return {host:g.teams[0].name,minutes:g.minutes}
 }
 if(b.action!=='read'){
 g=apply(g,b,now);g.created??=now
 if(!await store.put(path,JSON.stringify(g),{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}}))continue
 }
 const me=g.teams.findIndex(t=>t.key===b.key)
 if(me<0)throw new GameError('Join before the host starts.')
 return {code,me,owner:g.host===b.key,teams:g.teams.map(t=>t.name),minutes:g.minutes,finds:g.finds,started:g.started,end:g.end,now}
 }
 throw new GameError('Another score just came in. Try again.')
}
export default {async fetch(req,env){
 if(req.method==='POST'){
 try{
 if(req.headers.get('content-type')!=='application/json')throw new GameError('Send JSON.')
 return Response.json(await api(await req.json(),env.BUCKET))
 }catch(e){return Response.json({error:e.message},{status:400})}
 }
 const path=new URL(req.url).pathname
 if(Object.hasOwn(ICONS,path))return new Response(Uint8Array.from(atob(ICONS[path]),c=>c.charCodeAt(0)),{headers:{'Content-Type':path.endsWith('.svg')?'image/svg+xml':path.endsWith('.ico')?'image/x-icon':'image/png'}})
 if(path==='/sw.js')return new Response(SW,{headers:{'Content-Type':'text/javascript'}})
 return new Response(HTML,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})
}}
