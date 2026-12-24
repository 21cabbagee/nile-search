import { z } from 'zod';
import { apiError, apiJson, gateRequest, parseJson, requestId } from '../../../../lib/http';
import { createApiKey, listApiKeys, revokeApiKey } from '../../../../lib/storage';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:Request){const gate=await gateRequest(request);if(gate)return gate;return apiJson({requestId:requestId(),keys:await listApiKeys()},{costUsd:0});}
export async function POST(request:Request){const gate=await gateRequest(request);if(gate)return gate;const body=z.object({label:z.string().min(1).max(60).default('Development key')}).safeParse(await parseJson(request));if(!body.success)return apiError('INVALID_REQUEST','Key label must be 1–60 characters.',400);return apiJson({requestId:requestId(),key:await createApiKey(body.data.label)},{costUsd:0});}
export async function DELETE(request:Request){const gate=await gateRequest(request);if(gate)return gate;const body=z.object({id:z.string().uuid()}).safeParse(await parseJson(request));if(!body.success)return apiError('INVALID_REQUEST','A valid key id is required.',400);await revokeApiKey(body.data.id);return apiJson({requestId:requestId(),revoked:true},{costUsd:0});}
