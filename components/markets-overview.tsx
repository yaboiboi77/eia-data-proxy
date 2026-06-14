"use client"

import { useState } from "react"
import useSWR from "swr"
import Link from "next/link"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { cn } from "@/lib/utils"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface Quote {
  symbol: string
  price: number
  change: number
  changePercent: number
  name?: string
  history?: { date: string; close: number }[]
}

const FEATURED_SYMBOLS = [
  { symbol: "SPY", name: "S&P 500 ETF" },
  { symbol: "QQQ", name: "Nasdaq 100 ETF" },
  { symbol: "DIA", name: "Dow Jones ETF" },
  { symbol: "IWM", name: "Russell 2000 ETF" },
]

export function MarketsOverview() {
  const [selectedSymbol, setSelectedSymbol] = useState("SPY")

  const { data: quotesData } = useSWR<{ quotes: Quote[] }>(
    `/api/quotes?symbols=${FEATURED_SYMBOLS.map((s) => s.symbol).join(",")}`,
    fetcher,
    { refreshInterval: 60000 }
  )

  const { data: chartData } = useSWR<Quote>(
    `/api/quote?symbol=${selectedSymbol}&history=90`,
    fetcher,
    { refreshInterval: 300000 }
  )

  const quotes = quotesData?.quotes || []
  const history = chartData?.history || []

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Markets</h2>
          <p className="text-muted-foreground mt-1">Major indices and ETFs</p>
        </div>
        <Link
          href="/markets"
          className="text-sm text-primary hover:underline underline-offset-4"
        >
          View all markets
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-medium">{selectedSymbol}</h3>
              <p className="text-sm text-muted-foreground">
                {FEATURED_SYMBOLS.find((s) => s.symbol === selectedSymbol)?.name}
              </p>
            </div>
            {chartData && (
              <div className="text-right">
                <p className="text-2xl font-semibold font-mono">
                  ${chartData.price?.toFixed(2)}
                </p>
                <p
                  className={cn(
                    "text-sm font-medium",
                    chartData.changePercent >= 0 ? "text-positive" : "text-destructive"
                  )}
                >
                  {chartData.changePercent >= 0 ? "+" : ""}
                  {chartData.change?.toFixed(2)} ({chartData.changePercent?.toFixed(2)}%)
                </p>
              </div>
            )}
          </div>

          <div className="h-[280px]">
            {history.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history}>
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickFormatter={(value) => {
                      const date = new Date(value)
                      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
                    }}
                    minTickGap={40}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickFormatter={(value) => `$${value}`}
                    width={60}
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
                    formatter={(value: number) => [`$${value.toFixed(2)}`, "Price"]}
                    labelFormatter={(label) =>
                      new Date(label).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="close"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, fill: "#3b82f6" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                Loading chart...
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {FEATURED_SYMBOLS.map((item) => {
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
                    <p className="text-sm text-muted-foreground">{item.name}</p>
                  </div>
                  {quote && (
                    <div className="text-right">
                      <p className="font-mono font-medium">${quote.price?.toFixed(2)}</p>
                      <p
                        className={cn(
                          "text-sm",
                          quote.changePercent >= 0 ? "text-positive" : "text-destructive"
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
    </section>
  )
}
