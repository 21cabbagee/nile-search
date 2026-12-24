#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const args = parseArgs(process.argv.slice(2));
const baseUrl = (args.base ?? process.env.NILE_API_BASE ?? "http://localhost:3000").replace(/\/+$/, "");
const apiKey = args.key ?? process.env.NILE_API_KEY;
const limit = positiveInt(args.limit, Infinity);
const concurrency = positiveInt(args.concurrency, 1);
const timeoutMs = positiveInt(args["timeout-ms"], 20_000);
const queriesPath = args.queries ? path.resolve(args.queries) : path.join(scriptDir, "eval_queries.json");
const evalItems = JSON.parse(await readFile(queriesPath, "utf8"));
if (!Array.isArray(evalItems) || evalItems.some((item) => typeof item?.query !== "string")) throw new Error(`Invalid evaluation file: ${queriesPath}`);
const selected = evalItems.slice(0, Number.isFinite(limit) ? limit : undefined);
if (selected.length === 0) throw new Error("The evaluation set is empty.");
const observations = await mapLimit(selected, concurrency, (item) => runOne(item));
const successful = observations.filter((item) => item.ok);
const latencies = observations.map((item) => item.latencyMs).sort((a, b) => a - b);
const citationCount = successful.reduce((sum, item) => sum + item.citations, 0);
const queryTokenEstimate = selected.reduce((sum, item) => sum + whitespaceTokens(item.query), 0);
const resultTextTokenEstimate = successful.reduce((sum, item) => sum + item.resultTextTokens, 0);
const reportedTokenFields = sumReportedTokens(successful);
const report = {
  generatedAt: new Date().toISOString(), baseUrl, endpoint: "/api/v1/search", evaluationFile: path.relative(process.cwd(), queriesPath),
  selectedQueries: selected.length, concurrency,
  smoke: { requests: observations.length, succeeded: successful.length, failed: observations.length - successful.length, passRate: round(successful.length / observations.length, 4) },
  latencyMs: { min: round(Math.min(...latencies), 2), mean: round(latencies.reduce((sum, n) => sum + n, 0) / latencies.length, 2), p50: percentile(latencies, 0.5), p95: percentile(latencies, 0.95), max: round(Math.max(...latencies), 2) },
  citations: { totalAcrossSuccessfulResponses: citationCount, responsesWithAtLeastOne: successful.filter((item) => item.citations > 0).length },
  tokenCounters: { inputQueryWhitespaceTokenEstimate: queryTokenEstimate, returnedTextWhitespaceTokenEstimate: resultTextTokenEstimate, apiReportedTokenFields: reportedTokenFields, note: "Whitespace counts are local estimates, not model-tokenizer counts. API-reported values are included only when returned by the server." },
  failures: observations.filter((item) => !item.ok).map(({ id, query, status, error }) => ({ id, query, status, error })),
};
const markdown = renderMarkdown(report);
process.stdout.write(`${JSON.stringify(report, null, 2)}\n\n${markdown}\n`);
if (args.out) await writeFile(path.resolve(args.out), `${JSON.stringify(report, null, 2)}\n${markdown}`, "utf8");
if (report.smoke.failed > 0) process.exitCode = 1;

