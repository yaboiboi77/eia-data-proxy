"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import useSWR from "swr"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { SiteHeader } from "@/components/site-header"
import { MarketTicker } from "@/components/market-ticker"
import { cn } from "@/lib/utils"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

const POPULAR_SYMBOLS = [
  { symbol: "SPY", name: "S&P 500 ETF" },
  { symbol: "QQQ", name: "Nasdaq 100 ETF" },
  { symbol: "DIA", name: "Dow Jones ETF" },
  { symbol: "IWM", name: "Russell 2000 ETF" },
  { symbol: "GLD", name: "Gold Trust" },
  { symbol: "TLT", name: "20+ Year Treasury" },
  { symbol: "USO", name: "US Oil Fund" },
  { symbol: "UUP", name: "US Dollar Index" },
  { symbol: "VXX", name: "VIX Short-Term" },
  { symbol: "AAPL", name: "Apple Inc." },
  { symbol: "MSFT", name: "Microsoft Corp." },
  { symbol: "GOOGL", name: "Alphabet Inc." },
  { symbol: "AMZN", name: "Amazon.com Inc." },
  { symbol: "NVDA", name: "NVIDIA Corp." },
  { symbol: "META", name: "Meta Platforms" },
  { symbol: "TSLA", name: "Tesla Inc." },
]

const TIME_RANGES = [
  { label: "1W", days: 7 },
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "6M", days: 180 },
  { label: "1Y", days: 365 },
]

interface Quote {
  symbol: string
  price: number
  change: number
  changePercent: number
  name?: string
  open?: number
  high?: number
  low?: number
  volume?: number
  history?: { date: string; close: number }[]
}

export default function MarketsPage() {
  return (
    <Suspense fallback={<MarketsPageSkeleton />}>
      <MarketsPageContent />
    </Suspense>
  )
}

function MarketsPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <MarketTicker />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <div className="h-9 w-32 bg-muted rounded animate-pulse" />
            <div className="h-5 w-64 bg-muted rounded mt-2 animate-pulse" />
          </div>
        </div>
      </main>
    </div>
  )
}

