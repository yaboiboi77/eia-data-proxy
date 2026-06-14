"use client"

import useSWR from "swr"
import Link from "next/link"
import { cn } from "@/lib/utils"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

const WATCHLIST = ["SPY", "QQQ", "DIA", "IWM", "GLD", "TLT", "USO", "BTC-USD"]

interface Quote {
  symbol: string
  price: number
  change: number
  changePercent: number
  name?: string
}

export function MarketTicker() {
  const { data, error, isLoading } = useSWR<{ quotes: Quote[] }>(
    `/api/quotes?symbols=${WATCHLIST.join(",")}`,
    fetcher,
    { refreshInterval: 60000 }
  )

  if (isLoading) {
    return (
      <div className="flex gap-6 overflow-x-auto py-3 px-4 border-b border-border/50 bg-card/30">
        {WATCHLIST.slice(0, 6).map((symbol) => (
          <div key={symbol} className="flex items-center gap-3 animate-pulse">
            <div className="h-4 w-12 bg-muted rounded" />
            <div className="h-4 w-16 bg-muted rounded" />
          </div>
        ))}
      </div>
    )
  }

  if (error || !data?.quotes) {
    return null
  }

  return (
    <div className="overflow-hidden border-b border-border/50 bg-card/30">
      <div className="flex gap-8 py-3 px-4 overflow-x-auto scrollbar-hide">
        {data.quotes.map((quote) => (
          <Link
            key={quote.symbol}
            href={`/markets?symbol=${quote.symbol}`}
            className="flex items-center gap-3 shrink-0 hover:opacity-80 transition-opacity"
          >
            <span className="font-medium text-sm">{quote.symbol}</span>
            <span className="text-sm font-mono">${quote.price?.toFixed(2)}</span>
            <span
              className={cn(
                "text-xs font-medium",
                quote.changePercent >= 0 ? "text-positive" : "text-destructive"
              )}
            >
              {quote.changePercent >= 0 ? "+" : ""}
              {quote.changePercent?.toFixed(2)}%
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
