import { randomUUID } from 'node:crypto';
import { rankDocuments, computeRoutePlan, extractHighlights } from '@nile/engine';
import { SearchRequestSchema, type SearchDocument, type SearchRequest, type SearchResultItem } from '@nile/shared';
import { searchWeb } from '@nile/crawler';
import { seedDocuments } from './seed';
import { recordUsage } from './storage';

export async function performSearch(raw:unknown, requestId:string) {
  const request=SearchRequestSchema.parse(raw) as SearchRequest;
  const started=Date.now();
  const plan=computeRoutePlan(request.mode,request.budgetMs);
  const staleIndex=request.maxAgeHours!==undefined&&seedDocuments.some(document=>Date.now()-Date.parse(document.fetchedAt)>request.maxAgeHours!*60*60*1000);
  const shouldFreshen=(plan.allowLiveFetch||staleIndex)&&(process.env.NILE_ALLOW_LIVE_SEARCH!=='false');
  let liveDocs:SearchDocument[]=[];
  if(shouldFreshen){
    const remaining=Math.min(request.budgetMs,Number(process.env.NILE_LIVE_SEARCH_TIMEOUT_MS||3500));
    try{
      const routeTimeout=plan.liveFetchTimeoutMs||600;
      const hits=await searchWeb(request.query,{timeoutMs:Math.max(300,Math.min(remaining,routeTimeout)),limit:request.mode==='deep'||request.mode==='reasoning'?8:5});
      liveDocs=hits.map((hit,index)=>({id:`live-${index}-${randomUUID().slice(0,7)}`,url:hit.url,title:hit.title,category:request.category,text:[hit.snippet,hit.title].filter(Boolean).join(' '),fetchedAt:new Date().toISOString(),publishedAt:null}));
    }catch{liveDocs=[];}
  }
  let documents=[...seedDocuments,...liveDocs];
  if(request.includeDomains.length){const allowed=request.includeDomains.map(x=>x.toLowerCase().replace(/^www\./,''));documents=documents.filter(d=>{try{const host=new URL(d.url).hostname.toLowerCase().replace(/^www\./,'');return allowed.some(domain=>host===domain||host.endsWith(`.${domain}`));}catch{return false;}});}
  if(request.excludeDomains.length){const denied=request.excludeDomains.map(x=>x.toLowerCase().replace(/^www\./,''));documents=documents.filter(d=>{try{const host=new URL(d.url).hostname.toLowerCase().replace(/^www\./,'');return !denied.some(domain=>host===domain||host.endsWith(`.${domain}`));}catch{return false;}});}
  if(request.category!=='general')documents=documents.filter(d=>d.category===request.category);
  const ranked=rankDocuments(request.query,documents,plan.effectiveMode).slice(0,request.numResults);
  const results:SearchResultItem[]=ranked.map(({document,score})=>{
    const highlights=request.contents.highlights?extractHighlights(document.text,request.query,3):[];
    const item:SearchResultItem={id:document.id,url:document.url,title:document.title,category:document.category,publishedAt:document.publishedAt??null,fetchedAt:document.fetchedAt,score:Math.min(1,Math.max(0,score)),source:document.id.startsWith('live-')?'live':'index',highlights, ...(request.contents.text?{text:document.text.slice(0,request.contents.maxTokens*4)}:{})};
    if(request.decisions.length)item.decisions=request.decisions.map(question=>{const terms=question.toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>3);const body=document.text.toLowerCase();const match=terms.filter(term=>body.includes(term)).length;return {question,probability:terms.length?Math.min(.97,Math.max(.08,.22+.7*match/terms.length)):.5,verdict:terms.length>0&&match>=Math.ceil(terms.length*.5),...(highlights[0]?{evidenceSpan:{start:highlights[0].spanStart,end:highlights[0].spanEnd}}:{})};});
    return item;
  });
  const elapsed=Date.now()-started;
  const tokensSaved=results.reduce((sum,result)=>sum+(result.text?Math.max(0,Math.ceil(result.text.length/4)-Math.ceil((result.highlights?.map(h=>h.text).join(' ').length??0)/4)):Math.ceil((result.highlights?.map(h=>h.text).join(' ').length??0)/4)),0);
  const freshnessHit: 'index'|'live'|'hybrid'=liveDocs.length===0?'index':results.some(item=>item.source==='index')?'hybrid':'live';
  const response={requestId,modeUsed:plan.effectiveMode,latencyMs:elapsed,costUsd:0,tokensSaved,freshnessHit,zdr:request.zdr,results};
  await recordUsage({id:requestId,endpoint:'/v1/search',mode:plan.effectiveMode,latencyMs:elapsed,costUsd:0,tokensSaved,zdr:request.zdr,createdAt:new Date().toISOString()});
  return response;
}
