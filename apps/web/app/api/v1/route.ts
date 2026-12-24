import { apiJson, gateRequest, requestId } from '../../../lib/http';
export const runtime='nodejs';
export async function GET(request:Request){const gate=await gateRequest(request);if(gate)return gate;return apiJson({requestId:requestId(),service:'NILE API',version:'1.0.0',mode:'zero-cost demo',endpoints:['/api/v1/search','/api/v1/contents','/api/v1/answer','/api/v1/decisions','/api/v1/usage','/api/v1/websets','/api/v1/monitors','/api/v1/keys']},{costUsd:0});}