function MarketsPageContent() {
  const searchParams = useSearchParams()
  const initialSymbol = searchParams.get("symbol") || "SPY"
  
  const [selectedSymbol, setSelectedSymbol] = useState(initialSymbol)
  const [searchQuery, setSearchQuery] = useState("")
  const [timeRange, setTimeRange] = useState(90)

  useEffect(() => {
    const symbol = searchParams.get("symbol")
    if (symbol) setSelectedSymbol(symbol)
  }, [searchParams])

  const { data: quoteData, isLoading: quoteLoading } = useSWR<Quote>(
    `/api/quote?symbol=${selectedSymbol}&history=${timeRange}`,
    fetcher,
    { refreshInterval: 60000 }
  )

  const { data: quotesData } = useSWR<{ quotes: Quote[] }>(
    `/api/quotes?symbols=${POPULAR_SYMBOLS.map((s) => s.symbol).join(",")}`,
    fetcher,
    { refreshInterval: 60000 }
  )

  const quotes = quotesData?.quotes || []
  const history = quoteData?.history || []

  const filteredSymbols = POPULAR_SYMBOLS.filter(
    (s) =>
      s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <MarketTicker />

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Markets</h1>
            <p className="text-muted-foreground mt-1">
              Explore stocks, ETFs, and market indices
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Symbol List */}
            <div className="lg:col-span-1 space-y-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search symbols..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <svg
                  className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>

              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
                {filteredSymbols.map((item) => {
                  const quote = quotes.find((q) => q.symbol === item.symbol)
                  const isSelected = selectedSymbol === item.symbol
                  return (
                    <button
                      key={item.symbol}
                      onClick={() => setSelectedSymbol(item.symbol)}
                      className={cn(
                        "w-full p-4 rounded-xl border text-left transition-all",
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-border bg-card hover:border-primary/50"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{item.symbol}</p>
                          <p className="text-sm text-muted-foreground truncate max-w-[140px]">
                            {item.name}
                          </p>
                        </div>
                        {quote && (
                          <div className="text-right">
                            <p className="font-mono font-medium">
                              ${quote.price?.toFixed(2)}
                            </p>
                            <p
                              className={cn(
                                "text-sm",
                                quote.changePercent >= 0
                                  ? "text-positive"
                                  : "text-destructive"
                              )}
                            >
                              {quote.changePercent >= 0 ? "+" : ""}
                              {quote.changePercent?.toFixed(2)}%
                            </p>
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Chart & Details */}
            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-xl border border-border bg-card p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-2xl font-bold">{selectedSymbol}</h2>
                    <p className="text-muted-foreground">
                      {POPULAR_SYMBOLS.find((s) => s.symbol === selectedSymbol)?.name ||
                        quoteData?.name ||
                        "Loading..."}
                    </p>
                  </div>
                  {quoteData && (
                    <div className="text-left sm:text-right">
                      <p className="text-3xl font-bold font-mono">
                        ${quoteData.price?.toFixed(2)}
                      </p>
                      <p
                        className={cn(
                          "text-lg font-medium",
                          quoteData.changePercent >= 0
                            ? "text-positive"
                            : "text-destructive"
                        )}
                      >
                        {quoteData.changePercent >= 0 ? "+" : ""}
                        {quoteData.change?.toFixed(2)} (
                        {quoteData.changePercent?.toFixed(2)}%)
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mb-4">
                  {TIME_RANGES.map((range) => (
                    <button
                      key={range.label}
                      onClick={() => setTimeRange(range.days)}
                      className={cn(
                        "px-3 py-1.5 text-sm font-medium rounded-lg transition-colors",
                        timeRange === range.days
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                      )}
                    >
                      {range.label}
                    </button>
                  ))}
                </div>

                <div className="h-[350px]">
                  {quoteLoading ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Loading chart...
                    </div>
                  ) : history.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={history}>
                        <XAxis
                          dataKey="date"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#94a3b8", fontSize: 11 }}
                          tickFormatter={(value) => {
                            const date = new Date(value)
                            return date.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })
                          }}
                          minTickGap={50}
                        />
                        <YAxis
                          domain={["auto", "auto"]}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#94a3b8", fontSize: 11 }}
                          tickFormatter={(value) => `$${value}`}
                          width={65}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#111827",
                            border: "1px solid #1e3a5f",
                            borderRadius: "8px",
                            padding: "12px",
                          }}
                          labelStyle={{ color: "#94a3b8", marginBottom: "4px" }}
                          itemStyle={{ color: "#f1f5f9" }}
                          formatter={(value: number) => [
                            `$${value.toFixed(2)}`,
                            "Price",
                          ]}
                          labelFormatter={(label) =>
                            new Date(label).toLocaleDateString("en-US", {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          }
                        />
                        <Line
                          type="monotone"
                          dataKey="close"
                          stroke={
                            quoteData && quoteData.changePercent >= 0
                              ? "#10b981"
                              : "#ef4444"
                          }
                          strokeWidth={2}
                          dot={false}
                          activeDot={{ r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      No historical data available
                    </div>
                  )}
                </div>
              </div>

              {/* Stats Grid */}
              {quoteData && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl border border-border bg-card">
                    <p className="text-sm text-muted-foreground">Open</p>
                    <p className="text-lg font-mono font-medium">
                      ${quoteData.open?.toFixed(2) || "—"}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-border bg-card">
                    <p className="text-sm text-muted-foreground">High</p>
                    <p className="text-lg font-mono font-medium">
                      ${quoteData.high?.toFixed(2) || "—"}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-border bg-card">
                    <p className="text-sm text-muted-foreground">Low</p>
                    <p className="text-lg font-mono font-medium">
                      ${quoteData.low?.toFixed(2) || "—"}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-border bg-card">
                    <p className="text-sm text-muted-foreground">Volume</p>
                    <p className="text-lg font-mono font-medium">
                      {quoteData.volume
                        ? formatVolume(quoteData.volume)
                        : "—"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function formatVolume(volume: number): string {
  if (volume >= 1_000_000_000) return `${(volume / 1_000_000_000).toFixed(2)}B`
  if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(2)}M`
  if (volume >= 1_000) return `${(volume / 1_000).toFixed(2)}K`
  return volume.toString()
}
