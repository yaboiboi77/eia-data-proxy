// /api/fred - Federal Reserve Economic Data (FRED) proxy
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const series = searchParams.get('series')
  const limit = searchParams.get('limit') || '120'

  if (!series) {
    return NextResponse.json({
      error: 'series parameter required',
      examples: ['DGS10', 'CPIAUCSL', 'DFF', 'UNRATE', 'ICSA', 'T5YIE']
    }, { status: 400 })
  }

  const FRED_KEY = process.env.FRED_API_KEY

  if (!FRED_KEY) {
    return NextResponse.json({
      error: 'FRED_API_KEY environment variable not set',
      help: 'Get a free key at https://fred.stlouisfed.org/docs/api/api_key.html'
    }, { status: 500 })
  }

  try {
    const url = `https://api.stlouisfed.org/fred/series/observations` +
                `?series_id=${encodeURIComponent(series)}` +
                `&api_key=${FRED_KEY}` +
                `&file_type=json` +
                `&limit=${limit}` +
                `&sort_order=desc`

    const r = await fetch(url)

    if (!r.ok) {
      return NextResponse.json({ error: 'FRED API failed', status: r.status }, { status: 502 })
    }

    const data = await r.json()

    const observations = (data.observations || [])
      .filter((o: { value: string }) => o.value !== '.' && o.value != null)
      .map((o: { date: string; value: string }) => ({
        date: o.date,
        value: parseFloat(o.value),
        t: new Date(o.date).getTime() / 1000
      }))
      .reverse() // oldest first for charting

    return NextResponse.json({
      series,
      title: data.title,
      observations,
      latest: observations[observations.length - 1],
      previous: observations[observations.length - 2]
    }, {
      headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=1800' }
    })

  } catch (e) {
    return NextResponse.json({ error: 'FRED unavailable', detail: e instanceof Error ? e.message : String(e) }, { status: 502 })
  }
}
