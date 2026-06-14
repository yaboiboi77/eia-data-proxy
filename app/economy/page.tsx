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

const INDICATORS = [
  { id: "DGS10", name: "10-Year Treasury Yield", category: "rates", unit: "%" },
  { id: "DGS2", name: "2-Year Treasury Yield", category: "rates", unit: "%" },
  { id: "DGS30", name: "30-Year Treasury Yield", category: "rates", unit: "%" },
  { id: "T10Y2Y", name: "10Y-2Y Yield Spread", category: "rates", unit: "%" },
  { id: "FEDFUNDS", name: "Federal Funds Rate", category: "rates", unit: "%" },
  { id: "MORTGAGE30US", name: "30-Year Mortgage Rate", category: "rates", unit: "%" },
  { id: "T5YIE", name: "5-Year Breakeven Inflation", category: "inflation", unit: "%" },
  { id: "CPIAUCSL", name: "Consumer Price Index", category: "inflation", unit: "" },
  { id: "UNRATE", name: "Unemployment Rate", category: "labor", unit: "%" },
  { id: "PAYEMS", name: "Nonfarm Payrolls", category: "labor", unit: "K" },
  { id: "VIXCLS", name: "VIX Volatility Index", category: "market", unit: "" },
  { id: "DTWEXBGS", name: "US Dollar Index", category: "market", unit: "" },
]

const CATEGORIES = [
  { id: "all", name: "All" },
  { id: "rates", name: "Interest Rates" },
  { id: "inflation", name: "Inflation" },
  { id: "labor", name: "Labor Market" },
  { id: "market", name: "Market" },
]

interface Indicator {
  id: string
  name: string
  value: number
  unit: string
  date: string
  history?: { date: string; value: number }[]
}

export default function EconomyPage() {
  return (
    <Suspense fallback={<EconomyPageSkeleton />}>
      <EconomyPageContent />
    </Suspense>
  )
}

function EconomyPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <MarketTicker />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <div className="h-9 w-32 bg-muted rounded animate-pulse" />
            <div className="h-5 w-80 bg-muted rounded mt-2 animate-pulse" />
          </div>
        </div>
      </main>
    </div>
  )
}

