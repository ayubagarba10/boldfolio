import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { url } = await request.json()
  if (!url) return NextResponse.json({ error: 'URL is required' }, { status: 400 })

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; BoldFolio/1.0)',
        'Accept': 'text/html',
      },
      signal: AbortSignal.timeout(10000),
    })

    if (!response.ok) {
      return NextResponse.json({ error: `Failed to fetch URL: ${response.statusText}` }, { status: 422 })
    }

    const html = await response.text()

    // Use cheerio to extract main content
    const { load } = await import('cheerio')
    const $ = load(html)

    // Remove noise elements
    $('script, style, nav, header, footer, [class*="cookie"], [class*="banner"], [id*="cookie"]').remove()

    // Try to find job description content
    const selectors = [
      '[class*="job-description"]',
      '[class*="jobDescription"]',
      '[class*="description"]',
      '[class*="posting"]',
      'main',
      'article',
      '#main-content',
    ]

    let text = ''
    for (const sel of selectors) {
      const el = $(sel).first()
      if (el.length && el.text().trim().length > 200) {
        text = el.text().trim()
        break
      }
    }

    if (!text) {
      text = $('body').text().trim()
    }

    // Clean up whitespace
    text = text.replace(/\s+/g, ' ').slice(0, 8000)

    return NextResponse.json({ text })
  } catch (e) {
    return NextResponse.json({ error: `Could not fetch URL: ${(e as Error).message}` }, { status: 422 })
  }
}
