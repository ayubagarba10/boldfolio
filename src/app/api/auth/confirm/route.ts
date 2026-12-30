import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// The links in our auth emails point here with a one-time token hash. Unlike the
// ?code= callback, this works even when the link is opened in a different browser
// from the one that asked for it.
// Destinations are fixed per type, so a link cannot send anyone to another site.
const FLOWS = {
  recovery: { success: '/reset-password', failure: '/forgot-password?error=link_invalid' },
  email: { success: '/onboarding', failure: '/login?error=auth_callback_failed' },
} as const

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')

  if (type !== 'recovery' && type !== 'email') {
    return NextResponse.redirect(`${origin}${FLOWS.email.failure}`)
  }

  const flow = FLOWS[type]
  if (tokenHash) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    if (!error) {
      return NextResponse.redirect(`${origin}${flow.success}`)
    }
  }

  return NextResponse.redirect(`${origin}${flow.failure}`)
}
