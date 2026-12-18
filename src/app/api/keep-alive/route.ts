import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Called once a day by Vercel Cron (see vercel.json). Supabase's free plan pauses
// projects after about a week without activity, so this runs one cheap query to
// keep the database awake. It returns no user data.
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  // If CRON_SECRET is set in the Vercel project, Vercel Cron sends it as a bearer
  // token and anything else is rejected. If it is not set, the route stays open,
  // which is safe because the response contains nothing but a status.
  const secret = process.env.CRON_SECRET
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = await createClient()
    // Row Level Security hides every row from an anonymous caller, so this reads
    // nothing. It is still a real round trip to the database.
    const { error } = await supabase
      .from('user_profiles')
      .select('id', { count: 'exact', head: true })

    if (error && !error.code) {
      return NextResponse.json({ ok: false, error: 'Database unreachable' }, { status: 503 })
    }
    return NextResponse.json({ ok: true, checkedAt: new Date().toISOString() })
  } catch {
    return NextResponse.json({ ok: false, error: 'Database unreachable' }, { status: 503 })
  }
}
