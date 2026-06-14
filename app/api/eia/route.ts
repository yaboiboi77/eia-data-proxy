// /api/eia - US Energy Information Administration data proxy
import { NextRequest, NextResponse } from 'next/server'

const DATASETS: Record<string, { path: string; params: string; label: string; units: string }> = {
  'crude-inventories': {
    path: 'petroleum/stoc/wstk/data',
    params: 'frequency=weekly&data[0]=value&facets[product][]=EPC0&facets[duoarea][]=NUS&sort[0][column]=period&sort[0][direction]=desc&length=52',
    label: 'US Commercial Crude Stocks',
    units: 'thousand barrels'
  },
  'gasoline-stocks': {
    path: 'petroleum/stoc/wstk/data',
    params: 'frequency=weekly&data[0]=value&facets[product][]=EPM0&facets[duoarea][]=NUS&sort[0][column]=period&sort[0][direction]=desc&length=52',
    label: 'US Motor Gasoline Stocks',
    units: 'thousand barrels'
  },
  'distillate-stocks': {
    path: 'petroleum/stoc/wstk/data',
    params: 'frequency=weekly&data[0]=value&facets[product][]=EPD0&facets[duoarea][]=NUS&sort[0][column]=period&sort[0][direction]=desc&length=52',
    label: 'US Distillate Fuel Oil Stocks',
    units: 'thousand barrels'
  },
  'wti-spot': {
    path: 'petroleum/pri/spt/data',
    params: 'frequency=daily&data[0]=value&facets[series][]=RWTC&sort[0][column]=period&sort[0][direction]=desc&length=90',
    label: 'WTI Cushing Spot Price',
    units: 'dollars per barrel'
  },
  'brent-spot': {
    path: 'petroleum/pri/spt/data',
    params: 'frequency=daily&data[0]=value&facets[series][]=RBRTE&sort[0][column]=period&sort[0][direction]=desc&length=90',
    label: 'Brent Crude Spot Price',
    units: 'dollars per barrel'
  },
  'gasoline-prices': {
    path: 'petroleum/pri/gnd/data',
    params: 'frequency=weekly&data[0]=value&facets[product][]=EPMR&facets[duoarea][]=NUS&sort[0][column]=period&sort[0][direction]=desc&length=52',
    label: 'US Retail Gasoline Prices',
    units: 'dollars per gallon'
  },
  'spr': {
    path: 'petroleum/stoc/typ/data',
    params: 'frequency=weekly&data[0]=value&facets[product][]=EPC0&facets[duoarea][]=NUS&facets[process][]=SAX&sort[0][column]=period&sort[0][direction]=desc&length=52',
    label: 'Strategic Petroleum Reserve',
    units: 'thousand barrels'
  },
  'nat-gas-spot': {
    path: 'natural-gas/pri/fut/data',
    params: 'frequency=daily&data[0]=value&facets[series][]=RNGWHHD&sort[0][column]=period&sort[0][direction]=desc&length=90',
    label: 'Henry Hub Natural Gas Spot',
    units: 'dollars per million BTU'
  },
  'us-production': {
    path: 'petroleum/sum/sndw/data',
    params: 'frequency=weekly&data[0]=value&facets[series][]=WCRFPUS2&sort[0][column]=period&sort[0][direction]=desc&length=52',
    label: 'US Crude Oil Production',
    units: 'thousand barrels per day'
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const dataset = searchParams.get('dataset') || 'crude-inventories'
  const EIA_KEY = process.env.EIA_API_KEY

  if (!EIA_KEY) {
    return NextResponse.json({
      error: 'EIA_API_KEY environment variable not set',
      help: 'Get a free key at https://www.eia.gov/opendata/register.php'
    }, { status: 500 })
  }

  const config = DATASETS[dataset]

  if (!config) {
    return NextResponse.json({
      error: 'Unknown dataset',
      available: Object.keys(DATASETS)
    }, { status: 400 })
  }

  try {
    const url = `https://api.eia.gov/v2/${config.path}/?api_key=${EIA_KEY}&${config.params}`
    const r = await fetch(url)

    if (!r.ok) {
      return NextResponse.json({ error: 'EIA API failed', status: r.status }, { status: 502 })
    }

    const data = await r.json()

    const series = (data.response?.data || [])
      .filter((d: { value: number | null }) => d.value != null)
      .map((d: { period: string; value: number }) => ({
        date: d.period,
        value: parseFloat(String(d.value)),
        t: new Date(d.period).getTime() / 1000
      }))
      .sort((a: { t: number }, b: { t: number }) => a.t - b.t) // oldest first

    const latest = series[series.length - 1]
    const previous = series[series.length - 2]
    const change = latest && previous ? latest.value - previous.value : null

    return NextResponse.json({
      dataset,
      label: config.label,
      units: config.units,
      series,
      latest,
      previous,
      change
    }, {
      headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=1800' }
    })

  } catch (e) {
    return NextResponse.json({ error: 'EIA unavailable', detail: e instanceof Error ? e.message : String(e) }, { status: 502 })
  }
}
