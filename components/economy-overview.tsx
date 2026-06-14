"use client"

import useSWR from "swr"
import Link from "next/link"
import { cn } from "@/lib/utils"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface Indicator {
  id: string
  name: string
  value: number
  unit: string
  date: string
}

const INDICATORS = [
  { id: "DGS10", name: "10Y Treasury", format: "percent" },
  { id: "DGS2", name: "2Y Treasury", format: "percent" },
  { id: "T10Y2Y", name: "Yield Curve", format: "percent" },
  { id: "FEDFUNDS", name: "Fed Funds Rate", format: "percent" },
  { id: "T5YIE", name: "5Y Inflation Exp.", format: "percent" },
  { id: "VIXCLS", name: "VIX", format: "number" },
]

export function EconomyOverview() {
  const { data, isLoading } = useSWR<{ indicators: Indicator[] }>(
    `/api/fred?series=${INDICATORS.map((i) => i.id).join(",")}`,
    fetcher,
    { refreshInterval: 3600000 }
  )

  const indicators = data?.indicators || []

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Economy</h2>
          <p className="text-muted-foreground mt-1">Key economic indicators from FRED</p>
        </div>
        <Link
          href="/economy"
          className="text-sm text-primary hover:underline underline-offset-4"
        >
          Explore economy data
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? INDICATORS.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-xl border border-border bg-card animate-pulse"
              >
                <div className="h-4 w-24 bg-muted rounded mb-3" />
                <div className="h-8 w-20 bg-muted rounded" />
              </div>
            ))
          : INDICATORS.map((item) => {
              const indicator = indicators.find((i) => i.id === item.id)
              const value = indicator?.value
              const isYieldCurve = item.id === "T10Y2Y"
              const isVix = item.id === "VIXCLS"

              return (
                <Link
                  key={item.id}
                  href={`/economy?indicator=${item.id}`}
                  className="group p-5 rounded-xl border border-border bg-card hover:border-primary/50 transition-all"
                >
                  <p className="text-sm text-muted-foreground mb-2">{item.name}</p>
                  <p
                    className={cn(
                      "text-2xl font-semibold font-mono",
                      isYieldCurve && value !== undefined && value < 0 && "text-warning",
                      isVix && value !== undefined && value > 25 && "text-warning",
                      isVix && value !== undefined && value > 30 && "text-destructive"
                    )}
                  >
                    {value !== undefined
                      ? item.format === "percent"
                        ? `${value.toFixed(2)}%`
                        : value.toFixed(2)
                      : "—"}
                  </p>
                  {indicator?.date && (
                    <p className="text-xs text-muted-foreground mt-2">
                      As of {new Date(indicator.date).toLocaleDateString()}
                    </p>
                  )}
                </Link>
              )
            })}
      </div>
    </section>
  )
}
