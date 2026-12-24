import assert from 'node:assert/strict';
import test from 'node:test';
import { SearchRequestSchema } from '../dist/index.js';

test('SearchRequestSchema matches blueprint defaults', () => {
  assert.deepEqual(SearchRequestSchema.parse({ query: 'climate policy' }), {
    query: 'climate policy', mode: 'auto', budgetMs: 800, numResults: 10, category: 'general',
    includeDomains: [], excludeDomains: [], contents: { highlights: true, text: false, maxTokens: 1200 }, decisions: [], zdr: false,
  });
});
test('SearchRequestSchema accepts documented filters and nested contents', () => {
  const parsed = SearchRequestSchema.parse({ query: 'annual report', mode: 'deep', budgetMs: 2000, category: 'financial_report', includeDomains: ['example.com'], maxAgeHours: 72, contents: { text: true, maxTokens: 500 } });
  assert.equal(parsed.mode, 'deep'); assert.equal(parsed.contents.highlights, true); assert.equal(parsed.contents.text, true);
  assert.equal(parsed.contents.maxTokens, 500); assert.deepEqual(parsed.includeDomains, ['example.com']);
});
test('SearchRequestSchema rejects invalid query, category and budgets', () => {
  assert.equal(SearchRequestSchema.safeParse({ query: ' ' }).success, false);
  assert.equal(SearchRequestSchema.safeParse({ query: 'x', category: 'unknown' }).success, false);
  assert.equal(SearchRequestSchema.safeParse({ query: 'x', budgetMs: 10 }).success, false);
});
