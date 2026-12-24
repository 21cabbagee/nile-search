import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

let sqlPromise: Promise<SqlJsStatic> | undefined;
let dbPromise: Promise<Database> | undefined;
const sqlModuleDir = path.join(process.cwd(), 'node_modules', 'sql.js', 'dist');
const sql = () => (sqlPromise ??= initSqlJs({ locateFile: (file) => path.join(sqlModuleDir, file) }));
function databasePath() {
  const configured = process.env.NILE_SQLITE_PATH;
  if (process.env.VERCEL && !configured) return '/tmp/nile.sqlite';
  return path.resolve(process.cwd(), configured || './data/nile.sqlite');
}
async function db() {
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    const SQL = await sql();
    const file = databasePath();
    const database = existsSync(file) ? new SQL.Database(readFileSync(file)) : new SQL.Database();
    database.run(`
      CREATE TABLE IF NOT EXISTS usage_ledger (id TEXT PRIMARY KEY, endpoint TEXT NOT NULL, mode TEXT NOT NULL, latency_ms INTEGER NOT NULL, cost_usd REAL NOT NULL, tokens_saved INTEGER NOT NULL, zdr INTEGER NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS websets (id TEXT PRIMARY KEY, name TEXT NOT NULL, criteria TEXT NOT NULL, status TEXT NOT NULL, schema_json TEXT NOT NULL, results_json TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS monitors (id TEXT PRIMARY KEY, name TEXT NOT NULL, query TEXT NOT NULL, interval_hours INTEGER NOT NULL, webhook_url TEXT NOT NULL, webhook_secret TEXT NOT NULL, active INTEGER NOT NULL, last_seen_json TEXT NOT NULL, history_json TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS api_keys (id TEXT PRIMARY KEY, key_hash TEXT NOT NULL UNIQUE, key_prefix TEXT NOT NULL, label TEXT NOT NULL, revoked INTEGER NOT NULL, created_at TEXT NOT NULL);
    `);
    return database;
  })();
  return dbPromise;
}
function persist(database: Database) {
  const file = databasePath();
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(database.export()));
}
function rows<T>(database: Database, sqlText: string, params: unknown[] = []): T[] {
  const statement = database.prepare(sqlText);
  statement.bind(params as (string | number | Uint8Array | null)[]);
  const output: T[] = [];
  while (statement.step()) output.push(statement.getAsObject() as T);
  statement.free();
  return output;
}
function hashKey(secret: string) { return createHash('sha256').update(secret).digest('hex'); }

export type UsageRow = { id:string; endpoint:string; mode:string; latencyMs:number; costUsd:number; tokensSaved:number; zdr:boolean; createdAt:string };
export type Webset = { id:string; name:string; criteria:string; status:'completed'|'running'|'failed'; schema:string[]; results:unknown[]; createdAt:string };
export type Monitor = { id:string; name:string; query:string; intervalHours:number; webhookUrl:string; webhookSecret:string; active:boolean; lastSeen:string[]; history:{at:string;added:number;status:string}[]; createdAt:string };
export type ApiKeyRecord = { id:string; prefix:string; label:string; revoked:boolean; createdAt:string };

