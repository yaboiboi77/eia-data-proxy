"use client"

import useSWR from "swr"
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts"
import { SiteHeader } from "@/components/site-header"
import { MarketTicker } from "@/components/market-ticker"
import { cn } from "@/lib/utils"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface EnergyData {
  wti?: { value: number; date: string; history?: { date: string; value: number }[] }
  brent?: { value: number; date: string; history?: { date: string; value: number }[] }
  naturalGas?: { value: number; date: string; history?: { date: string; value: number }[] }
  gasoline?: { value: number; date: string }
  crudeInventory?: { value: number; change: number; date: string; history?: { date: string; value: number; change: number }[] }
}

export default function EnergyPage() {
  const { data, isLoading } = useSWR<EnergyData>(
    "/api/eia?history=52",
    fetcher,
    { refreshInterval: 3600000 }
  )

  const wtiHistory = data?.wti?.history || []
  const inventoryHistory = data?.crudeInventory?.history || []

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <MarketTicker />

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Energy</h1>
            <p className="text-muted-foreground mt-1">
              Oil prices, natural gas, and petroleum inventories from EIA
            </p>
          </div>

          {/* Price Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            <PriceCard
              label="WTI Crude Oil"
              value={data?.wti?.value}
              unit="$/barrel"
              date={data?.wti?.date}
              isLoading={isLoading}
            />
            <PriceCard
              label="Brent Crude Oil"
              value={data?.brent?.value}
              unit="$/barrel"
              date={data?.brent?.date}
              isLoading={isLoading}
            />
            <PriceCard
              label="Natural Gas"
              value={data?.naturalGas?.value}
              unit="$/MMBtu"
              date={data?.naturalGas?.date}
              isLoading={isLoading}
            />
            <PriceCard
              label="Retail Gasoline"
              value={data?.gasoline?.value}
              unit="$/gallon"
              date={data?.gasoline?.date}
              isLoading={isLoading}
            />
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* WTI Price Chart */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold">WTI Crude Oil</h2>
                  <p className="text-sm text-muted-foreground">
                    Weekly spot price (52 weeks)
                  </p>
                </div>
                {data?.wti && (
                  <div className="text-right">
                    <p className="text-2xl font-bold font-mono">
                      ${data.wti.value?.toFixed(2)}
                    </p>
                  </div>
                )}
              </div>

              <div className="h-[300px]">
                {wtiHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={wtiHistory}>
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        tickFormatter={(value) => {
                          const date = new Date(value)
                          return date.toLocaleDateString("en-US", {
                            month: "short",
                          })
                        }}
                        minTickGap={40}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        tickFormatter={(value) => `$${value}`}
                        width={50}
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
                          `$${value.toFixed(2)}/bbl`,
                          "WTI",
                        ]}
                        labelFormatter={(label) =>
                          new Date(label).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4, fill: "#f59e0b" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    {isLoading ? "Loading..." : "No data available"}
                  </div>
                )}
              </div>
            </div>

            {/* Crude Inventory */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold">U.S. Crude Inventories</h2>
                  <p className="text-sm text-muted-foreground">
                    Weekly change (millions of barrels)
                  </p>
                </div>
                {data?.crudeInventory && (
                  <div className="text-right">
                    <p className="text-2xl font-bold font-mono">
                      {(data.crudeInventory.value / 1000).toFixed(1)}M
                    </p>
                    <p
                      className={cn(
                        "text-sm font-medium",
                        data.crudeInventory.change >= 0
                          ? "text-positive"
                          : "text-destructive"
                      )}
                    >
                      {data.crudeInventory.change >= 0 ? "+" : ""}
                      {(data.crudeInventory.change / 1000).toFixed(1)}M
                    </p>
                  </div>
                )}
              </div>

              <div className="h-[300px]">
                {inventoryHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventoryHistory.slice(-26)}>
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
                        minTickGap={40}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        tickFormatter={(value) => `${(value / 1000).toFixed(0)}M`}
                        width={50}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#111827",
                          border: "1px solid #1e3a5f",
                          borderRadius: "8px",
                          padding: "12px",
                        }}
                        labelStyle={{ color: "#94a3b8", marginBottom: "4px" }}
                        formatter={(value: number) => [
                          `${value >= 0 ? "+" : ""}${(value / 1000).toFixed(2)}M barrels`,
                          "Change",
                        ]}
                        labelFormatter={(label) =>
                          new Date(label).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        }
                      />
                      <Bar dataKey="change" radius={[4, 4, 0, 0]}>
                        {inventoryHistory.slice(-26).map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.change >= 0 ? "#10b981" : "#ef4444"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    {isLoading ? "Loading..." : "No data available"}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Info Section */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="p-5 rounded-xl border border-border bg-card">
              <h3 className="font-medium mb-2">About Oil Prices</h3>
              <p className="text-sm text-muted-foreground">
                WTI (West Texas Intermediate) is the primary benchmark for U.S. oil
                prices, while Brent is the international benchmark. Prices are
                influenced by supply/demand, geopolitical events, and OPEC decisions.
              </p>
            </div>
            <div className="p-5 rounded-xl border border-border bg-card">
              <h3 className="font-medium mb-2">About Crude Inventories</h3>
              <p className="text-sm text-muted-foreground">
                U.S. crude oil inventories are reported weekly by the EIA. Rising
                inventories typically indicate oversupply and can pressure prices
                lower, while declining inventories suggest strong demand.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function PriceCard({
  label,
  value,
  unit,
  date,
  isLoading,
}: {
  label: string
  value?: number
  unit: string
  date?: string
  isLoading: boolean
}) {
  if (isLoading) {
    return (
      <div className="p-5 rounded-xl border border-border bg-card animate-pulse">
        <div className="h-4 w-24 bg-muted rounded mb-3" />
        <div className="h-8 w-28 bg-muted rounded" />
      </div>
    )
  }

  return (
    <div className="p-5 rounded-xl border border-border bg-card hover:border-primary/50 transition-all">
      <p className="text-sm text-muted-foreground mb-2">{label}</p>
      <div className="flex items-baseline gap-2">
        <p className="text-2xl font-semibold font-mono">
          ${value?.toFixed(2) || "—"}
        </p>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
      {date && (
        <p className="text-xs text-muted-foreground mt-2">
          As of {new Date(date).toLocaleDateString()}
        </p>
      )}
    </div>
  )
}