async function runOne(item) {
  const started = performance.now(); const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), timeoutMs); let status;
  try {
    const headers = { accept: "application/json", "content-type": "application/json" }; if (apiKey) headers.authorization = `Bearer ${apiKey}`;
    const response = await fetch(`${baseUrl}/api/v1/search`, { method: "POST", headers, body: JSON.stringify({ query: item.query, mode: "lite", budgetMs: 250, numResults: 5 }), signal: controller.signal });
    status = response.status; const raw = await response.text(); let body; try { body = raw ? JSON.parse(raw) : {}; } catch { throw new Error("Response body was not valid JSON"); }
    if (!response.ok) throw new Error(errorMessage(body, `HTTP ${response.status}`)); if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Response JSON was not an object");
    const items = Array.isArray(body.results) ? body.results : []; return { id: item.id, query: item.query, ok: true, status, latencyMs: round(performance.now() - started, 2), citations: countCitations(body, items), resultTextTokens: items.reduce((sum, result) => sum + whitespaceTokens(extractText(result)), 0), reportedTokens: findReportedTokens(body) };
  } catch (error) { return { id: item.id, query: item.query, ok: false, status, latencyMs: round(performance.now() - started, 2), citations: 0, resultTextTokens: 0, error: error?.name === "AbortError" ? `Timed out after ${timeoutMs} ms` : String(error?.message ?? error) }; }
  finally { clearTimeout(timeout); }
}
function countCitations(body, results) { const direct = Array.isArray(body.citations) ? body.citations : null; const candidates = direct ?? results.filter((item) => item && typeof item.url === "string"); const urls = new Set(candidates.map((item) => item?.url).filter((url) => typeof url === "string")); return urls.size || candidates.length; }
function findReportedTokens(body) { const usage = body.usage ?? body.tokenUsage ?? body.tokens; if (!usage || typeof usage !== "object" || Array.isArray(usage)) return null; const fields = {}; for (const key of ["inputTokens", "outputTokens", "totalTokens", "promptTokens", "completionTokens"]) if (Number.isFinite(usage[key])) fields[key] = usage[key]; return Object.keys(fields).length ? fields : null; }
function sumReportedTokens(items) { const totals = {}; let responsesWithReportedCounts = 0; for (const item of items) { if (!item.reportedTokens) continue; responsesWithReportedCounts += 1; for (const [key, value] of Object.entries(item.reportedTokens)) totals[key] = (totals[key] ?? 0) + value; } return { responsesWithReportedCounts, totals }; }
function extractText(value) { if (typeof value === "string") return value; if (!value || typeof value !== "object") return ""; return [value.title, value.snippet, value.text, value.content, value.description, ...(Array.isArray(value.highlights) ? value.highlights.map((item) => item?.text) : [])].filter((part) => typeof part === "string").join(" "); }
function whitespaceTokens(text) { const trimmed = String(text ?? "").trim(); return trimmed ? trimmed.split(/\s+/u).length : 0; }
function errorMessage(body, fallback) { return body?.error?.message ?? body?.message ?? fallback; }
function percentile(sortedValues, p) { const index = Math.max(0, Math.ceil(p * sortedValues.length) - 1); return round(sortedValues[index], 2); }
function round(value, decimals) { const factor = 10 ** decimals; return Math.round(value * factor) / factor; }
function positiveInt(value, fallback) { if (value === undefined) return fallback; const number = Number(value); if (!Number.isInteger(number) || number <= 0) throw new Error(`Expected a positive integer, got: ${value}`); return number; }
async function mapLimit(items, count, mapper) { const output = new Array(items.length); let next = 0; await Promise.all(Array.from({ length: Math.min(count, items.length) }, async () => { while (true) { const index = next++; if (index >= items.length) return; output[index] = await mapper(items[index]); } })); return output; }
function parseArgs(argv) { const parsed = {}; for (let i = 0; i < argv.length; i += 1) { const current = argv[i]; if (!current.startsWith("--")) throw new Error(`Unexpected argument: ${current}`); const [key, inline] = current.slice(2).split("=", 2); const value = inline ?? argv[i + 1]; if (inline === undefined && (!value || value.startsWith("--"))) throw new Error(`Missing value for --${key}`); parsed[key] = value; if (inline === undefined) i += 1; } return parsed; }
function renderMarkdown(data) { return ["# Live benchmark run", "", `- Generated: ${data.generatedAt}`, `- API: ${data.baseUrl}${data.endpoint}`, `- Queries: ${data.selectedQueries}`, `- Smoke: ${data.smoke.succeeded}/${data.smoke.requests} successful (${data.smoke.failed} failed)`, `- Latency (ms): min ${data.latencyMs.min}, mean ${data.latencyMs.mean}, p50 ${data.latencyMs.p50}, p95 ${data.latencyMs.p95}, max ${data.latencyMs.max}`, `- Citations: ${data.citations.totalAcrossSuccessfulResponses} counted across successful responses; ${data.citations.responsesWithAtLeastOne} responses had at least one`, `- Token counters: ${data.tokenCounters.inputQueryWhitespaceTokenEstimate} input-query whitespace tokens estimated; ${data.tokenCounters.returnedTextWhitespaceTokenEstimate} returned-text whitespace tokens estimated; ${data.tokenCounters.apiReportedTokenFields.responsesWithReportedCounts} responses included server token counters`, "", "Latency and counts describe this run only. Whitespace token counts are estimates. No quality, comparative, or performance-win claim is made."].join("\n"); }
