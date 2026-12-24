import { NextResponse } from 'next/server';
export const runtime='nodejs';
export async function GET(){return NextResponse.json({status:'ok',service:'nile',demoMode:process.env.NILE_DEMO_MODE!=='false',paidProvidersEnabled:false,storage:'sqlite',supabaseAdapter:false});}
