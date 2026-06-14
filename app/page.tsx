import { SiteHeader } from "@/components/site-header"
import { MarketTicker } from "@/components/market-ticker"
import { MarketsOverview } from "@/components/markets-overview"
import { EconomyOverview } from "@/components/economy-overview"
import { EnergyOverview } from "@/components/energy-overview"
import { NewsOverview } from "@/components/news-overview"

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <MarketTicker />

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {/* Hero */}
          <div className="mb-12 text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Market Intelligence
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Real-time market data, economic indicators, energy prices, and financial news in one place.
            </p>
          </div>

          {/* Markets Section */}
          <section id="markets" className="mb-16">
            <MarketsOverview />
          </section>

          {/* Economy Section */}
          <section id="economy" className="mb-16">
            <EconomyOverview />
          </section>

          {/* Energy Section */}
          <section id="energy" className="mb-16">
            <EnergyOverview />
          </section>

          {/* News Section */}
          <section id="news" className="mb-16">
            <NewsOverview />
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-muted-foreground">
            Data sourced from Alpaca, Yahoo Finance, FRED, EIA, and Google News.
            Prices may be delayed. Not financial advice.
          </p>
        </div>
      </footer>
    </div>
  )
}
