import { apiError, apiJson, gateRequest, requestId } from '../../../../lib/http';
import { listUsage, usageSummary } from '../../../../lib/storage';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:Request){const gate=await gateRequest(request);if(gate)return gate;try{const [summary,ledger]=await Promise.all([usageSummary(),listUsage(100)]);return apiJson({requestId:requestId(),summary,ledger,retention:'metadata-only; ZDR requests excluded',costUsd:0},{costUsd:0});}catch{return apiError('UPSTREAM_TIMEOUT','Usage ledger is temporarily unavailable.',503);}}
