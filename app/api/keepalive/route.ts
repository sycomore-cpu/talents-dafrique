import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

// Appelée chaque jour par Vercel (vercel.json) pour que la base gratuite
// Supabase ne se mette pas en pause faute d'activité.
export const dynamic = 'force-dynamic'

export async function GET() {
  const { error } = await supabaseAdmin.from('profiles').select('id').limit(1)
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 })
}
