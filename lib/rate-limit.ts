import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

// Production-grade rate limiter backed by Upstash Redis.
// Uses a sliding window algorithm — the most accurate for API rate limiting.
// Free tier: 500K commands/month — sufficient for a small internal team.

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

// AI endpoints are limited to 10 requests per user per minute.
// Sliding window ensures no burst exploitation at window boundaries.
export const aiRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "1 m"),
  analytics: true,
  prefix: "etrack:ai",
})