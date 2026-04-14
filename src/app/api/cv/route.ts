import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: cv } = await supabase
    .from('cvs')
    .select('id, file_name, file_type, is_active, uploaded_at')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('uploaded_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return NextResponse.json({ cv: cv ?? null })
}
