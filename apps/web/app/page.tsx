'use client';

import { useMemo, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Clock3, Compass, Copy, Database, ExternalLink, FileText, Filter, Globe2, Info, LoaderCircle, Search, ShieldCheck, SlidersHorizontal, Sparkles, Terminal, Waypoints, Zap } from 'lucide-react';

type Result = { id: string; url: string; title: string; category: string; publishedAt: string | null; fetchedAt: string; score: number; source: 'index'|'live'|'hybrid'; highlights: {text:string;spanStart:number;spanEnd:number;confidence:number}[]; text?: string };
type Response = { requestId: string; modeUsed: string; latencyMs: number; costUsd: number; tokensSaved: number; freshnessHit: string; zdr: boolean; results: Result[] };
const presets = ['Open-source vector databases with local-first support', 'How to prevent SSRF when building a web crawler', 'Free deployment options for a Next.js search API'];

export default function Playground() {
  const [query, setQuery] = useState('Open-source AI search with verifiable citations');
  const [mode, setMode] = useState('auto');
  const [budget, setBudget] = useState(800);
  const [maxTokens, setMaxTokens] = useState(1200);
  const [zdr, setZdr] = useState(false);
  const [contentText, setContentText] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<Response | null>(null);
  const [view, setView] = useState<'results'|'json'>('results');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const payload = useMemo(() => ({ query, mode, budgetMs: budget, numResults: 6, category: 'general', contents: { highlights: true, text: contentText, maxTokens }, decisions: [], zdr }), [query, mode, budget, contentText, maxTokens, zdr]);

  async function runSearch(nextQuery?: string) {
    const q = (nextQuery ?? query).trim();
    if (!q || isLoading) return;
    if (nextQuery) setQuery(nextQuery);
    setError(''); setIsLoading(true); setView('results');
    try {
      const response = await fetch('/api/v1/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...payload, query: q }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error?.message || 'Search could not be completed.');
      setData(body);
    } catch (e) { setError(e instanceof Error ? e.message : 'Search failed. Please try again.'); }
    finally { setIsLoading(false); }
  }
  async function copyJson() { await navigator.clipboard.writeText(JSON.stringify(data, null, 2)); setCopied(true); setTimeout(() => setCopied(false), 1400); }

  return <AppShell active="/">
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> AGENT-READY WEB INTELLIGENCE</div><h1>Search, without the black box.</h1><p className="page-subtitle">Fresh web results, clean context and source spans — in one request.</p></div><div className="heading-actions"><span className="mode-indicator"><span className="status-dot"/> HYBRID ROUTER</span><button className="soft-button" onClick={()=>setQuery('')}>New search <span className="shortcut">⌘ K</span></button></div></div>
    <section className="query-panel panel">
      <div className="query-label"><span className="query-prompt-icon"><Search size={17}/></span><label htmlFor="query">YOUR SEARCH PROMPT</label><span className="query-label-note">Natural language · up to 2,000 characters</span></div>
      <textarea id="query" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();void runSearch();}}} placeholder="Ask a question or describe what you want to find…" maxLength={2000}/>
      <div className="query-footer"><div className="query-hints"><span><Globe2 size={13}/> Search the open web</span><span className="hint-dot"/><span><ShieldCheck size={13}/> Provenance attached</span></div><button className="primary-button" onClick={()=>void runSearch()} disabled={isLoading||!query.trim()}>{isLoading?<><LoaderCircle size={16} className="spin"/> Searching</>:<><Search size={16}/> Run search <span className="button-key">↵</span></>}</button></div>
    </section>
    <div className="options-row"><div className="mode-control"><span className="control-label">MODE</span>{['lite','auto','deep'].map(m=><button key={m} className={`mode-option ${mode===m?'selected':''}`} onClick={()=>setMode(m)}>{m==='lite'?<Zap size={13}/>:m==='auto'?<Sparkles size={13}/>:<WaypointsIcon/>}{m}</button>)}</div><div className="option-separator"/><label className="range-control"><span className="control-label">BUDGET</span><input aria-label="Latency budget" type="range" min="250" max="4000" step="50" value={budget} onChange={e=>setBudget(Number(e.target.value))}/><b>{budget}<small> ms</small></b></label><div className="option-separator"/><label className="toggle-control"><span className="control-label">ZDR</span><button type="button" role="switch" aria-checked={zdr} className={`switch ${zdr?'on':''}`} onClick={()=>setZdr(!zdr)}><i/></button><span>{zdr?'On':'Off'}</span><span title="Request body and content are not written to the app usage ledger. Hosting logs are outside the app's control."><Info size={14}/></span></label><button className="text-control" onClick={()=>setContentText(!contentText)}><FileText size={14}/>{contentText?'Text + highlights':'Highlights only'}<ChevronDown size={13}/></button></div>
    <div className="suggestion-row"><span>TRY A PROMPT</span>{presets.map(p=><button key={p} onClick={()=>void runSearch(p)}>{p}<ArrowUpRight size={12}/></button>)}</div>
    <div className="results-toolbar"><div className="results-heading"><h2>Search results</h2><span className="result-count">{data?data.results.length:'—'} sources</span></div><div className="toolbar-actions"><span className="freshness-pill"><span className="tiny-dot"/>{data?.freshnessHit==='live'?'LIVE FETCH':data?.freshnessHit==='hybrid'?'HYBRID INDEX':'LOCAL INDEX'}</span><button className={`view-toggle ${view==='results'?'active':''}`} onClick={()=>setView('results')}>Results</button><button className={`view-toggle ${view==='json'?'active':''}`} onClick={()=>setView('json')}>JSON</button></div></div>
    {error&&<div className="error-banner"><Info size={16}/>{error}<button onClick={()=>void runSearch()}>Retry</button></div>}
    {isLoading&&!data&&<div className="empty-results panel"><LoaderCircle size={22} className="spin"/><b>Searching the web and local index…</b><span>Live fetch may fall back to the local corpus if the free search endpoint is unavailable.</span></div>}
    {data&&view==='json'&&<section className="json-panel panel"><div className="json-toolbar"><span><Terminal size={15}/> RESPONSE JSON</span><button className="copy-button" onClick={()=>void copyJson()}>{copied?<Check size={14}/>:<Copy size={14}/>} {copied?'Copied':'Copy JSON'}</button></div><pre>{JSON.stringify(data,null,2)}</pre></section>}
    {data&&view==='results'&&<div className="results-layout"><div className="result-list">{data.results.length?data.results.map((r,i)=><article className="result-card panel" key={r.id}><div className="result-card-top"><span className="result-rank">{String(i+1).padStart(2,'0')}</span><span className={`source-tag ${r.source}`}>{r.source==='live'?'LIVE WEB':r.source==='hybrid'?'HYBRID':'LOCAL INDEX'}</span><span className="result-category">{r.category.replace('_',' ')}</span><button className="result-more" aria-label="Show source provenance" onClick={()=>setExpanded(expanded===r.id?null:r.id)}><Filter size={15}/></button></div><a href={r.url} target="_blank" rel="noreferrer" className="result-title">{r.title}<ExternalLink size={14}/></a><div className="result-url">{r.url.replace(/^https?:\/\//,'')}</div>{r.highlights?.slice(0,2).map((h,n)=><p className="result-snippet" key={n}><span className="quote-mark">“</span>{h.text}<span className="quote-mark">”</span></p>)}{r.text&&!r.highlights?.length&&<p className="result-snippet">{r.text.slice(0,280)}</p>}{expanded===r.id&&<div className="provenance-box"><div><b>Source provenance</b><span>Source span offsets refer to the returned document text.</span></div>{r.highlights?.map((h,n)=><code key={n}>span {h.spanStart}–{h.spanEnd} · confidence {(h.confidence*100).toFixed(0)}%</code>)}<code>Fetched {new Date(r.fetchedAt).toLocaleString()}</code></div>}<div className="result-card-foot"><span><Clock3 size={13}/> {new Date(r.fetchedAt).toLocaleDateString()}</span><span>Relevance <b>{Math.round(r.score*100)}%</b></span></div></article>):<div className="empty-results panel"><Search size={22}/><b>No matching sources found</b><span>Try a broader search or enable the live index.</span></div>}</div><aside className="insight-column"><div className="insight-card panel"><div className="insight-card-head"><span className="insight-icon"><Sparkles size={16}/></span><span>REQUEST INSIGHTS</span></div><div className="insight-stat-grid"><div><b>{data.latencyMs}<small>ms</small></b><span>Latency</span></div><div><b>{data.costUsd===0?'$0.00':`$${data.costUsd.toFixed(4)}`}</b><span>Request cost</span></div><div><b>{data.tokensSaved.toLocaleString()}</b><span>Tokens saved</span></div><div><b>{data.modeUsed}</b><span>Mode used</span></div></div><div className="insight-divider"/><div className="insight-note"><ShieldCheck size={15}/><span>{data.zdr?'ZDR enabled: app request content was not written to the usage ledger.':'Usage ledger stores request metadata only; query text is not persisted.'}</span></div><div className="insight-note"><Database size={15}/><span>Fallback: {data.freshnessHit==='live'?'Open web result scrape':'seeded local demo corpus'}.</span></div></div><div className="route-card panel"><div className="route-card-head"><span>ROUTE PLAN</span><span className="route-ok">ACTIVE</span></div><div className="route-line"><span className="route-node done"/><div><b>Query analysis</b><small>Local deterministic ranker</small></div><Check size={14}/></div><div className="route-line"><span className={`route-node ${data.freshnessHit==='live'?'done':'muted'}`}/><div><b>Freshness check</b><small>{data.freshnessHit==='live'?'Public HTML search scrape':'Local fallback available'}</small></div><ArrowDown size={14}/></div><div className="route-line last"><span className="route-node done"/><div><b>Context packing</b><small>Up to {maxTokens.toLocaleString()} tokens</small></div><Check size={14}/></div></div><div className="citation-note"><Info size={14}/><span>Highlights map to exact offsets in each result’s returned text.</span></div></aside></div>}
    {!data&&!isLoading&&<div className="initial-state"><div className="initial-icon"><Compass size={20}/></div><div><b>Ready when you are</b><p>Run a search to see ranked sources, citation spans, cost headers and freshness routing.</p></div><span><SlidersHorizontal size={14}/> Tuned for agents</span></div>}
    {data&&<div className="response-footer"><span>Request ID <code>{data.requestId}</code></span><span><ShieldCheck size={13}/> Cost is always $0 in demo mode</span></div>}
  </AppShell>;
}

function WaypointsIcon(){return <Waypoints size={13}/>;}
