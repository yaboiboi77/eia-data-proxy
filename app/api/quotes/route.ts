// /api/quotes - Batch quote fetcher, returns multiple symbols in one call
import { NextRequest, NextResponse } from 'next/server'

interface Bar {
  t: string
  c: number
  o: number
  h: number
  l: number
  v: number
}

interface HistoryPoint {
  t: number
  c: number
  o?: number
  h?: number
  l?: number
  v?: number
}

async function fetchYahoo(symbol: string, days: number): Promise<HistoryPoint[] | null> {
  const range = days <= 30 ? '1mo' : days <= 90 ? '3mo' :
                days <= 180 ? '6mo' : days <= 365 ? '1y' :
                days <= 1825 ? '5y' : 'max'

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}` +
              `?interval=1d&range=${range}`

  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })
    if (!r.ok) return null
    const j = await r.json()
    const result = j?.chart?.result?.[0]
    if (!result) return null

    const ts = result.timestamp || []
    const q = result.indicators?.quote?.[0] || {}

    const history: HistoryPoint[] = []
    for (let i = 0; i < ts.length; i++) {
      if (q.close?.[i] != null && q.close[i] > 0) {
        history.push({ t: ts[i], c: q.close[i], o: q.open?.[i], h: q.high?.[i], l: q.low?.[i] })
      }
    }
    return history
  } catch {
    return null
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const symbols = searchParams.get('symbols')
  const days = parseInt(searchParams.get('days') || '365', 10)

  if (!symbols) {
    return NextResponse.json({ error: 'symbols parameter required (comma-separated)' }, { status: 400 })
  }

  const symbolList = symbols.split(',').map(s => s.trim().toUpperCase()).filter(Boolean)

  if (symbolList.length === 0) {
    return NextResponse.json({ error: 'no valid symbols' }, { status: 400 })
  }

  if (symbolList.length > 50) {
    return NextResponse.json({ error: 'max 50 symbols per request' }, { status: 400 })
  }

  const ALPACA_KEY = process.env.ALPACA_API_KEY
  const ALPACA_SECRET = process.env.ALPACA_API_SECRET

  // Try Alpaca bulk endpoint first
  if (ALPACA_KEY && ALPACA_SECRET) {
    try {
      const end = new Date()
      end.setMinutes(end.getMinutes() - 16)
      const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000)

      const url = `https://data.alpaca.markets/v2/stocks/bars` +
                  `?symbols=${symbolList.join(',')}` +
                  `&timeframe=1Day` +
                  `&start=${start.toISOString()}` +
                  `&end=${end.toISOString()}` +
                  `&limit=10000` +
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
        const result: Record<string, { source: string; history: HistoryPoint[] }> = {}

        if (data.bars && typeof data.bars === 'object') {
          for (const symbol of symbolList) {
            const bars: Bar[] = data.bars[symbol] || []
            result[symbol] = {
              source: 'alpaca',
              history: bars.map(b => ({
                t: new Date(b.t).getTime() / 1000,
                c: b.c, o: b.o, h: b.h, l: b.l, v: b.v
              }))
            }
          }
        }

        if (Object.keys(result).some(k => result[k].history.length > 0)) {
          return NextResponse.json({ symbols: symbolList, data: result }, {
            headers: { 'Cache-Control': 's-maxage=120, stale-while-revalidate=60' }
          })
        }
      }
    } catch (e) {
      console.error('Alpaca bulk error:', e instanceof Error ? e.message : e)
    }
  }

  // Fallback: parallel Yahoo Finance calls
  const yahooFetches = symbolList.map(symbol => fetchYahoo(symbol, days))
  const results = await Promise.allSettled(yahooFetches)

  const data: Record<string, { source: string; history: HistoryPoint[] }> = {}
  results.forEach((r, i) => {
    const sym = symbolList[i]
    if (r.status === 'fulfilled' && r.value) {
      data[sym] = { source: 'yahoo', history: r.value }
    } else {
      data[sym] = { source: 'failed', history: [] }
    }
  })

  return NextResponse.json({ symbols: symbolList, data }, {
    headers: { 'Cache-Control': 's-maxage=120, stale-while-revalidate=60' }
  })
}
