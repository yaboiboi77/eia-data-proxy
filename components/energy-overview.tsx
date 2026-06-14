"use client"

import useSWR from "swr"
import Link from "next/link"
import { cn } from "@/lib/utils"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface EnergyData {
  wti?: { value: number; date: string }
  brent?: { value: number; date: string }
  naturalGas?: { value: number; date: string }
  gasoline?: { value: number; date: string }
  crudeInventory?: { value: number; change: number; date: string }
}

export function EnergyOverview() {
  const { data, isLoading } = useSWR<EnergyData>(
    "/api/eia",
    fetcher,
    { refreshInterval: 3600000 }
  )

  const items = [
    {
      label: "WTI Crude",
      value: data?.wti?.value,
      unit: "$/bbl",
      date: data?.wti?.date,
    },
    {
      label: "Brent Crude",
      value: data?.brent?.value,
      unit: "$/bbl",
      date: data?.brent?.date,
    },
    {
      label: "Natural Gas",
      value: data?.naturalGas?.value,
      unit: "$/MMBtu",
      date: data?.naturalGas?.date,
    },
    {
      label: "Gasoline",
      value: data?.gasoline?.value,
      unit: "$/gal",
      date: data?.gasoline?.date,
    },
  ]

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Energy</h2>
          <p className="text-muted-foreground mt-1">Oil, gas, and energy prices</p>
        </div>
        <Link
          href="/energy"
          className="text-sm text-primary hover:underline underline-offset-4"
        >
          View energy data
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? items.map((item, i) => (
              <div
                key={i}
                className="p-5 rounded-xl border border-border bg-card animate-pulse"
              >
                <div className="h-4 w-20 bg-muted rounded mb-3" />
                <div className="h-8 w-24 bg-muted rounded" />
              </div>
            ))
          : items.map((item) => (
              <Link
                key={item.label}
                href="/energy"
                className="group p-5 rounded-xl border border-border bg-card hover:border-primary/50 transition-all"
              >
                <p className="text-sm text-muted-foreground mb-2">{item.label}</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-semibold font-mono">
                    ${item.value?.toFixed(2) || "—"}
                  </p>
                  <span className="text-xs text-muted-foreground">{item.unit}</span>
                </div>
                {item.date && (
                  <p className="text-xs text-muted-foreground mt-2">
                    As of {new Date(item.date).toLocaleDateString()}
                  </p>
                )}
              </Link>
            ))}
      </div>

      {data?.crudeInventory && (
        <div className="p-5 rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">U.S. Crude Oil Inventories</p>
              <p className="text-xl font-semibold font-mono">
                {(data.crudeInventory.value / 1000).toFixed(1)}M barrels
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground mb-1">Weekly Change</p>
              <p
                className={cn(
                  "text-xl font-semibold font-mono",
                  data.crudeInventory.change >= 0 ? "text-positive" : "text-destructive"
                )}
              >
                {data.crudeInventory.change >= 0 ? "+" : ""}
                {(data.crudeInventory.change / 1000).toFixed(1)}M
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
