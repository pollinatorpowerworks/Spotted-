import {createRemoteJWKSet,jwtVerify} from 'jose'
import {get,put,BlobPreconditionFailedError} from '@vercel/blob'

const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const cookie='__Host-spotted'
// Public Google web client identifier, restricted to PPW's production origin.
const clientId=process.env.GOOGLE_CLIENT_ID||'1075707994575-2bq47s01jhaonec41siu239hhpc1v226.apps.googleusercontent.com'
const validName=s=>typeof s==='string'&&s.trim()&&s.length<=60
const validFind=f=>f&&/^[a-f0-9-]{36}$/.test(f.id)&&typeof f.id==='string'&&validName(f.name)&&
 validName(f.team)&&Number.isInteger(f.cat)&&f.cat>=0&&f.cat<7&&Number.isInteger(f.points)&&f.points>=0&&f.points<=10&&
 typeof (f.source??'')==='string'&&(f.source??'').length<=100
const validTime=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000
const validWalk=w=>w&&validTime(w.ended)&&(!w.started||validTime(w.started))&&[30,60,90].includes(w.minutes)&&
 Array.isArray(w.teams)&&w.teams.length&&w.teams.every(validName)&&Array.isArray(w.finds)&&
 w.finds.every(f=>validFind(f)&&Number.isInteger(f.i)&&w.teams[f.i]===f.team)
export function validJournal(j){
 return !!j&&Array.isArray(j.walks)&&j.walks.every(validWalk)&&Array.isArray(j.friends)&&
 j.friends.every(validName)&&Array.isArray(j.history)&&j.history.every(validFind)
}
export default async function account(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(status,error)=>res.status(status).json({error})

 if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json'||
    req.headers.origin!=='https://'+req.headers.host)return fail(403,'Open Spotted! to sign in.')
 const {action,credential,version,journal,accountId}=req.body||{}
 const setCookie=(value,age)=>res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age)
 if(action==='logout'){setCookie('',0);return res.json({})}
 const token=action==='login'?credential:req.headers.cookie?.split(/; */).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1)
 if(!token&&action==='status')return res.json({clientId})
 let user
 try{
  const {payload}=await jwtVerify(token,keys,{issuer:['https://accounts.google.com','accounts.google.com'],audience:clientId,algorithms:['RS256'],requiredClaims:['sub','exp','iat']})
  if(typeof payload.sub!=='string'||!/^[a-zA-Z0-9_-]{1,255}$/.test(payload.sub)||payload.email_verified!==true||typeof payload.email!=='string')throw Error()
  user=payload
 }catch{
  if(action==='status')return res.json({clientId})
  return fail(401,'Sign in again to sync your journal.')
 }
 const path='journals/'+user.sub+'.json'
 try{
  if(action==='save'){
   if(accountId!==user.sub)return fail(403,'The signed-in account changed. Reload to continue.')
   if(JSON.stringify(journal??{}).length>750000||!validJournal(journal))return fail(400,'This journal could not be synced. Your local copy is safe.')
   const result=await put(path,JSON.stringify(journal),{access:'private',addRandomSuffix:false,contentType:'application/json',allowOverwrite:!!version,...(version?{ifMatch:version}:{})})
   return res.json({version:result.etag})
  }
  if(!['login','status'].includes(action))return fail(400,'Unknown action.')
  const found=await get(path,{access:'private',useCache:false})
  const data=found?await new Response(found.stream).json():{friends:[],walks:[],history:[]}
  if(action==='login')setCookie(token,Math.max(0,user.exp-Math.floor(Date.now()/1000)))
  return res.json({clientId,accountId:user.sub,email:user.email,version:found?.blob.etag||null,journal:data})
 }catch(error){
  if(error instanceof BlobPreconditionFailedError||error.name==='BlobAlreadyExistsError')return fail(409,'Another device saved changes. Refresh your journal to sync.')
  return fail(503,'Journal sync unavailable. Please try again.')
 }
}
