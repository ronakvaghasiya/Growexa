/** Re-export shared limiter — SCRUM-261. */
export {
  rateLimitHeaders,
  rateLimitKey,
  rateLimitedJsonResponse,
  resetRateLimitBuckets,
  takeRateLimitToken,
  type RateLimitResult,
} from "@growexa/security/rate-limit";