export async function recordUsage(row: UsageRow) {
  if (row.zdr) return;
  const database = await db();
  database.run('INSERT INTO usage_ledger VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [row.id,row.endpoint,row.mode,row.latencyMs,row.costUsd,row.tokensSaved,0,row.createdAt]);
  database.run('DELETE FROM usage_ledger WHERE id IN (SELECT id FROM usage_ledger ORDER BY created_at DESC LIMIT -1 OFFSET 300)');
  persist(database);
}
export async function listUsage(limit=100) {
  const database = await db();
  const items = rows<Record<string,unknown>>(database,'SELECT * FROM usage_ledger ORDER BY created_at DESC LIMIT ?', [Math.min(300,Math.max(1,limit))]);
  return items.map((r):UsageRow=>({id:String(r.id),endpoint:String(r.endpoint),mode:String(r.mode),latencyMs:Number(r.latency_ms),costUsd:Number(r.cost_usd),tokensSaved:Number(r.tokens_saved),zdr:Boolean(r.zdr),createdAt:String(r.created_at)}));
}
export async function usageSummary() {
  const list = await listUsage(300);
  return { requests: list.length, costUsd: 0, tokensSaved: list.reduce((sum,item)=>sum+item.tokensSaved,0), today: list.filter(item=>item.createdAt.slice(0,10)===new Date().toISOString().slice(0,10)).length };
}
export async function createApiKey(label='Development key') {
  const database = await db();
  const secret = `nile_live_${randomBytes(24).toString('hex')}`;
  const item = { id: crypto.randomUUID(), prefix: `${secret.slice(0,19)}…`, label: label.slice(0,60), revoked: false, createdAt: new Date().toISOString() };
  database.run('INSERT INTO api_keys VALUES (?, ?, ?, ?, 0, ?)',[item.id,hashKey(secret),item.prefix,item.label,item.createdAt]);
  persist(database);
  return { ...item, key: secret };
}
export async function listApiKeys():Promise<ApiKeyRecord[]> {
  const database = await db();
  return rows<Record<string,unknown>>(database,'SELECT id,key_prefix,label,revoked,created_at FROM api_keys ORDER BY created_at DESC').map(r=>({id:String(r.id),prefix:String(r.key_prefix),label:String(r.label),revoked:Boolean(r.revoked),createdAt:String(r.created_at)}));
}
export async function revokeApiKey(id:string) {
  const database = await db();
  database.run('UPDATE api_keys SET revoked=1 WHERE id=?',[id]); persist(database);
}
export async function verifyApiKey(secret:string) {
  const database = await db();
  return rows<{revoked:number}>(database,'SELECT revoked FROM api_keys WHERE key_hash=?',[hashKey(secret)]).some(row=>!row.revoked);
}
export async function createWebset(input:{name:string;criteria:string;schema:string[];results:unknown[]}) {
  const database=await db();
  const item:Webset={id:crypto.randomUUID(),name:input.name,criteria:input.criteria,status:'completed',schema:input.schema,results:input.results,createdAt:new Date().toISOString()};
  database.run('INSERT INTO websets VALUES (?, ?, ?, ?, ?, ?, ?)',[item.id,item.name,item.criteria,item.status,JSON.stringify(item.schema),JSON.stringify(item.results),item.createdAt]);persist(database);return item;
}
export async function listWebsets():Promise<Webset[]> {
  const database=await db();
  return rows<Record<string,unknown>>(database,'SELECT * FROM websets ORDER BY created_at DESC').map(r=>({id:String(r.id),name:String(r.name),criteria:String(r.criteria),status:r.status as Webset['status'],schema:JSON.parse(String(r.schema_json)),results:JSON.parse(String(r.results_json)),createdAt:String(r.created_at)}));
}
export async function createMonitor(input:{name:string;query:string;intervalHours:number;webhookUrl:string;webhookSecret?:string}) {
  const database=await db();
  const item:Monitor={id:crypto.randomUUID(),name:input.name,query:input.query,intervalHours:input.intervalHours,webhookUrl:input.webhookUrl,webhookSecret:input.webhookSecret||randomBytes(24).toString('hex'),active:true,lastSeen:[],history:[],createdAt:new Date().toISOString()};
  database.run('INSERT INTO monitors VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)',[item.id,item.name,item.query,item.intervalHours,item.webhookUrl,item.webhookSecret,JSON.stringify(item.lastSeen),JSON.stringify(item.history),item.createdAt]);persist(database);return item;
}
export async function listMonitors():Promise<Monitor[]> {
  const database=await db();
  return rows<Record<string,unknown>>(database,'SELECT * FROM monitors ORDER BY created_at DESC').map(r=>({id:String(r.id),name:String(r.name),query:String(r.query),intervalHours:Number(r.interval_hours),webhookUrl:String(r.webhook_url),webhookSecret:String(r.webhook_secret),active:Boolean(r.active),lastSeen:JSON.parse(String(r.last_seen_json)),history:JSON.parse(String(r.history_json)),createdAt:String(r.created_at)}));
}
export async function updateMonitor(id:string,patch:Partial<Pick<Monitor,'active'|'history'|'lastSeen'>>) {
  const items=await listMonitors();const item=items.find(x=>x.id===id);if(!item)return null;const next={...item,...patch};const database=await db();database.run('UPDATE monitors SET active=?,last_seen_json=?,history_json=? WHERE id=?',[next.active?1:0,JSON.stringify(next.lastSeen),JSON.stringify(next.history),id]);persist(database);return next;
}
export async function deleteMonitor(id:string) { const database=await db();database.run('DELETE FROM monitors WHERE id=?',[id]);persist(database); }
