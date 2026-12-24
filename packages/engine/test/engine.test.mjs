import assert from "node:assert/strict";
import test from "node:test";
import { computeRoutePlan, extractHighlights, rankDocuments, reciprocalRankFusion } from "../dist/index.js";
const document = (id, title, text) => ({ id, url: `https://example.test/${id}`, title, category: "general", text, fetchedAt: "2026-01-01T00:00:00.000Z", publishedAt: null });

test("route plans are local, deterministic, and budget bounded", () => {
  const lite = computeRoutePlan("lite", 50); assert.deepEqual(lite.rankingStages, ["bm25"]); assert.equal(lite.maxCandidates, 10);
  assert.equal(computeRoutePlan("deep", 9_000).maxResults, 20); assert.equal(computeRoutePlan("auto", Number.POSITIVE_INFINITY).budgetMs, 0);
});
test("ranking favors relevant documents and is deterministic", () => {
  const docs=[document("unrelated","Garden guide","How to grow tomatoes and herbs."),document("relevant","Climate policy analysis","Climate policy reduces emissions.")];
  const first=rankDocuments("climate policy",docs);assert.equal(first[0]?.document.id,"relevant");assert.deepEqual(first,rankDocuments("climate policy",docs));assert.deepEqual(rankDocuments("   ",docs),[]);
});
test("lite ranking uses lexical BM25 while auto uses reciprocal-rank fusion",()=>{
  const docs=[document("a","Climate policy","Climate policy emissions.") ,document("b","Climate policy climate","Climate policy.")];
  assert.ok(rankDocuments("climate policy",docs,"auto").every(x=>x.score>=0&&x.score<=1));
  assert.equal(computeRoutePlan("auto",800).effectiveMode,"auto");
});
test("reciprocal-rank fusion rewards agreement across rankings",()=>{
  const a=document("a","A","alpha"),b=document("b","B","beta"),c=document("c","C","gamma");
  const item=(doc,score)=>({document:doc,score,lexicalScore:score,semanticScore:score});
  const fused=reciprocalRankFusion([[item(a,.9),item(b,.8)],[item(b,.9),item(c,.8)]],60);
  assert.equal(fused[0]?.document.id,"b");assert.equal(fused.length,3);assert.ok((fused[0]?.score??0)>(fused[1]?.score??0));
});
test("highlights expose UTF-16 offsets in the original source body",()=>{
  const text="😀 A short note. Climate policy supports cleaner cities.";const [highlight]=extractHighlights(text,"climate policy");assert.ok(highlight);
  assert.equal(highlight.text,"Climate policy supports cleaner cities.");assert.equal(text.slice(highlight.spanStart,highlight.spanEnd),"Climate policy");assert.ok(highlight.spanStart>0);assert.equal(highlight.confidence,1);
});
