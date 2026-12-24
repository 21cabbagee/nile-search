import { z } from 'zod';
import { apiError, apiJson, gateRequest, parseJson, requestId } from '../../../../lib/http';
import { performSearch } from '../../../../lib/search-service';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const schema=z.object({query:z.string().min(1).max(2000),decisions:z.array(z.string().min(1).max(300)).min(1).max(20),zdr:z.boolean().default(false)});
export async function POST(request:Request){
 const gate=await gateRequest(request);if(gate)return gate;const id=requestId();const parsed=schema.safeParse(await parseJson(request));if(!parsed.success)return apiError('INVALID_REQUEST',parsed.error.issues.map(x=>x.message).join('; '),400,{requestId:id});
 try{const search=await performSearch({query:parsed.data.query,mode:'auto',budgetMs:1000,numResults:5,contents:{highlights:true,text:true,maxTokens:1200},decisions:parsed.data.decisions,zdr:parsed.data.zdr},id);const decisions=search.results.flatMap(result=>(result.decisions??[]).map(decision=>({ ...decision,sourceUrl:result.url,fetchedAt:result.fetchedAt,spanStart:decision.evidenceSpan?.start??0,spanEnd:decision.evidenceSpan?.end??0 })));return apiJson({requestId:id,decisions,results:search.results,modeUsed:search.modeUsed,latencyMs:search.latencyMs,costUsd:0,tokensSaved:search.tokensSaved,freshnessHit:search.freshnessHit,zdr:parsed.data.zdr},{requestId:id,modeUsed:search.modeUsed,latencyMs:search.latencyMs,tokensSaved:search.tokensSaved,freshnessHit:search.freshnessHit,zdr:parsed.data.zdr});}
 catch{return apiError('UPSTREAM_TIMEOUT','Decision scoring failed. Retry with a shorter query.',504,{requestId:id});}
}
