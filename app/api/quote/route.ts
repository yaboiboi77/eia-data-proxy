// /api/quote - Proxies Alpaca Market Data API, falls back to Yahoo Finance
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const symbol = searchParams.get('symbol')
  const timeframe = searchParams.get('timeframe') || '1Day'
  const days = parseInt(searchParams.get('days') || '365', 10)

  if (!symbol) {
    return NextResponse.json({ error: 'symbol parameter required' }, { status: 400 })
  }

  const ALPACA_KEY = process.env.ALPACA_API_KEY
  const ALPACA_SECRET = process.env.ALPACA_API_SECRET

  // Try Alpaca first if credentials are configured
  if (ALPACA_KEY && ALPACA_SECRET) {
    try {
      const end = new Date()
      end.setMinutes(end.getMinutes() - 16) // Alpaca free tier: 15-min delayed
      const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000)

      const url = `https://data.alpaca.markets/v2/stocks/${encodeURIComponent(symbol)}/bars` +
                  `?timeframe=${timeframe}` +
                  `&start=${start.toISOString()}` +
                  `&end=${end.toISOString()}` +
                  `&limit=1000` +
                  `&adjustment=split` +
                  `&feed=iex`

      const r = await fetch(url, {
        headers: {
          'APCA-API-KEY-ID': ALPACA_KEY,
          'APCA-API-SECRET-KEY': ALPACA_SECRET,
          'Accept': 'application/json'
        }
      })

      if (r.ok) {
        const data = await r.json()
        const bars = (data.bars || []).map((b: { t: string; c: number; o: number; h: number; l: number; v: number }) => ({
          t: new Date(b.t).getTime() / 1000,
          c: b.c,
          o: b.o,
          h: b.h,
          l: b.l,
          v: b.v
        }))

        if (bars.length > 0) {
          return NextResponse.json({
            symbol,
            source: 'alpaca',
            history: bars
          }, {
            headers: {
              'Cache-Control': 's-maxage=120, stale-while-revalidate=60'
            }
          })
        }
      }
    } catch (e) {
      console.error('Alpaca error:', e instanceof Error ? e.message : e)
    }
  }

  // Fallback to Yahoo Finance (no auth required)
  try {
    const range = days <= 7 ? '5d' : days <= 30 ? '1mo' : days <= 90 ? '3mo' :
                  days <= 180 ? '6mo' : days <= 365 ? '1y' : days <= 1825 ? '5y' : 'max'

    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}` +
                `?interval=1d&range=${range}`

    const r = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'application/json'
      }
    })

    if (!r.ok) {
      return NextResponse.json({ error: 'All data sources failed', symbol }, { status: 502 })
    }

    const j = await r.json()
    const result = j?.chart?.result?.[0]

    if (!result) {
      return NextResponse.json({ error: 'No data for symbol', symbol }, { status: 404 })
    }

    const ts = result.timestamp || []
    const q = result.indicators?.quote?.[0] || {}

    const history = []
    for (let i = 0; i < ts.length; i++) {
      if (q.close?.[i] != null && q.close[i] > 0) {
        history.push({
          t: ts[i],
          c: q.close[i],
          o: q.open?.[i],
          h: q.high?.[i],
          l: q.low?.[i],
          v: q.volume?.[i]
        })
      }
    }

    return NextResponse.json({
      symbol,
      source: 'yahoo',
      history
    }, {
      headers: {
        'Cache-Control': 's-maxage=120, stale-while-revalidate=60'
      }
    })

  } catch (e) {
    return NextResponse.json({ error: 'Data unavailable', detail: e instanceof Error ? e.message : String(e), symbol }, { status: 502 })
  }
}
