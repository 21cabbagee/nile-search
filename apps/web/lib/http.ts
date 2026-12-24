import { NextResponse } from 'next/server';
import { verifyApiKey } from './storage';

type Meta = { requestId?:string; modeUsed?:string; latencyMs?:number; costUsd?:number; tokensSaved?:number; freshnessHit?:string; zdr?:boolean };
const windows = new Map<string, number[]>();
export function requestId(){return `nile_req_${crypto.randomUUID()}`;}
export function apiJson(data:unknown,meta:Meta={},status=200){
  const id=meta.requestId??(data&&typeof data==='object'&&'requestId' in data?String((data as {requestId:unknown}).requestId):requestId());
  const headers=new Headers({'X-Nile-Request-Id':id,'X-Nile-Mode-Used':meta.modeUsed??'auto','X-Nile-Latency-Ms':String(Math.max(0,Math.round(meta.latencyMs??0))),'X-Nile-Cost-USD':(meta.costUsd??0).toFixed(6),'X-Nile-Tokens-Saved':String(Math.max(0,Math.round(meta.tokensSaved??0))),'X-Nile-Freshness-Hit':meta.freshnessHit??'index','X-Nile-ZDR':String(meta.zdr??false),'Cache-Control':'no-store'});
  return NextResponse.json(data,{status,headers});
}
export function apiError(code:string,message:string,status=400,meta:Meta={}){
  const id=meta.requestId??requestId();
  return apiJson({error:{code,message,requestId:id}}, {...meta,requestId:id},status);
}
export async function gateRequest(request:Request){
  const ip=request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()??'local';
  const now=Date.now();const timestamps=(windows.get(ip)??[]).filter(t=>now-t<60_000);
  if(timestamps.length>=60)return apiError('RATE_LIMITED','Rate limit reached (60 requests/minute in this demo). Wait a minute and retry.',429);
  timestamps.push(now);windows.set(ip,timestamps);
  if(process.env.NILE_REQUIRE_API_KEY==='true'){
    const bearer=request.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
    const key=request.headers.get('x-api-key')??bearer;
    if(!key||!(await verifyApiKey(key)))return apiError('UNAUTHORIZED','Provide a valid NILE key in X-API-Key or Authorization: Bearer.',401);
  }
  return null;
}
export async function parseJson(request:Request){try{return await request.json();}catch{return undefined;}}
