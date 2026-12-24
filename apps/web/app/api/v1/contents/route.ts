import { z } from 'zod';
import { fetchPage, isPublicHttpUrl, packToTokenBudget } from '@nile/crawler';
import { apiError, apiJson, gateRequest, parseJson, requestId } from '../../../../lib/http';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const schema=z.object({url:z.string().url(),maxTokens:z.number().int().min(100).max(16000).default(1200),zdr:z.boolean().default(false)});
export async function POST(request:Request){
 const gate=await gateRequest(request);if(gate)return gate;const id=requestId();const parsed=schema.safeParse(await parseJson(request));
 if(!parsed.success)return apiError('INVALID_REQUEST',parsed.error.issues.map(x=>x.message).join('; '),400,{requestId:id});
 try{
  if(!(await isPublicHttpUrl(parsed.data.url)))return apiError('INVALID_REQUEST','Only public HTTP(S) pages on standard ports can be fetched; local and private-network targets are blocked.',422,{requestId:id});
  const page=await fetchPage(parsed.data.url,5000);
  if(!page.url||!page.text)return apiError('UPSTREAM_TIMEOUT','The public page could not be fetched or contained no extractable text.',422,{requestId:id});
  const packed=packToTokenBudget(page.text,parsed.data.maxTokens);
  const data={requestId:id,url:page.url,title:page.title,fetchedAt:page.fetchedAt,text:packed.markdown,spanStart:0,spanEnd:packed.markdown.length,rawTokenEstimate:packed.rawTokenEstimate,cleanTokenEstimate:packed.cleanTokenEstimate,tokensSaved:packed.tokensSaved,zdr:parsed.data.zdr};
  return apiJson(data,{requestId:id,tokensSaved:packed.tokensSaved,freshnessHit:'live',zdr:parsed.data.zdr});
 }catch{return apiError('UPSTREAM_TIMEOUT','Could not fetch that public page. Confirm it is reachable and retry.',504,{requestId:id});}
}
