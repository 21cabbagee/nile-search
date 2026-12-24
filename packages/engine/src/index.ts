import type { SearchCategory } from "@nile/shared";

type SearchMode = "lite" | "auto" | "deep" | "reasoning";
type RankingStage = "bm25" | "hashed-vector" | "reciprocal-rank-fusion";

/** Structural counterpart of @nile/shared's SearchDocument; kept type-only/local. */
export interface RankableDocument {
  id: string;
  url: string;
  title: string;
  category: SearchCategory;
  text: string;
  fetchedAt: string;
  publishedAt: string | null;
}

export interface RankedDocument {
  document: RankableDocument;
  score: number;
  lexicalScore: number;
  semanticScore: number;
}

export interface RoutePlan {
  effectiveMode: SearchMode;
  allowLiveFetch: boolean;
  liveFetchTimeoutMs: number;
  maxSubQueries: number;
  mode: SearchMode;
  budgetMs: number;
  maxCandidates: number;
  maxResults: number;
  rankingStages: readonly RankingStage[];
}

export interface HighlightSpan {
  /** Excerpt containing the match. */
  text: string;
  /** UTF-16 code-unit offset into `text`, inclusive. */
  spanStart: number;
  /** UTF-16 code-unit offset into `text`, exclusive. */
  spanEnd: number;
  /** Query-term coverage in [0, 1]. */
  confidence: number;
}

const MODE_SETTINGS: Record<SearchMode, { maxCandidates: number; maxResults: number; stages: readonly RankingStage[] }> = {
  lite: { maxCandidates: 24, maxResults: 5, stages: ["bm25"] },
  auto: { maxCandidates: 64, maxResults: 10, stages: ["bm25", "hashed-vector", "reciprocal-rank-fusion"] },
  deep: { maxCandidates: 160, maxResults: 20, stages: ["bm25", "hashed-vector", "reciprocal-rank-fusion"] },
  reasoning: { maxCandidates: 128, maxResults: 12, stages: ["bm25", "hashed-vector", "reciprocal-rank-fusion"] },
};

/** Plan local ranking work only; this function performs no I/O or network access. */
export function computeRoutePlan(mode: SearchMode, budgetMs: number): RoutePlan {
  const normalizedBudget = Number.isFinite(budgetMs)
    ? Math.min(120_000, Math.max(0, Math.floor(budgetMs)))
    : 0;
  const effectiveMode: SearchMode = normalizedBudget <= 250 || mode === "lite"
    ? "lite"
    : normalizedBudget <= 1_000 || mode === "auto"
      ? "auto"
      : mode;
  const settings = MODE_SETTINGS[effectiveMode];
  const budgetLimitedCandidates = Math.max(1, Math.floor(normalizedBudget / 5));

  return {
    effectiveMode,
    allowLiveFetch: effectiveMode !== "lite",
    liveFetchTimeoutMs: effectiveMode === "lite" ? 0 : Math.min(effectiveMode === "auto" ? 450 : 2_500, Math.floor(normalizedBudget * 0.45)),
    maxSubQueries: effectiveMode === "reasoning" ? 5 : effectiveMode === "auto" || effectiveMode === "lite" ? 1 : 3,
    mode: effectiveMode,
    budgetMs: normalizedBudget,
    maxCandidates: Math.min(settings.maxCandidates, budgetLimitedCandidates),
    maxResults: settings.maxResults,
    rankingStages: [...settings.stages],
  };
}

const TOKEN_PATTERN = /[\p{L}\p{N}]+/gu;

function tokenize(value: string): string[] {
  return (value.normalize("NFKC").toLowerCase().match(TOKEN_PATTERN) ?? []);
}

function tokenCounts(tokens: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return counts;
}

function bm25Score(
  queryTokens: readonly string[],
  documentTokens: readonly string[],
  titleTokens: readonly string[],
  documentFrequency: ReadonlyMap<string, number>,
  documentCount: number,
  averageLength: number,
): number {
  const bodyCounts = tokenCounts(documentTokens);
  const titleCounts = tokenCounts(titleTokens);
  const weightedLength = documentTokens.length + titleTokens.length * 2.2;
  const k1 = 1.2;
  const b = 0.75;
  let score = 0;

  for (const term of new Set(queryTokens)) {
    const bodyFrequency = bodyCounts.get(term) ?? 0;
    const titleFrequency = titleCounts.get(term) ?? 0;
    const frequency = bodyFrequency + titleFrequency * 2.2;
    if (frequency === 0) continue;

    const frequencyInCorpus = documentFrequency.get(term) ?? 0;
    const inverseDocumentFrequency = Math.log(
      1 + (documentCount - frequencyInCorpus + 0.5) / (frequencyInCorpus + 0.5),
    );
    const lengthNormalization = 1 - b + b * (weightedLength / Math.max(1, averageLength));
    score += inverseDocumentFrequency * ((frequency * (k1 + 1)) / (frequency + k1 * lengthNormalization));
  }
  return score;
}

