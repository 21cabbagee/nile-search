import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import process from 'node:process';

const base=process.env.NILE_BASE_URL||'http://127.0.0.1:4317';
const externallyManaged=Boolean(process.env.NILE_BASE_URL);
const port=new URL(base).port||'4317';
let server;
async function waitReady(){const deadline=Date.now()+90_000;while(Date.now()<deadline){try{const res=await fetch(`${base}/api/health`);if(res.ok)return;}catch{}await new Promise(r=>setTimeout(r,800));}throw new Error('App did not become ready within 90 seconds.');}
async function json(path,options={}){const response=await fetch(`${base}${path}`,options);let body;try{body=await response.json();}catch{throw new Error(`${path} returned non-JSON (${response.status})`);}return {response,body};}
function assert(condition,message){if(!condition)throw new Error(message);}
try{
 if(!externallyManaged){const script=existsSync('apps/web/.next/BUILD_ID')?'start':'dev';server=spawn('pnpm',['--filter','@nile/web',script,'--port',port],{cwd:process.cwd(),stdio:'ignore',env:{...process.env,NILE_DEMO_MODE:'true',NILE_ALLOW_LIVE_SEARCH:'false',NILE_SQLITE_PATH:`/tmp/nile-smoke-${process.pid}.sqlite`}});}
 await waitReady();
 const health=await json('/api/health');assert(health.body.status==='ok','health endpoint did not report ok');
 const search=await json('/api/v1/search',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:'open-source search citation',mode:'lite',budgetMs:250,numResults:5,zdr:true})});
 assert(search.response.ok,`search returned ${search.response.status}`);assert(Array.isArray(search.body.results),'search results are not an array');assert(search.response.headers.has('x-nile-request-id'),'missing request id header');assert(search.response.headers.get('x-nile-cost-usd')==='0.000000','unexpected nonzero cost header');assert(search.body.zdr===true,'ZDR flag not passed through');
 const answer=await json('/api/v1/answer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:'What is BM25 ranking?',mode:'lite',zdr:true})});assert(answer.response.ok,'answer endpoint failed');assert(Array.isArray(answer.body.citations),'answer citations missing');
 const bad=await json('/api/v1/search',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:''})});assert(bad.response.status===400&&bad.body.error?.code==='INVALID_REQUEST','invalid request envelope mismatch');
 const blocked=await json('/api/v1/contents',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:'http://127.0.0.1:80/',maxTokens:100})});assert(blocked.response.status>=400,'private IP URL should be blocked');
 const webset=await json('/api/v1/websets',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Smoke set',criteria:'open source search tools'})});assert(webset.response.ok,'websets endpoint failed');
 const monitor=await json('/api/v1/monitors',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Smoke monitor',query:'BM25 search',intervalHours:6})});assert(monitor.response.ok,'monitor endpoint failed');
 const usage=await json('/api/v1/usage');assert(usage.response.ok,'usage endpoint failed');
 const keys=await json('/api/v1/keys',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({label:'Smoke test'})});assert(keys.response.ok&&keys.body.key?.key?.startsWith('nile_live_'),'key endpoint did not issue a key');
 console.log('NILE smoke tests passed: health, search headers, ZDR, answer citations, validation envelope, SSRF rejection, websets, monitors, usage and SHA-256 key flow.');
}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
finally{if(server){server.kill('SIGTERM');setTimeout(()=>server?.kill('SIGKILL'),2000).unref();}}
