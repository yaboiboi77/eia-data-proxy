// /api/news - News aggregator using Google News RSS + Benzinga fallback
import { NextRequest, NextResponse } from 'next/server'

const TOPICS: Record<string, string> = {
  'markets':  'stock market today',
  'oil':      'oil crude Hormuz Iran',
  'fed':      'Federal Reserve rate inflation',
  'ai':       'AI semiconductor NVIDIA',
  'em':       'emerging markets China India',
  'crypto':   'bitcoin crypto',
  'tech':     'technology stocks earnings',
  'macro':    'GDP inflation jobs report',
  'energy':   'energy oil gas prices'
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const topic = searchParams.get('topic') || 'markets'
  const q = searchParams.get('q')
  const limit = parseInt(searchParams.get('limit') || '10', 10)
  const query = q || TOPICS[topic] || 'stock market'

  const BENZINGA_KEY = process.env.BENZINGA_API_KEY

  // Try Benzinga first if configured (premium news)
  if (BENZINGA_KEY) {
    try {
      const bzUrl = `https://api.benzinga.com/api/v2/news?token=${BENZINGA_KEY}&pageSize=${limit}&displayOutput=full&fields=id,title,url,publisher,created`
      const bz = await fetch(bzUrl, { headers: { 'Accept': 'application/json' }})

      if (bz.ok) {
        const data = await bz.json()
        if (Array.isArray(data) && data.length > 0) {
          return NextResponse.json({
            source: 'benzinga',
            topic,
            items: data.map((item: { title: string; url: string; created: string; publisher?: string }) => ({
              title: item.title,
              link: item.url,
              pubDate: item.created,
              source: item.publisher || 'Benzinga',
              published: new Date(item.created).getTime()
            }))
          }, {
            headers: { 'Cache-Control': 's-maxage=300, stale-while-revalidate=600' }
          })
        }
      }
    } catch (e) {
      console.error('Benzinga error:', e instanceof Error ? e.message : e)
    }
  }

  // Fallback: Google News RSS (free, no key needed)
  try {
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en&gl=US&ceid=US:en`
    const r = await fetch(rssUrl)
    const text = await r.text()

    const items: Array<{ title: string; link: string; pubDate: string; source: string; published: number }> = []
    const itemRegex = /<item>([\s\S]*?)<\/item>/g
    let match

    while ((match = itemRegex.exec(text)) !== null && items.length < limit) {
      const itemXml = match[1]

      const cleanText = (s: string | undefined) => s ? s
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim() : ''

      const title = cleanText((itemXml.match(/<title>([\s\S]*?)<\/title>/) || [])[1])
      const link = cleanText((itemXml.match(/<link>([\s\S]*?)<\/link>/) || [])[1])
      const pubDate = (itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || ''
      const source = cleanText((itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1])

      // Title often includes " - Source" suffix - extract it
      const sourceFromTitle = title.match(/ - ([^-]+)$/)?.[1]
      const cleanTitle = title.replace(/ - [^-]+$/, '')

      items.push({
        title: cleanTitle || title,
        link,
        pubDate,
        source: source || sourceFromTitle || 'Source',
        published: new Date(pubDate).getTime() || Date.now()
      })
    }

    return NextResponse.json({
      source: 'google-news',
      topic: q ? 'custom' : topic,
      items: items.sort((a, b) => b.published - a.published)
    }, {
      headers: { 'Cache-Control': 's-maxage=300, stale-while-revalidate=600' }
    })

  } catch (e) {
    return NextResponse.json({ error: 'News unavailable', detail: e instanceof Error ? e.message : String(e) }, { status: 502 })
  }
}