const VECTOR_DIMENSIONS = 1_024;

function hashToken(token: string): { index: number; sign: number } {
  let hash = 0x811c9dc5;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return {
    index: hash % VECTOR_DIMENSIONS,
    sign: (hash & 0x80000000) === 0 ? 1 : -1,
  };
}

function hashedVector(tokens: readonly string[]): Float64Array {
  const vector = new Float64Array(VECTOR_DIMENSIONS);
  const counts = tokenCounts(tokens);
  for (const [token, count] of counts) {
    const feature = hashToken(token);
    vector[feature.index] += feature.sign * (1 + Math.log(count));
  }
  return vector;
}

function cosineSimilarity(left: Float64Array, right: Float64Array): number {
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let index = 0; index < VECTOR_DIMENSIONS; index += 1) {
    const leftValue = left[index] ?? 0;
    const rightValue = right[index] ?? 0;
    dot += leftValue * rightValue;
    leftNorm += leftValue * leftValue;
    rightNorm += rightValue * rightValue;
  }
  if (leftNorm === 0 || rightNorm === 0) return 0;
  return Math.max(0, Math.min(1, dot / Math.sqrt(leftNorm * rightNorm)));
}

function compareStrings(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

/** Rank documents with deterministic BM25 and signed feature-hash cosine similarity. */
export function rankDocuments(
  query: string,
  docs: readonly RankableDocument[],
  mode: SearchMode = "auto",
): RankedDocument[] {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0 || docs.length === 0) return [];

  const prepared = docs.map((document, inputIndex) => {
    const documentTokens = tokenize(document.text);
    const titleTokens = tokenize(document.title);
    return {
      document,
      inputIndex,
      documentTokens,
      titleTokens,
      allTokens: [...documentTokens, ...titleTokens],
      length: documentTokens.length + titleTokens.length * 2.2,
    };
  });

  const documentFrequency = new Map<string, number>();
  for (const item of prepared) {
    for (const term of new Set(item.allTokens)) {
      documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
    }
  }
  const averageLength = prepared.reduce((sum, item) => sum + item.length, 0) / prepared.length;
  const queryVector = hashedVector(queryTokens);
  const rawScores = prepared.map((item) =>
    bm25Score(
      queryTokens,
      item.documentTokens,
      item.titleTokens,
      documentFrequency,
      prepared.length,
      averageLength,
    ),
  );

  const scored = prepared
    .map((item, index): RankedDocument & { inputIndex: number } => {
      const rawLexicalScore = rawScores[index] ?? 0;
      // Squash BM25 to [0, 1] while preserving its ordering and a useful headroom.
      const lexicalScore = rawLexicalScore / (rawLexicalScore + 3);
      const semanticScore = cosineSimilarity(queryVector, hashedVector(item.allTokens));
      return {
        document: item.document,
        lexicalScore,
        semanticScore,
        score: 0,
        inputIndex: item.inputIndex,
      };
    })
    .map(({ inputIndex: _inputIndex, ...result }) => result);
  const stableOrder = (left: RankedDocument, right: RankedDocument) =>
    compareStrings(left.document.id, right.document.id) || compareStrings(left.document.url, right.document.url);
  const lexicalRanking = [...scored].sort((left, right) => right.lexicalScore - left.lexicalScore || stableOrder(left, right));
  if (mode === "lite") return lexicalRanking.map((item) => ({ ...item, score: item.lexicalScore }));
  const vectorRanking = [...scored].sort((left, right) => right.semanticScore - left.semanticScore || stableOrder(left, right));
  const fused = reciprocalRankFusion([lexicalRanking, vectorRanking], 60);
  const maximumTwoListScore = 2 / 61;
  return fused.map((item) => ({ ...item, score: Math.min(1, item.score / maximumTwoListScore) }));
}

/** Fuse ranked lists using standard 1 / (k + rank) reciprocal-rank contributions. */
export function reciprocalRankFusion(
  rankings: readonly (readonly RankedDocument[])[],
  k = 60,
): RankedDocument[] {
  const rankConstant = Number.isFinite(k) && k > 0 ? k : 60;
  const combined = new Map<string, { result: RankedDocument; fusionScore: number; firstSeen: number }>();
  let encounter = 0;

  for (const ranking of rankings) {
    const seenInThisRanking = new Set<string>();
    for (let index = 0; index < ranking.length; index += 1) {
      const result = ranking[index];
      if (!result) continue;
      const key = result.document.id || result.document.url;
      if (seenInThisRanking.has(key)) continue;
      seenInThisRanking.add(key);

      const existing = combined.get(key);
      if (existing) {
        existing.fusionScore += 1 / (rankConstant + index + 1);
      } else {
        combined.set(key, {
          result,
          fusionScore: 1 / (rankConstant + index + 1),
          firstSeen: encounter,
        });
        encounter += 1;
      }
    }
  }

  return [...combined.values()]
    .sort((left, right) => right.fusionScore - left.fusionScore || left.firstSeen - right.firstSeen)
    .map(({ result, fusionScore }) => ({ ...result, score: fusionScore }));
}

