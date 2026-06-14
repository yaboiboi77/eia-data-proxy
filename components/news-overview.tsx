"use client"

import { useState } from "react"
import useSWR from "swr"
import Link from "next/link"
import { cn } from "@/lib/utils"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface NewsItem {
  title: string
  url: string
  source: string
  publishedAt: string
  description?: string
}

const TOPICS = ["markets", "fed", "oil", "earnings", "crypto"]

export function NewsOverview() {
  const [topic, setTopic] = useState("markets")

  const { data, isLoading } = useSWR<{ articles: NewsItem[] }>(
    `/api/news?topic=${topic}&limit=5`,
    fetcher,
    { refreshInterval: 300000 }
  )

  const articles = data?.articles || []

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">News</h2>
          <p className="text-muted-foreground mt-1">Latest financial headlines</p>
        </div>
        <Link
          href="/news"
          className="text-sm text-primary hover:underline underline-offset-4"
        >
          Read all news
        </Link>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {TOPICS.map((t) => (
          <button
            key={t}
            onClick={() => setTopic(t)}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-lg capitalize whitespace-nowrap transition-colors",
              topic === t
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-4 rounded-xl border border-border bg-card animate-pulse">
                <div className="h-5 w-3/4 bg-muted rounded mb-2" />
                <div className="h-4 w-1/4 bg-muted rounded" />
              </div>
            ))
          : articles.map((article, i) => (
              <a
                key={i}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 rounded-xl border border-border bg-card hover:border-primary/50 transition-all group"
              >
                <h3 className="font-medium leading-snug group-hover:text-primary transition-colors line-clamp-2">
                  {article.title}
                </h3>
                <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                  <span>{article.source}</span>
                  <span>•</span>
                  <span>{formatTimeAgo(article.publishedAt)}</span>
                </div>
              </a>
            ))}
      </div>
    </section>
  )
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}
