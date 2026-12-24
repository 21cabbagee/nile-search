import test from 'node:test';
import assert from 'node:assert/strict';
import { documents, topics } from '../site/corpus.mjs';
import { getHighlight, searchDocuments } from '../site/search.mjs';

const expectedTexts = [
  'The Next.js App Router uses React Server Components and supports layouts, nested routing, loading UI, error handling, and route handlers. Route handlers can expose HTTP endpoints for search and content APIs. Deploy a Next.js application to a serverless host for free within its plan limits.',
  'The Fetch API provides an interface for fetching resources across the network. Fetch uses Request and Response objects, supports AbortController for cancellation and timeouts, and can be used with async await. Validate response status and content before parsing results.',
  'Server-side request forgery defenses should validate destination addresses, allowlist destinations when possible, reject private and loopback IP ranges, disable redirects or validate every redirect target, and restrict protocols to HTTP and HTTPS. Block cloud metadata endpoints and local hostnames.',
  'SQLite is a small, fast, self-contained, high-reliability, full-featured SQL database engine. SQLite works well for local applications, prototypes, testing, embedded use, and many websites with moderate write concurrency. It requires no separate database server.',
  'Cheerio implements a subset of core jQuery for parsing and manipulating HTML. It provides a familiar API for server-side HTML extraction without a browser engine. Cheerio is useful for lightweight scraping when JavaScript rendering is not needed.',
  'The Vercel Hobby plan is a free plan with usage limits. Serverless functions are ephemeral, and local files should not be treated as durable storage. Check the current official plan documentation before deployment and keep within included limits.',
  'Supabase offers a free plan with a PostgreSQL database and service quotas. Free projects may pause after inactivity and quota limits apply. Never enable paid add-ons when operating with a zero-dollar budget.',
  'BM25 is a ranking function used by search engines to estimate the relevance of documents to a query. It combines term frequency, inverse document frequency and document length normalization. Reciprocal Rank Fusion can combine lexical and dense rankings without comparing raw score scales.',
  'HTTP is a stateless application protocol. Request and response headers carry metadata. Application-level zero data retention can prevent logging or persisting request bodies, but it cannot control logs retained by hosting infrastructure or upstream providers.',
  'Free-tier language model availability, model identifiers and request quotas can change. A robust application should make external model usage optional and keep a deterministic local fallback that does not depend on a model API.',
];

 test('exports the ten seeded summaries and the supported topic filters', () => {
  assert.equal(documents.length, 10);
  assert.deepEqual(topics, ['All', 'Development', 'Research', 'Security', 'Infrastructure']);
  assert.deepEqual(documents.map(({ text }) => text), expectedTexts);

  const requiredKeys = ['id', 'url', 'title', 'text', 'topic', 'author', 'initials', 'color', 'fetchedAt'];
  for (const doc of documents) {
    assert.deepEqual(Object.keys(doc).sort(), [...requiredKeys].sort());
    assert.ok(topics.includes(doc.topic));
    assert.equal(doc.fetchedAt, '2026-12-24T00:00:00.000Z');
  }
});

test('finds matching documents and returns no documents for a missing term', () => {
  const results = searchDocuments('React routing');
  assert.deepEqual(results.map(({ id }) => id), ['seed-next']);
  assert.ok(results[0].score > 0);
  assert.deepEqual(searchDocuments('unfindable-needle-xyz'), []);
});

test('applies topic and saved-ID filters, including to blank-query results', () => {
  assert.deepEqual(
    searchDocuments('', { topic: 'Infrastructure', savedIds: new Set(['seed-sqlite', 'seed-next']) })
      .map(({ id }) => id),
    ['seed-sqlite'],
  );
  assert.deepEqual(
    searchDocuments('', { savedIds: ['seed-next', 'seed-sqlite'] }).map(({ id }) => id),
    ['seed-next', 'seed-sqlite'],
  );
  assert.deepEqual(
    searchDocuments('database', { topic: 'Infrastructure', savedIds: ['seed-sqlite', 'seed-next'] })
      .map(({ id }) => id),
    ['seed-sqlite'],
  );
});

test('normalizes punctuation and deduplicates repeated query terms', () => {
  const once = searchDocuments('BM25, ranking!!');
  const repeated = searchDocuments('bm25 bm25, ranking');
  assert.deepEqual(once.map(({ id, score }) => ({ id, score })), repeated.map(({ id, score }) => ({ id, score })));
  assert.deepEqual(once.map(({ id }) => id), ['seed-bm25']);
});

test('uses real BM25 relevance and returns deterministic scores and ordering', () => {
  const first = searchDocuments('database');
  const second = searchDocuments('database');
  assert.deepEqual(first, second);
  assert.equal(first[0].id, 'seed-sqlite');
  assert.ok(first.every(({ score }) => Number.isFinite(score) && score > 0));

  const tied = searchDocuments('a').filter(({ id }) => ['seed-sqlite', 'seed-vercel'].includes(id));
  assert.deepEqual(tied.map(({ id }) => id), ['seed-sqlite', 'seed-vercel']);
  assert.equal(tied[0].score, tied[1].score);
});

test('returns verbatim matching source text and UTF-16 highlight offsets', () => {
  const doc = { text: '🧠 The BM25 ranking function is useful.' };
  const highlight = getHighlight(doc, 'bm25,');

  assert.equal(doc.text.slice(highlight.start, highlight.end), highlight.text);
  assert.ok(highlight.text.includes('BM25'));
  assert.equal(highlight.start, 0);
  assert.equal(highlight.end, doc.text.length);
});

test('chooses a matching sentence and falls back to a short verbatim prefix', () => {
  const doc = { text: 'First sentence. A quiet café considers BM25 scores carefully. Last sentence.' };
  const highlight = getHighlight(doc, 'BM25');
  assert.equal(highlight.text, 'A quiet café considers BM25 scores carefully.');
  assert.equal(doc.text.slice(highlight.start, highlight.end), highlight.text);
  assert.equal(highlight.start, doc.text.indexOf('A quiet'));

  const fallback = getHighlight({ text: 'A short exact source summary.' }, 'not-present');
  assert.equal(fallback.text, 'A short exact source summary.');
  assert.equal(fallback.start, 0);
  assert.equal(fallback.end, fallback.text.length);
});