interface LocatedToken {
  token: string;
  start: number;
  end: number;
}

interface SentenceCandidate {
  span: HighlightSpan;
  sourceStart: number;
}

function sentenceCandidates(source: string, queryTokens: readonly string[]): SentenceCandidate[] {
  const candidates: SentenceCandidate[] = [];
  const sentencePattern = /[^.!?\n]+(?:[.!?]+|(?=\n)|$)/gu;
  let sentenceMatch: RegExpExecArray | null;

  while ((sentenceMatch = sentencePattern.exec(source)) !== null) {
    const rawSentence = sentenceMatch[0];
    const leadingWhitespace = rawSentence.length - rawSentence.trimStart().length;
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    const absoluteSentenceStart = (sentenceMatch.index ?? 0) + leadingWhitespace;
    const locatedTokens: LocatedToken[] = [];
    const tokenPattern = /[\p{L}\p{N}]+/gu;
    let tokenMatch: RegExpExecArray | null;
    while ((tokenMatch = tokenPattern.exec(sentence)) !== null) {
      locatedTokens.push({
        token: tokenMatch[0].normalize("NFKC").toLowerCase(),
        start: tokenMatch.index ?? 0,
        end: (tokenMatch.index ?? 0) + tokenMatch[0].length,
      });
    }

    const querySet = new Set(queryTokens);
    const matchedTokens = locatedTokens.filter((item) => querySet.has(item.token));
    const matchedQueryTerms = new Set(matchedTokens.map((item) => item.token));
    if (matchedTokens.length === 0) continue;

    let highlightStart = matchedTokens[0]?.start ?? 0;
    let highlightEnd = matchedTokens[0]?.end ?? highlightStart;
    // Prefer an exact normalized phrase match, preserving offsets in the original sentence.
    for (let startIndex = 0; startIndex <= locatedTokens.length - queryTokens.length; startIndex += 1) {
      let isPhrase = true;
      for (let queryIndex = 0; queryIndex < queryTokens.length; queryIndex += 1) {
        if (locatedTokens[startIndex + queryIndex]?.token !== queryTokens[queryIndex]) {
          isPhrase = false;
          break;
        }
      }
      if (isPhrase) {
        highlightStart = locatedTokens[startIndex]?.start ?? highlightStart;
        highlightEnd = locatedTokens[startIndex + queryTokens.length - 1]?.end ?? highlightEnd;
        break;
      }
    }

    const matchedRange = matchedTokens[matchedTokens.length - 1];
    if (highlightEnd === highlightStart && matchedRange) highlightEnd = matchedRange.end;
    const confidence = Math.min(1, matchedQueryTerms.size / querySet.size);
    const maximumExcerptLength = 240;
    let excerptStart = 0;
    let excerptEnd = sentence.length;
    if (excerptEnd - excerptStart > maximumExcerptLength) {
      const center = (highlightStart + highlightEnd) / 2;
      excerptStart = Math.max(0, Math.floor(center - maximumExcerptLength / 2));
      excerptEnd = Math.min(sentence.length, excerptStart + maximumExcerptLength);
      excerptStart = Math.max(0, excerptEnd - maximumExcerptLength);
    }

    const excerpt = sentence.slice(excerptStart, excerptEnd);
    candidates.push({
      span: {
        text: excerpt,
        spanStart: absoluteSentenceStart + highlightStart,
        spanEnd: absoluteSentenceStart + highlightEnd,
        confidence,
      },
      sourceStart: absoluteSentenceStart + excerptStart,
    });
  }

  return candidates;
}

/** Extract relevant excerpts; span offsets are JS UTF-16 indices in the full source text. */
export function extractHighlights(
  text: string,
  query: string,
  maxHighlights = 3,
): HighlightSpan[] {
  const queryTokens = [...new Set(tokenize(query))];
  const limit = Number.isFinite(maxHighlights) ? Math.max(0, Math.floor(maxHighlights)) : 0;
  if (!text || queryTokens.length === 0 || limit === 0) return [];

  const candidates = sentenceCandidates(text, queryTokens);
  const unique = new Map<string, SentenceCandidate>();
  for (const candidate of candidates) {
    const key = `${candidate.span.text}\u0000${candidate.span.spanStart}\u0000${candidate.span.spanEnd}`;
    const previous = unique.get(key);
    if (!previous || candidate.span.confidence > previous.span.confidence) unique.set(key, candidate);
  }

  return [...unique.values()]
    .sort((left, right) =>
      right.span.confidence - left.span.confidence || left.sourceStart - right.sourceStart,
    )
    .slice(0, limit)
    .map(({ span }) => span);
}
