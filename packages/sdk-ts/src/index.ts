export type SearchMode = 'lite' | 'auto' | 'deep' | 'reasoning';
export type SearchCategory = 'general' | 'company' | 'people' | 'research_paper' | 'github' | 'news' | 'financial_report' | 'legal';
export interface ContentsOptions { highlights?: boolean; text?: boolean; maxTokens?: number; }
export interface SearchRequest { query:string; mode?:SearchMode; budgetMs?:number; numResults?:number; category?:SearchCategory; maxAgeHours?:number; includeDomains?:string[]; excludeDomains?:string[]; contents?:ContentsOptions; decisions?:string[]; zdr?:boolean; }
export interface HighlightSpan { text:string; spanStart:number; spanEnd:number; confidence:number; }
export interface DecisionResult { question:string; probability:number; verdict:boolean; evidenceSpan?:{start:number;end:number}; sourceUrl?:string; fetchedAt?:string; spanStart?:number; spanEnd?:number; }
export interface SearchResultItem { id:string; url:string; title:string; category:SearchCategory; publishedAt:string|null; fetchedAt:string; score:number; source:'index'|'live'|'hybrid'; highlights:HighlightSpan[]; text?:string; decisions?:DecisionResult[]; }
export interface SearchResponse { requestId:string; modeUsed:SearchMode; latencyMs:number; costUsd:number; tokensSaved:number; freshnessHit:'index'|'live'|'hybrid'; zdr:boolean; results:SearchResultItem[]; }
export interface ContentsRequest { url:string; maxTokens?:number; zdr?:boolean; }
export interface ContentsResponse { requestId:string; url:string; title:string; fetchedAt:string; text:string; spanStart:number; spanEnd:number; rawTokenEstimate:number; cleanTokenEstimate:number; tokensSaved:number; zdr:boolean; }
export interface AnswerRequest { query:string; mode?:SearchMode; budgetMs?:number; numResults?:number; maxTokens?:number; zdr?:boolean; }
export interface Citation { text:string; sourceUrl:string; fetchedAt:string; spanStart:number; spanEnd:number; confidence:number; }
export interface AnswerResponse { requestId:string; answer:string; citations:Citation[]; modeUsed:SearchMode; latencyMs:number; costUsd:number; tokensSaved:number; freshnessHit:'index'|'live'|'hybrid'; zdr:boolean; }
export interface DecisionsRequest { query:string; decisions:string[]; zdr?:boolean; }
export interface DecisionsResponse { requestId:string; decisions:DecisionResult[]; results:SearchResultItem[]; modeUsed:SearchMode; latencyMs:number; costUsd:number; tokensSaved:number; freshnessHit:'index'|'live'|'hybrid'; zdr:boolean; }
export interface WebsetRequest { name:string; criteria:string; schema?:string[]; }
export interface Webset { id:string; name:string; criteria:string; status:string; schema:string[]; results:Record<string,unknown>[]; createdAt:string; }
export interface MonitorRequest { name:string; query:string; intervalHours?:number; webhookUrl?:string; }
export interface Monitor { id:string; name:string; query:string; intervalHours:number; webhookUrl:string; active:boolean; lastSeen:string[]; history:{at:string;added:number;status:string}[]; createdAt:string; hasWebhookSecret?:boolean; }
export interface ApiKey { id:string; prefix:string; label:string; revoked:boolean; createdAt:string; }
export interface NileClientOptions { baseUrl?:string; apiKey?:string; headers?:HeadersInit; fetch?:typeof fetch; }
export interface ApiErrorBody { error?:{code?:string;message?:string;requestId?:string}; [key:string]:unknown; }
export class NileApiError extends Error { readonly status:number; readonly body:ApiErrorBody|unknown; constructor(status:number,body:ApiErrorBody|unknown){const candidate=body as ApiErrorBody|null;super(candidate?.error?.message??`NILE API returned HTTP ${status}`);this.name='NileApiError';this.status=status;this.body=body;} }

/** Small fetch-based client for the free NILE demo API. */
export class NileClient {
  private readonly baseUrl:string; private readonly apiKey?:string; private readonly headers?:HeadersInit; private readonly fetchImpl:typeof fetch;
  constructor(options:NileClientOptions={}){this.baseUrl=(options.baseUrl??'http://localhost:3000').replace(/\/+$/,'');this.apiKey=options.apiKey;this.headers=options.headers;this.fetchImpl=options.fetch??globalThis.fetch;if(!this.fetchImpl)throw new Error('This runtime does not provide fetch; pass options.fetch.');}
  search(request:SearchRequest){return this.post<SearchResponse>('/api/v1/search',request);}
  contents(request:ContentsRequest){return this.post<ContentsResponse>('/api/v1/contents',request);}
  answer(request:AnswerRequest){return this.post<AnswerResponse>('/api/v1/answer',request);}
  decisions(request:DecisionsRequest){return this.post<DecisionsResponse>('/api/v1/decisions',request);}
  createWebset(request:WebsetRequest){return this.post<{requestId:string;webset:Webset;adapter:string;costUsd:number}>('/api/v1/websets',request);}
  listWebsets(){return this.get<{requestId:string;websets:Webset[]}>('/api/v1/websets');}
  createMonitor(request:MonitorRequest){return this.post<{requestId:string;monitor:Monitor;scheduler:string}>('/api/v1/monitors',request);}
  listMonitors(){return this.get<{requestId:string;monitors:Monitor[];scheduler:string}>('/api/v1/monitors');}
  runMonitor(id:string){return this.post<{requestId:string;payload:unknown;signature:string;delivery:string;added:number;results:SearchResultItem[]}>(`/api/v1/monitors/${encodeURIComponent(id)}`,{});}
  setMonitorActive(id:string,active:boolean){return this.patch<{requestId:string;monitor:Monitor}>(`/api/v1/monitors/${encodeURIComponent(id)}`,{active});}
  deleteMonitor(id:string){return this.delete<{requestId:string;deleted:boolean}>(`/api/v1/monitors/${encodeURIComponent(id)}`);}
  usage(){return this.get<{requestId:string;summary:Record<string,number>;ledger:unknown[];costUsd:number}>('/api/v1/usage');}
  listKeys(){return this.get<{requestId:string;keys:ApiKey[]}>('/api/v1/keys');}
  createKey(label='Development key'){return this.post<{requestId:string;key:ApiKey&{key:string}}>('/api/v1/keys',{label});}
  revokeKey(id:string){return this.delete<{requestId:string;revoked:boolean}>('/api/v1/keys',{id});}
  private get<T>(path:string){return this.request<T>('GET',path);}
  private post<T>(path:string,payload:unknown){return this.request<T>('POST',path,payload);}
  private patch<T>(path:string,payload:unknown){return this.request<T>('PATCH',path,payload);}
  private delete<T>(path:string,payload?:unknown){return this.request<T>('DELETE',path,payload);}
  private async request<T>(method:string,path:string,payload?:unknown):Promise<T>{const headers=new Headers(this.headers);headers.set('accept','application/json');if(payload!==undefined)headers.set('content-type','application/json');if(this.apiKey)headers.set('authorization',`Bearer ${this.apiKey}`);const response=await this.fetchImpl(`${this.baseUrl}${path}`,{method,headers,...(payload!==undefined?{body:JSON.stringify(payload)}:{})});const type=response.headers.get('content-type')??'';let body:unknown;if(type.includes('json'))body=await response.json();else{const text=await response.text();body=text?{message:text}:undefined;}if(!response.ok)throw new NileApiError(response.status,body);return body as T;}
}
export function createNileClient(options:NileClientOptions={}){return new NileClient(options);}
