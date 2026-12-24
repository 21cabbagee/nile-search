import { ZodError } from 'zod';
import { SearchRequestSchema } from '@nile/shared';
import { apiError, apiJson, gateRequest, parseJson, requestId } from '../../../../lib/http';
import { performSearch } from '../../../../lib/search-service';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request:Request){
  const gate=await gateRequest(request);if(gate)return gate;
  const id=requestId();const raw=await parseJson(request);
  const validation=SearchRequestSchema.safeParse(raw);
  if(!validation.success)return apiError('INVALID_REQUEST',validation.error.issues.map(x=>x.message).join('; '),400,{requestId:id});
  try{const data=await performSearch(validation.data,id);return apiJson(data,{requestId:id,modeUsed:data.modeUsed,latencyMs:data.latencyMs,costUsd:0,tokensSaved:data.tokensSaved,freshnessHit:data.freshnessHit,zdr:data.zdr});}
  catch(error){if(error instanceof ZodError)return apiError('INVALID_REQUEST',error.issues.map(x=>x.message).join('; '),400,{requestId:id});return apiError('UPSTREAM_TIMEOUT','Search is temporarily unavailable; the local index remains available. Retry with mode=lite.',504,{requestId:id});}
}
