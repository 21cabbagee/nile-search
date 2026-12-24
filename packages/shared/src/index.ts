import { z } from 'zod';

export const SearchModeSchema = z.enum(['lite', 'auto', 'deep', 'reasoning']);
export type SearchMode = z.infer<typeof SearchModeSchema>;

export const CategorySchema = z.enum([
  'general', 'company', 'people', 'research_paper', 'github', 'news', 'financial_report', 'legal',
]);
export const SearchCategorySchema = CategorySchema;
export type SearchCategory = z.infer<typeof CategorySchema>;

const domainSchema = z.string().trim().min(1).max(253);
const ContentsSchema = z.object({
  highlights: z.boolean().default(true),
  text: z.boolean().default(false),
  maxTokens: z.number().int().min(100).max(16000).default(1200),
});

export const SearchRequestSchema = z.object({
  query: z.string().trim().min(1).max(2000),
  mode: SearchModeSchema.default('auto'),
  budgetMs: z.number().int().min(100).max(60000).default(800),
  numResults: z.number().int().min(1).max(50).default(10),
  category: CategorySchema.default('general'),
  maxAgeHours: z.number().int().min(1).max(8760).optional(),
  includeDomains: z.array(domainSchema).default([]),
  excludeDomains: z.array(domainSchema).default([]),
  contents: ContentsSchema.default({}),
  decisions: z.array(z.string().trim().min(1).max(300)).max(100).default([]),
  zdr: z.boolean().default(false),
});
export type SearchRequest = z.infer<typeof SearchRequestSchema>;
export type SearchRequestInput = z.input<typeof SearchRequestSchema>;

export interface HighlightSpan {
  text: string;
  spanStart: number;
  spanEnd: number;
  confidence: number;
}
export interface DecisionResult {
  question: string;
  probability: number;
  verdict: boolean;
  evidenceSpan?: { start: number; end: number };
}
export interface SearchDocument {
  id: string;
  url: string;
  title: string;
  category: SearchCategory;
  text: string;
  fetchedAt: string;
  publishedAt: string | null;
}
export interface SearchResultItem {
  id: string;
  url: string;
  title: string;
  category: SearchCategory;
  publishedAt: string | null;
  fetchedAt: string;
  score: number;
  source: 'index' | 'live' | 'hybrid';
  highlights: HighlightSpan[];
  text?: string;
  decisions?: DecisionResult[];
}
export interface SearchResponse {
  requestId: string;
  modeUsed: SearchMode;
  latencyMs: number;
  costUsd: number;
  tokensSaved: number;
  freshnessHit: 'index' | 'live' | 'hybrid';
  zdr: boolean;
  results: SearchResultItem[];
}
