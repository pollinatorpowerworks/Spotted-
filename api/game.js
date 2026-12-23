import { get, put, del, BlobPreconditionFailedError } from '@vercel/blob'
import { api } from '../server.mjs'

const storage = {
  async get(path) {
    const result = await get(path, {access:'private', useCache:false})
    if (!result) return null
    return {etag:result.blob.etag, json:()=>new Response(result.stream).json()}
  },
  async put(path, data, {onlyIf}) {
    const etag = onlyIf.etagMatches
    try {
      return await put(path, data, {
        access:'private', contentType:'application/json', addRandomSuffix:false,
        ttlDays:1, allowOverwrite:!!etag, ...(etag ? {ifMatch:etag} : {})
      })
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return null
      throw error
    }
  },
  delete: path => del(path)
}

export default async function game(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  const fail=(status,error)=>res.status(status).json({error})
  if(req.method!=='POST')return fail(405,'Use the walk form to join.')
  if(req.headers['content-type']?.split(';')[0]!=='application/json')return fail(415,'Expected JSON.')
  if(req.headers['sec-fetch-site']==='cross-site')return fail(403,'Open Spotted! to play.')
  const b=req.body
  if(!b||JSON.stringify(b).length>2048||!['host','join','preview','read','start','finish','save'].includes(b.action)
     ||typeof b.key!=='string'||!/^[a-f0-9-]{36}$/.test(b.key)
     ||(b.action!=='host'&&typeof b.code!=='string')
     ||(b.action==='save'&&typeof b.id!=='string'))return fail(400,'Check the walk details.')
  try{
    res.status(200).json(await api(b,storage))
  }catch(error){
    if(error.name==='GameError')return fail(400,error.message)
    console.error('Walk storage error',error.name,error.code)
    return fail(503,'Walk sync is unavailable. Please try again shortly.')
  }
}