function EconomyPageContent() {
  const searchParams = useSearchParams()
  const initialIndicator = searchParams.get("indicator") || "DGS10"

  const [selectedIndicator, setSelectedIndicator] = useState(initialIndicator)
  const [selectedCategory, setSelectedCategory] = useState("all")

  useEffect(() => {
    const indicator = searchParams.get("indicator")
    if (indicator) setSelectedIndicator(indicator)
  }, [searchParams])

  const { data: indicatorsData, isLoading } = useSWR<{ indicators: Indicator[] }>(
    `/api/fred?series=${INDICATORS.map((i) => i.id).join(",")}`,
    fetcher,
    { refreshInterval: 3600000 }
  )

  const { data: historyData } = useSWR<Indicator>(
    `/api/fred?series=${selectedIndicator}&history=365`,
    fetcher,
    { refreshInterval: 3600000 }
  )

  const indicators = indicatorsData?.indicators || []
  const history = historyData?.history || []

  const filteredIndicators =
    selectedCategory === "all"
      ? INDICATORS
      : INDICATORS.filter((i) => i.category === selectedCategory)

  const selectedInfo = INDICATORS.find((i) => i.id === selectedIndicator)
  const selectedData = indicators.find((i) => i.id === selectedIndicator)

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <MarketTicker />

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Economy</h1>
            <p className="text-muted-foreground mt-1">
              Key economic indicators from the Federal Reserve (FRED)
            </p>
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors",
                  selectedCategory === cat.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Indicator List */}
            <div className="lg:col-span-1 space-y-3 max-h-[700px] overflow-y-auto pr-2">
              {isLoading
                ? filteredIndicators.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-border bg-card animate-pulse"
                    >
                      <div className="h-4 w-32 bg-muted rounded mb-2" />
                      <div className="h-6 w-20 bg-muted rounded" />
                    </div>
                  ))
                : filteredIndicators.map((item) => {
                    const data = indicators.find((i) => i.id === item.id)
                    const isSelected = selectedIndicator === item.id
                    return (
                      <button
                        key={item.id}
                        onClick={() => setSelectedIndicator(item.id)}
                        className={cn(
                          "w-full p-4 rounded-xl border text-left transition-all",
                          isSelected
                            ? "border-primary bg-primary/10"
                            : "border-border bg-card hover:border-primary/50"
                        )}
                      >
                        <p className="text-sm text-muted-foreground mb-1">
                          {item.name}
                        </p>
                        <p className="text-xl font-semibold font-mono">
                          {data?.value !== undefined
                            ? `${data.value.toFixed(2)}${item.unit}`
                            : "—"}
                        </p>
                        {data?.date && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(data.date).toLocaleDateString()}
                          </p>
                        )}
                      </button>
                    )
                  })}
            </div>

            {/* Chart & Details */}
            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-xl border border-border bg-card p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-2xl font-bold">
                      {selectedInfo?.name || selectedIndicator}
                    </h2>
                    <p className="text-muted-foreground">
                      FRED Series: {selectedIndicator}
                    </p>
                  </div>
                  {selectedData && (
                    <div className="text-left sm:text-right">
                      <p className="text-3xl font-bold font-mono">
                        {selectedData.value?.toFixed(2)}
                        {selectedInfo?.unit}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        As of {new Date(selectedData.date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>

                <div className="h-[400px]">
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
                            return date.toLocaleDateString("en-US", {
                              month: "short",
                              year: "2-digit",
                            })
                          }}
                          minTickGap={60}
                        />
                        <YAxis
                          domain={["auto", "auto"]}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#94a3b8", fontSize: 11 }}
                          tickFormatter={(value) =>
                            `${value}${selectedInfo?.unit || ""}`
                          }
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
                          formatter={(value: number) => [
                            `${value.toFixed(2)}${selectedInfo?.unit || ""}`,
                            "Value",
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
                          dataKey="value"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          dot={false}
                          activeDot={{ r: 4, fill: "#3b82f6" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Loading historical data...
                    </div>
                  )}
                </div>
              </div>

              <div className="p-5 rounded-xl border border-border bg-card">
                <h3 className="font-medium mb-2">About this indicator</h3>
                <p className="text-sm text-muted-foreground">
                  {getIndicatorDescription(selectedIndicator)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function getIndicatorDescription(id: string): string {
  const descriptions: Record<string, string> = {
    DGS10:
      "The 10-Year Treasury Constant Maturity Rate is a benchmark interest rate used for pricing mortgages and other loans. It reflects market expectations for future economic growth and inflation.",
    DGS2:
      "The 2-Year Treasury Constant Maturity Rate is more sensitive to Federal Reserve policy changes and short-term economic expectations.",
    DGS30:
      "The 30-Year Treasury Constant Maturity Rate represents long-term borrowing costs and inflation expectations over an extended period.",
    T10Y2Y:
      "The yield spread between 10-Year and 2-Year Treasury rates. When negative (inverted), it has historically preceded recessions.",
    FEDFUNDS:
      "The Federal Funds Effective Rate is the interest rate at which banks lend reserve balances to other banks overnight. It is the primary tool of Federal Reserve monetary policy.",
    MORTGAGE30US:
      "The average 30-year fixed mortgage rate in the United States, which directly affects home affordability and the housing market.",
    T5YIE:
      "The 5-Year Breakeven Inflation Rate measures the market's expectation of average inflation over the next five years.",
    CPIAUCSL:
      "The Consumer Price Index measures the average change in prices paid by urban consumers for goods and services over time.",
    UNRATE:
      "The unemployment rate represents the percentage of the labor force that is jobless and actively seeking employment.",
    PAYEMS:
      "Total nonfarm payroll employment represents the number of jobs in the economy, excluding farm workers and some government employees.",
    VIXCLS:
      "The CBOE Volatility Index (VIX) measures market expectations of near-term volatility in the S&P 500 index.",
    DTWEXBGS:
      "A weighted average of the foreign exchange value of the U.S. dollar against major currencies.",
  }
  return descriptions[id] || "Economic indicator from the Federal Reserve Economic Data (FRED)."
}
