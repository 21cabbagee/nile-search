import { documents } from './corpus.mjs';

const TOKEN_PATTERN = /[\p{L}\p{M}\p{N}]+/gu;
const BM25_K1 = 1.2;
const BM25_B = 0.75;
const MAX_HIGHLIGHT_LENGTH = 180;

function normalizeToken(token) {
  return token.normalize('NFKC').toLowerCase();
}

function tokenizeWithOffsets(value) {
  const source = String(value ?? '');
  const tokens = [];
  TOKEN_PATTERN.lastIndex = 0;

  for (const match of source.matchAll(TOKEN_PATTERN)) {
    tokens.push({
      term: normalizeToken(match[0]),
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  return tokens;
}

const corpus = documents.map((doc) => {
  const tokens = [
    ...tokenizeWithOffsets(doc.title).map(({ term }) => term),
    ...tokenizeWithOffsets(doc.text).map(({ term }) => term),
  ];
  const frequencies = new Map();
  for (const term of tokens) frequencies.set(term, (frequencies.get(term) ?? 0) + 1);
  return { doc, tokens, frequencies, length: tokens.length };
});

const averageDocumentLength = corpus.length
  ? corpus.reduce((sum, entry) => sum + entry.length, 0) / corpus.length
  : 0;
const documentFrequency = new Map();
for (const entry of corpus) {
  for (const term of entry.frequencies.keys()) {
    documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
  }
}

function inverseDocumentFrequency(term) {
  const totalDocuments = corpus.length;
  const frequency = documentFrequency.get(term) ?? 0;
  return Math.log(1 + (totalDocuments - frequency + 0.5) / (frequency + 0.5));
}

function getSavedSet(savedIds) {
  if (savedIds === null) return null;
  if (savedIds instanceof Set) return savedIds;
  if (Array.isArray(savedIds)) return new Set(savedIds);
  if (savedIds && typeof savedIds !== 'string' && typeof savedIds[Symbol.iterator] === 'function') {
    return new Set(savedIds);
  }
  return new Set();
}

/** Search the bundled corpus using BM25 and optional topic/saved-ID filters. */
export function searchDocuments(query, { topic = 'All', savedIds = null } = {}) {
  const terms = [...new Set(tokenizeWithOffsets(query).map(({ term }) => term))];
  const savedSet = getSavedSet(savedIds);
  const eligible = corpus
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => (topic === 'All' || entry.doc.topic === topic)
      && (savedSet === null || savedSet.has(entry.doc.id)));

  if (terms.length === 0) {
    return eligible.map(({ entry }) => ({ ...entry.doc, score: 0 }));
  }

  const ranked = [];
  for (const { entry, index } of eligible) {
    let score = 0;
    for (const term of terms) {
      const frequency = entry.frequencies.get(term) ?? 0;
      if (frequency === 0) continue;

      const idf = inverseDocumentFrequency(term);
      const lengthNormalization = averageDocumentLength === 0
        ? 0
        : 1 - BM25_B + BM25_B * (entry.length / averageDocumentLength);
      score += idf * (frequency * (BM25_K1 + 1))
        / (frequency + BM25_K1 * lengthNormalization);
    }
    if (score > 0) ranked.push({ entry, index, score });
  }

  ranked.sort((left, right) => right.score - left.score || left.index - right.index);
  return ranked.map(({ entry, score }) => ({ ...entry.doc, score }));
}

function sentenceRanges(text) {
  const ranges = [];
  const pattern = /[^.!?]+(?:[.!?]+|$)/gu;
  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const leadingWhitespace = raw.match(/^\s*/u)[0].length;
    const trailingWhitespace = raw.match(/\s*$/u)[0].length;
    const start = match.index + leadingWhitespace;
    const end = match.index + raw.length - trailingWhitespace;
    if (end > start) ranges.push({ start, end });
  }
  return ranges;
}

function clipPrefix(text, maxLength) {
  if (text.length <= maxLength) return text.length;
  const whitespaceBefore = text.lastIndexOf(' ', maxLength);
  if (whitespaceBefore > 0) return whitespaceBefore;
  const whitespaceAfter = text.indexOf(' ', maxLength);
  if (whitespaceAfter > 0 && whitespaceAfter <= maxLength + 24) return whitespaceAfter;
  return maxLength;
}

function selectExcerpt(text, range, hit) {
  let { start, end } = range;
  if (end - start <= MAX_HIGHLIGHT_LENGTH) return { start, end };

  start = Math.max(start, hit.start - Math.floor(MAX_HIGHLIGHT_LENGTH * 0.4));
  if (start > range.start) {
    const boundary = text.lastIndexOf(' ', start);
    if (boundary >= range.start) start = boundary + 1;
    else {
      const nextBoundary = text.indexOf(' ', start);
      if (nextBoundary >= 0 && nextBoundary < hit.start) start = nextBoundary + 1;
      else start = range.start;
    }
  }

  end = Math.min(range.end, start + MAX_HIGHLIGHT_LENGTH);
  if (end < range.end) {
    const boundary = text.lastIndexOf(' ', end);
    if (boundary >= hit.end) end = boundary;
    else {
      const nextBoundary = text.indexOf(' ', end);
      if (nextBoundary >= hit.end && nextBoundary < range.end
          && nextBoundary - start <= MAX_HIGHLIGHT_LENGTH + 24) {
        end = nextBoundary;
      }
    }
  }

  // The matching term must remain wholly inside the returned source excerpt.
  if (hit.start < start || hit.end > end) return { start: range.start, end: range.end };
  return { start, end };
}

/** Return a verbatim source excerpt and UTF-16 offsets for an exact text span. */
export function getHighlight(doc, query) {
  const source = String(doc?.text ?? '');
  if (!source) return { text: '', start: 0, end: 0 };

  const queryTerms = new Set(tokenizeWithOffsets(query).map(({ term }) => term));
  const sourceTokens = tokenizeWithOffsets(source);
  const ranges = sentenceRanges(source);
  let chosen = null;

  if (queryTerms.size > 0) {
    for (const range of ranges) {
      const hits = sourceTokens.filter((token) => token.start >= range.start
        && token.end <= range.end && queryTerms.has(token.term));
      if (hits.length === 0) continue;
      const distinctTerms = new Set(hits.map(({ term }) => term)).size;
      if (!chosen || distinctTerms > chosen.distinctTerms) {
        chosen = { range, hit: hits[0], distinctTerms };
      }
    }
  }

  if (!chosen) {
    const end = clipPrefix(source, MAX_HIGHLIGHT_LENGTH);
    return { text: source.slice(0, end), start: 0, end };
  }

  const excerpt = selectExcerpt(source, chosen.range, chosen.hit);
  return {
    text: source.slice(excerpt.start, excerpt.end),
    start: excerpt.start,
    end: excerpt.end,
  };
}
