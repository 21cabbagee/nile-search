import { z } from 'zod';
import { apiError, apiJson, gateRequest, parseJson, requestId } from '../../../../lib/http';
import { performSearch } from '../../../../lib/search-service';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const schema=z.object({query:z.string().min(1).max(2000),mode:z.enum(['lite','auto','deep','reasoning']).default('auto'),budgetMs:z.number().int().min(100).max(60000).default(1200),numResults:z.number().int().min(1).max(10).default(5),maxTokens:z.number().int().min(100).max(16000).default(1000),zdr:z.boolean().default(false)});
export async function POST(request:Request){
  const gate=await gateRequest(request);if(gate)return gate;
  const id=requestId();const parsed=schema.safeParse(await parseJson(request));if(!parsed.success)return apiError('INVALID_REQUEST',parsed.error.issues.map(x=>x.message).join('; '),400,{requestId:id});
  try{const search=await performSearch({...parsed.data,contents:{highlights:true,text:true,maxTokens:parsed.data.maxTokens},decisions:[]},id);const citations=search.results.flatMap(result=>result.highlights.slice(0,1).map(span=>({text:span.text,sourceUrl:result.url,fetchedAt:result.fetchedAt,spanStart:span.spanStart,spanEnd:span.spanEnd,confidence:span.confidence}))).slice(0,4);const answer=citations.length?citations.map(c=>c.text).join(' '):'No relevant source was found in the local index. Try a broader query or a live search.';const data={requestId:id,answer,citations,modeUsed:search.modeUsed,latencyMs:search.latencyMs,costUsd:0,tokensSaved:search.tokensSaved,freshnessHit:search.freshnessHit,zdr:parsed.data.zdr};return apiJson(data,{requestId:id,modeUsed:data.modeUsed,latencyMs:data.latencyMs,tokensSaved:data.tokensSaved,freshnessHit:data.freshnessHit,zdr:data.zdr});}
  catch{return apiError('UPSTREAM_TIMEOUT','Answer extraction failed; retry with a shorter query.',504,{requestId:id});}
}
