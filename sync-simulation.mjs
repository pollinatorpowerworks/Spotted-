// Run with node --experimental-test-module-mocks sync-simulation.mjs
// Two isolated app instances, local test signing keys and an in-memory private store.
import assert from 'node:assert/strict'
import {mock} from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {generateKeyPair,SignJWT,jwtVerify} from 'jose'
const {privateKey,publicKey}=await generateKeyPair('RS256')
process.env.GOOGLE_CLIENT_ID='local-simulation'
mock.module('jose',{exports:{jwtVerify,createRemoteJWKSet:()=>publicKey}})
const store=new Map()
class BlobPreconditionFailedError extends Error{}
mock.module('@vercel/blob',{exports:{BlobPreconditionFailedError,
 async get(path,opts){
  assert.equal(opts.access,'private')
  const row=store.get(path)
  return row&&{stream:row.body,blob:{etag:row.etag}}
 },
 async put(path,body,opts){
  assert.equal(opts.access,'private')
  const row=store.get(path)
  if(row?.etag!==opts.ifMatch)throw new BlobPreconditionFailedError()
  const etag=crypto.randomUUID()
  store.set(path,{body,etag})
  return {etag}
 }
}})
const {default:handler}=await import('./api/account.js')
const script=readFileSync('app.js','utf8')
async function device(width){
 const storage=new Map()
 let cookie='',offline=false,run,dom,login,reconnect
 async function request(url,{body}){
  assert.equal(url,'/api/account')
  if(offline)throw Error('Offline')
  let status=200,result
  await handler({method:'POST',body:JSON.parse(body),headers:{cookie,origin:'https://local.test',host:'local.test','content-type':'application/json'}},{
   setHeader(name,value){if(name==='Set-Cookie')cookie=value.split(';')[0]},
   status(code){status=code;return this},json(data){result=structuredClone(data)}
  })
  return {ok:status===200,json:async()=>result}
 }
 async function settle(){
  for(let i=0;i<100;i++){
   await new Promise(r=>setTimeout(r,2))
   if(!run('accountBusy'))return
  }
  throw Error('Sync timed out')
 }
 async function reload(){
  dom={modal:{showModal(){this.open=true},close(){this.open=false},querySelector(){return this.innerHTML.includes('class=account')}}}
  const context={crypto,AbortSignal,fetch:request,setInterval(){},setTimeout(){},clearTimeout(){},queueMicrotask,
   window:{innerWidth:width,scrollTo(){},addEventListener(k,f){if(k==='online')reconnect=f}},
   navigator:{},location:{protocol:'https:',hash:''},
   google:{accounts:{id:{initialize(o){login=o.callback},disableAutoSelect(){}}}},
   localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
   document:{currentScript:{dataset:{api:'/api/game'}},querySelectorAll:()=>[],createElement:()=>({}),head:{append:s=>s.onload()},
    getElementById:id=>id==='clock'?null:dom[id]??={}}}
  run=s=>runInNewContext(s,context)
  run(script)
  await settle()
 }
 await reload()
 return {reload,run:s=>run(s),async signIn(id){
  const credential=await new SignJWT({email:id+'@example.invalid',email_verified:true}).setProtectedHeader({alg:'RS256'}).setIssuer('https://accounts.google.com').setAudience('local-simulation').setSubject(id).setIssuedAt().setExpirationTime('1h').sign(privateKey)
  await login({credential})
  await settle()
  assert.equal(run('account?.accountId'),id)
 },async friend(name){dom.pal={value:name};run('addFriend({preventDefault(){}})');await settle()},
 async walk(name){
  await run("mode=0;names=['Test'];minutes=30;begin({preventDefault(){}})")
  for(const [id,value] of Object.entries({who:0,cat:0,confirmed:name,pts:4,source:'Field guide'}))dom[id]={value}
  dom.checked={checked:true};dom.photo={files:[]}
  await run('save({preventDefault(){}},uid())')
  await run('endGame()');run('archive()');await settle()
 },async sync(){run('journal()');await run('syncAccount(true)');await settle()},
 async connected(v){offline=!v;if(v){await reconnect();await settle()}},
 state:()=>JSON.parse(run('JSON.stringify([pals,walks.map(w=>w.finds[0].name).sort()])'))}
}
const laptop=await device(1280),phone=await device(375)
await laptop.friend('Guest')
await laptop.signIn('player')
assert.deepEqual(laptop.state(),[[],[]])
await laptop.friend('Josie')
await laptop.walk('Robin')
await phone.signIn('player')
assert.deepEqual(phone.state(),[['Josie'],['Robin']])
assert.equal(phone.run('scores(walks[0])[0].sum'),5)
console.log('PASS laptop to phone, friend, walk and five points, no guest leak')
await phone.connected(false)
await phone.friend('Sam')
await phone.walk('Finch')
assert.ok(phone.run('account.dirty'))
await laptop.walk('Owl')
await phone.connected(true)
await laptop.sync()
assert.deepEqual(laptop.state(),[['Josie','Sam'],['Finch','Owl','Robin']])
console.log('PASS phone to laptop, offline edits and concurrent walk')
assert.equal(laptop.run('accountMessage'),'Journal and friends synced.')
await phone.reload()
assert.deepEqual(phone.state(),laptop.state())
await phone.run('signOut()')
await phone.signIn('another')
assert.deepEqual(phone.state(),[[],[]])
await laptop.run('signOut()')
assert.deepEqual(laptop.state(),[['Guest'],[]])
console.log('PASS open Journal refresh, reload, account separation and guest recovery')
await laptop.signIn('player')
await phone.run('signOut()')
await phone.signIn('player')
await laptop.run('removeFriend(0)')
await laptop.sync()
await phone.walk('Wren')
await laptop.sync()
assert.deepEqual(laptop.state(),[['Sam'],['Finch','Owl','Robin','Wren']])
console.log('PASS saving a walk on a second device keeps deleted friends removed')
