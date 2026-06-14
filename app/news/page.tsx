"use client"

import { useState } from "react"
import useSWR from "swr"
import { SiteHeader } from "@/components/site-header"
import { MarketTicker } from "@/components/market-ticker"
import { cn } from "@/lib/utils"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface NewsItem {
  title: string
  url: string
  source: string
  publishedAt: string
  description?: string
  imageUrl?: string
}

const TOPICS = [
  { id: "markets", label: "Markets" },
  { id: "fed", label: "Federal Reserve" },
  { id: "oil", label: "Oil & Energy" },
  { id: "earnings", label: "Earnings" },
  { id: "crypto", label: "Crypto" },
  { id: "economy", label: "Economy" },
  { id: "ai", label: "AI & Tech" },
]

export default function NewsPage() {
  const [selectedTopic, setSelectedTopic] = useState("markets")
  const [limit, setLimit] = useState(20)

  const { data, isLoading, error } = useSWR<{ articles: NewsItem[] }>(
    `/api/news?topic=${selectedTopic}&limit=${limit}`,
    fetcher,
    { refreshInterval: 300000 }
  )

  const articles = data?.articles || []

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <MarketTicker />

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">News</h1>
            <p className="text-muted-foreground mt-1">
              Latest financial headlines and market news
            </p>
          </div>

          {/* Topic Filters */}
          <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
            {TOPICS.map((topic) => (
              <button
                key={topic.id}
                onClick={() => {
                  setSelectedTopic(topic.id)
                  setLimit(20)
                }}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors",
                  selectedTopic === topic.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                )}
              >
                {topic.label}
              </button>
            ))}
          </div>

          {/* News Grid */}
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 9 }).map((_, i) => (
                <div
                  key={i}
                  className="p-5 rounded-xl border border-border bg-card animate-pulse"
                >
                  <div className="h-5 w-3/4 bg-muted rounded mb-3" />
                  <div className="h-4 w-full bg-muted rounded mb-2" />
                  <div className="h-4 w-2/3 bg-muted rounded mb-4" />
                  <div className="h-3 w-1/3 bg-muted rounded" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Failed to load news. Please try again.</p>
            </div>
          ) : articles.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No news articles found for this topic.</p>
            </div>
          ) : (
            <>
              {/* Featured Article */}
              {articles[0] && (
                <a
                  href={articles[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block mb-8 p-6 rounded-xl border border-border bg-card hover:border-primary/50 transition-all group"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="px-2 py-1 text-xs font-medium rounded bg-primary/20 text-primary">
                          Featured
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {articles[0].source}
                        </span>
                      </div>
                      <h2 className="text-2xl font-bold leading-tight group-hover:text-primary transition-colors mb-3">
                        {articles[0].title}
                      </h2>
                      {articles[0].description && (
                        <p className="text-muted-foreground line-clamp-2 mb-4">
                          {articles[0].description}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        {formatTimeAgo(articles[0].publishedAt)}
                      </p>
                    </div>
                  </div>
                </a>
              )}

              {/* Articles Grid */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {articles.slice(1).map((article, i) => (
                  <a
                    key={i}
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-5 rounded-xl border border-border bg-card hover:border-primary/50 transition-all group"
                  >
                    <h3 className="font-semibold leading-snug group-hover:text-primary transition-colors line-clamp-3 mb-3">
                      {article.title}
                    </h3>
                    {article.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                        {article.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="font-medium">{article.source}</span>
                      <span>•</span>
                      <span>{formatTimeAgo(article.publishedAt)}</span>
                    </div>
                  </a>
                ))}
              </div>

              {/* Load More */}
              {articles.length >= limit && (
                <div className="mt-8 text-center">
                  <button
                    onClick={() => setLimit((prev) => prev + 20)}
                    className="px-6 py-3 rounded-xl bg-secondary text-secondary-foreground font-medium hover:bg-secondary/80 transition-colors"
                  >
                    Load more articles
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Just now"
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })
}
