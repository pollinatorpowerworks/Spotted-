import {api} from './server.mjs'
import assert from 'node:assert/strict'
let state,version=0
const store={async get(){let data=state;return data&&{etag:String(version),json:async()=>JSON.parse(data)}},async put(k,v,{onlyIf}){if(state&&onlyIf.etagMatches!==String(version))return null;state=v;version++;return true}}
const a=crypto.randomUUID(),b=crypto.randomUUID()
let {code}=await api({action:'host',key:a,name:'A',minutes:60},store)
const run=(action,key,other={})=>api({code,action,key,...other},store)
await run('join',b,{name:'B'})
assert.deepEqual(await run('preview',crypto.randomUUID()),{host:'A',minutes:60})
await assert.rejects(run('start',b))
const startedWalk=await run('start',a)
assert.equal(startedWalk.end-startedWalk.started,3600000)
await assert.rejects(run('preview',b),/Joining is closed/)
const find={cat:2,name:'Test',source:'Guide',points:3}
await Promise.all([a,b].map(key=>run('save',key,{...find,id:crypto.randomUUID()})))
assert.equal((await run('read',a)).finds.length,2)
await assert.rejects(run('save',a,{...find,id:crypto.randomUUID()}))
await assert.rejects(run('save',a,{...find,id:crypto.randomUUID(),name:'X',source:''}))
assert.equal((await run('finish',a)).started,startedWalk.started)
await assert.rejects(run('save',b,{...find,id:crypto.randomUUID(),name:'Y'}))
console.log('group tests passed')
for(const minutes of [30,60,90]){
 state=undefined
 const room=await api({action:'host',key:a,name:'Host',minutes},store)
 assert.match(room.code,/^[A-Z2-9]{8}$/)
 const start=await api({action:'start',key:a,code:room.code},store)
 assert.equal(start.end-start.now,minutes*60000)
 await assert.rejects(api({action:'join',name:'Late',key:b,code:room.code},store),/Joining is closed/)
}
state=undefined
await assert.rejects(api({action:'host',key:a,name:'Host',minutes:75},store),/duration/)
console.log('duration and join tests passed')
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const elements={}
const context={window:{scrollTo(){}},document:{getElementById:id=>id==='clock'?null:elements[id]??={}},location:{protocol:'file:'},localStorage:{getItem:()=>null,setItem(){}},crypto,setInterval(){}}
runInNewContext(readFileSync('app.js','utf8'),context)
context.resumeWalk()
const finds=[{i:0,cat:0,points:0},{i:1,cat:1,points:3}]
assert.equal(context.checklist(finds,0).count,0)
finds[0].points=1
finds.push({i:0,cat:0,points:4},{i:0,cat:5,points:7})
assert.equal(context.checklist(finds,0).count,1)
assert.equal(context.checklist(finds,0).hits[5],true)
assert.equal(context.checklist(finds,1).count,1)
for(let cat=1;cat<=4;cat++)finds.push({i:0,cat,points:1})
assert.equal(context.checklist(finds,0).count,5)
runInNewContext("g={teams:['A','B'],finds:[{i:1,name:'test',cat:0,points:4,source:'guide'}],end:1};render()",context)
assert.match(elements.page.innerHTML,/Trail champion.*B.*4 points/s)
assert.match(elements.page.innerHTML,/A · 0 of 5/)
console.log('checklist and results tests passed')
const browser={...context,navigator:{},window:{scrollTo(){},addEventListener(){}},location:{protocol:'https:',hash:''}}
const ui=script=>runInNewContext(script,browser)
ui(readFileSync('app.js','utf8'))
assert.equal(elements.credits.hidden,false)
ui('resumeWalk()')
assert.match(elements.page.innerHTML,/Solo or shared.*Works offline.*Play on one phone.*Group play.*Wi-Fi or cellular data.*Host a walk.*Join a walk/s)
ui('choose(0)')
assert.match(elements.page.innerHTML,/onclick="choose\(null\)"><svg aria-hidden="true".*?<\/svg>Back<\/button>/)
assert.match(elements.page.innerHTML,/Who’s playing/)
ui("names=['Test'];advance({preventDefault(){}})")
assert.match(elements.page.innerHTML,/How long will you walk/)
assert.match(elements.page.innerHTML,/onclick="goStep\(step-1\)"><svg.*?<\/svg>Back<\/button>/)
ui('minutes=30;advance({preventDefault(){}})')
assert.match(elements.page.innerHTML,/30 minutes/)
ui('goStep(2);goStep(3)')
assert.match(elements.page.innerHTML,/Start walk on this phone/)
ui("g={teams:['A'],finds:[],end:Date.now()+60000,owner:true};render()")
assert.match(elements.page.innerHTML,/One phone · no walk code/)
elements.modal.showModal=()=>{}
ui('friends()')
assert.match(elements.modal.innerHTML,/type="submit" class="add-friend" aria-label="Add friend"/)
elements.pal={value:'Josie'}
ui('addFriend({preventDefault(){}})')
assert.match(elements.modal.innerHTML,/Remove Josie/)
for(let i=0;i<7;i++){
 assert.ok(elements.page.innerHTML.includes('entry(null,'+i+')'))
 ui('entry(null,'+i+')')
 assert.ok(elements.modal.innerHTML.includes('value="'+i+'" selected>'+ui('esc(cats['+i+'])')))
}
assert.match(elements.modal.innerHTML,/onclick="describeAgain\(\)"><svg.*?<\/svg>Back to description<\/button>/)
assert.match(ui('identificationTools(0)'),/Merlin/)
assert.match(ui('identificationTools(1)'),/Pl@ntNet/)
assert.match(ui('identificationTools(4)'),/Seek/)
ui("g={teams:['A'],me:0,finds:[],end:0,minutes:30,owner:true,code:'ABCDEFGH'};render()")
assert.match(elements.page.innerHTML,/Copy invitation.*Joined \(1\).*Start together/s)
ui("g.owner=false;render()")
assert.match(elements.page.innerHTML,/You’re in!/)
assert.doesNotMatch(elements.page.innerHTML,/onclick="confirmStart/)
const invited={...browser,location:{protocol:'https:',hash:'#join=abcdefgh'}}
runInNewContext(readFileSync('app.js','utf8'),invited)
assert.match(elements.page.innerHTML,/Play Spotted!.*nature hunt.*nickname/s)
assert.match(elements.page.innerHTML,/id=code value="ABCDEFGH"/)
assert.match(invited.document.getElementById('page').innerHTML,/Pollinator PowerWorks.*Ron Martino.*ACES/s)
console.log('play options, lobby and invite tests passed')
ui("g={teams:['A'],finds:[],end:Date.now()+60000,owner:true};render()")
assert.match(elements.page.innerHTML,/showIntro\(\)/)
const originalEnd=ui('g.end')
ui('showIntro()')
assert.equal(elements.enter.textContent,'Resume walk')
assert.equal(elements.credits.hidden,false)
ui('resumeWalk()')
assert.equal(ui('g.end'),originalEnd)
assert.match(elements.page.innerHTML,/What did you spot/)
assert.match(context.sourcePicker(),/Choose a source/)
assert.doesNotMatch(context.sourcePicker(),/ selected/)
assert.match(context.sourcePicker('Pl@ntNet'),/value="Pl@ntNet" selected/)
assert.match(context.sourcePicker('My guide'),/value="other" selected/)
elements.source={value:'other'}
elements.customSource={value:'  My guide '}
assert.equal(context.checkedSource(),'My guide')
elements.source.value='Field guide'
assert.equal(context.checkedSource(),'Field guide')
console.log('source dropdown tests passed')
const rootPage=readFileSync('index.html','utf8')
assert.ok(!/LOGO_DATA|SPONSOR_DATA|\/\*APP\*\//.test(rootPage))
assert.match(rootPage,/<script src="app.js" data-api="\/api\/game"><\/script>/)
for(const [,path] of rootPage.matchAll(/(?:src|href)="([^"]+\.(?:js|svg|png))"/g)){
 assert.ok(readFileSync(path.replace(/^\//,'')).length)
}
const staticPage={...browser,document:{...browser.document,currentScript:{dataset:{static:'true'}}}}
runInNewContext(readFileSync('app.js','utf8'),staticPage)
staticPage.resumeWalk()
assert.match(elements.page.innerHTML,/Who’s playing/)
assert.doesNotMatch(elements.page.innerHTML,/Host a walk/)
console.log('static entry point and assets passed')

const publicPage={...browser,document:{...browser.document,currentScript:{dataset:{api:'/api/game'}}}}
runInNewContext(readFileSync('app.js','utf8'),publicPage)
publicPage.resumeWalk()
assert.match(elements.page.innerHTML,/Host a walk.*Join a walk/s)
assert.equal(runInNewContext('vercelGame',publicPage),'/api/game')

console.log('Vercel multiplayer controls passed')

const text=ui("invitationText({teams:['Ellie'],minutes:30,code:'ABCDEFGH'})")
assert.match(text,/Ellie invited you.*30-minute nature hunt.*nickname.*#join=ABCDEFGH.*Walk code: ABCDEFGH/s)
console.log('invitation and limited room preview passed')
const preview=readFileSync('spotted-ppw-aces.png')
assert.equal(preview.readUInt32BE(16),1200)
assert.equal(preview.readUInt32BE(20),630)
for(const tag of ['property="og:image"','name="twitter:image"']){
 assert.ok(rootPage.includes(tag+' content="https://spotted-xi-two.vercel.app/spotted-ppw-aces.png"'))
}
const ico=readFileSync('favicon.ico')
assert.equal(ico.readUInt16LE(2),1)
assert.deepEqual(Array.from({length:ico.readUInt16LE(4)},(_,i)=>ico[6+i*16]),[16,32,48,64])
console.log('Social card and favicon tests passed')
const credit='Brought to you by Pollinator PowerWorks. Concept by Ron Martino of ACES.'
assert.ok(text.includes(credit))
for(const tag of ['property="og:description"', 'name="twitter:description"', 'name="description"']){
 assert.ok(rootPage.includes(tag+' content="'+credit))
}
for(const tag of ['property="og:title"', 'name="twitter:title"']){
 assert.ok(rootPage.includes(tag+' content="Spotted! · PPW &amp; ACES Nature Hunt"'))
}
assert.match(context.removeButton('Sam & Jo',''),/aria-label="Remove Sam &amp; Jo".*<circle/)
assert.doesNotMatch(context.removeButton('Sam',''),/>Remove</)

const saved=new Map([['woods-history',JSON.stringify([{id:'old',name:'Robin',team:'Lee',cat:0,points:0}])]])
function reopen(){
 const session={...context,localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}}
 const exec=s=>runInNewContext(s,session)
 exec(readFileSync('app.js','utf8'))
 return exec
}
elements.modal.close=()=>{}
const first=reopen()
first("resumeWalk();g={teams:['A','B'],started:1000,end:91000,minutes:30,finds:[{id:'bird',i:1,name:'Wren',cat:0,points:4,source:'Guide'}]};archive()")
first("g={teams:['C'],started:2000,end:62000,minutes:60,code:'TEST',now:42000,finds:[]};archive()")
first("g={teams:['D'],end:0,finds:[]};archive()")
const again=reopen()
assert.equal(again('walks.length'),2)
again('myWalks()')
assert.match(elements.modal.innerHTML,/40 sec.*Partial results.*1 min 30 sec.*Earlier discoveries.*Robin/s)
again('walkDetails(1)')
assert.match(elements.modal.innerHTML,/Final scores.*B.*4 pts.*A.*0 pts.*Wren/s)
assert.doesNotMatch(elements.modal.innerHTML,/Robin/)
again('journal()')
assert.match(elements.modal.innerHTML,/Wren.*Robin/s)
console.log('Walk history, partial scores and older discoveries passed')

const {default:accountApi,validJournal}=await import('./api/account.js')
const guest={friends:['Robin'],walks:[],history:[]}
assert.ok(validJournal(guest))
assert.equal(validJournal({...guest,walks:[{teams:[]}]}),false)
const response={setHeader(){},status(n){this.code=n;return this},json(data){this.data=data}}
const request={method:'POST',headers:{host:'example.org',origin:'https://example.org','content-type':'application/json'},body:{action:'login',credential:'invalid'}}
await accountApi(request,response)
assert.equal(response.code,401)
await accountApi({...request,headers:{...request.headers,origin:'https://other.example.org'}},response)
assert.equal(response.code,403)
const local=new Map([['woods-friends',JSON.stringify(guest.friends)]])
const sandbox={...context,document:{...context.document,querySelectorAll:()=>[]},queueMicrotask,
 localStorage:{getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)}}
const acct=s=>runInNewContext(s,sandbox)
acct(readFileSync('app.js','utf8'))
elements.modal.open=false
let cloud={friends:['Sam'],walks:[],history:[]}
sandbox.requestStub=async(action,fields)=>{
 if(action==='save'){cloud=structuredClone(fields.journal);return {}}
 return {accountId:'test',email:'test@example.org',journal:structuredClone(cloud)}
}
await acct('accountRequest=requestStub;enterAccount()')
assert.equal(acct("pals.join()"),'Sam')
acct('confirmImport()')
await new Promise(resolve=>setImmediate(resolve))
assert.equal(cloud.friends.join(),'Sam,Robin')
acct("accountRequest=async()=>{throw Error('Offline')};removeFriend(0)")
await new Promise(resolve=>setImmediate(resolve))
assert.ok(acct('account.dirty'))
assert.equal(cloud.friends.join(),'Sam,Robin')
cloud.friends.push('Alex')
await acct('accountRequest=requestStub;syncAccount()')
assert.equal(cloud.friends.join(),'Robin,Alex')
await acct('signOut()')
assert.equal(acct('pals.join()'),'Robin')
assert.equal(acct('account'),null)
console.log('Login rejection, guest isolation, import, offline retry, friend merge and logout passed')
