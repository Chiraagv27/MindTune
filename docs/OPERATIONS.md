# Operations

MindTune keeps working when these integrations are unset. Each one logs a single warning and falls back:

- Sentry off: errors stay in the platform logs.
- Upstash off: burst limits use the existing Postgres or in-memory windows, optimizations are not cached, spend totals stay in the process, and long prompts run inside the request.
- Vercel Queues off (including local dev without an OIDC token): long prompts run inside the request.

No database migration is required for this work. Do not apply anything new to the Supabase project.

## Accounts

1. **Sentry.** Create an organization, a project of type Next.js, and a DSN. Create an auth token with `project:releases` and `org:read` so source maps can upload. Store the token in Vercel only.
2. **Upstash.** Create a Redis database for Production and a second database for Preview. The REST URL and token are on the database page.
3. **Vercel Queues.** No separate account. On the Vercel project, Queues is available to the deployment through the platform OIDC token. Topics `mindtune-optimize` and `mindtune-ingest` are declared in `vercel.json`. Local `vercel dev` needs `vercel link` and `vercel env pull`. Without that, `send` fails and the app runs the work inline.

## Environment variables

Set these in the Vercel project. Leave a variable empty rather than inventing a placeholder. Production and Preview should not share the Upstash database.

| Variable | Production | Preview | Development |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | Sentry DSN | Sentry DSN (same project is fine) | Optional. Empty skips the browser SDK. |
| `SENTRY_DSN` | Optional. Overrides the DSN on the server only. | Optional | Optional |
| `SENTRY_AUTH_TOKEN` | Auth token, Sensitive | Auth token if preview stack traces should be readable | Optional. Empty skips source map upload. |
| `SENTRY_ORG` | Sentry org slug | Same | Same, only if the token is set |
| `SENTRY_PROJECT` | Sentry project slug | Same | Same, only if the token is set |
| `OTEL_SERVICE_NAME` | Optional. Defaults to `mindtune`. | Optional | Optional |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Leave empty. Vercel exports traces. | Leave empty | Set only if you run a collector. Empty logs one warning off Vercel. |
| `UPSTASH_REDIS_REST_URL` | Production Redis REST URL | Preview Redis REST URL | Optional. Empty uses the fallbacks above. |
| `UPSTASH_REDIS_REST_TOKEN` | Production Redis token | Preview Redis token | Optional |
| `AI_SPEND_DAILY_TOKEN_THRESHOLD` | Optional. Default `1000000`. `0` disables the alert. | Optional. A lower number is useful. | Optional |

`SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT` are build-time. The Next.js config wraps the Sentry upload plugin only when all three are set. A failed upload logs a warning and does not fail the build.

The Sentry environment tag is `VERCEL_ENV` (`production`, `preview`, `development`).

## Health checks

`GET /api/health` is liveness. It does no I/O and returns `{ "status": "ok" }` with `cache-control: no-store`.

`GET /api/health?ready=1` checks Supabase Auth health and Redis `PING` when those are configured. Each check is `ok`, `skipped`, or `fail`. Unconfigured checks are `skipped` and do not fail the probe. A configured check that fails returns HTTP 503 and `{ "status": "degraded", "checks" }`. The body does not include hosts, keys, or upstream error text.

Point an uptime monitor at both URLs. Alert when liveness is not 200, and when readiness is 503 for two consecutive checks. A one-minute interval is enough.

## Sentry alerts

In the Sentry project, add an alert rule:

- Event: number of errors
- Interval: 5 minutes
- Threshold: more than 10 events (raise this after you know the baseline)
- Filter: `environment` is `production`
- Action: email or Slack the owner

The SDK does not send cookies, headers, request bodies, user records, prompt text, or model output. Source maps are uploaded only when the auth token, org, and project are all set.

## AI spend

Each successful model call adds `inputTokens + outputTokens` to a UTC-day counter. With Redis the key is `mindtune:spend:YYYY-MM-DD` and it expires after 48 hours. Without Redis the counter is per server process.

When the day's total crosses `AI_SPEND_DAILY_TOKEN_THRESHOLD` (default 1,000,000), the app sends one Sentry warning, `AI token spend crossed the daily threshold`. It does not block requests. This is separate from the per-user daily token budget, which still lives in Postgres and still returns 429 when a user is over their own budget.

Set the threshold to `0` to disable the warning.

## Rate limits

Short burst windows use Upstash sliding windows when Redis is configured. Daily quotas and token budgets stay in Postgres (`consume_rate_limit` and `consume_token_budget`). Those were not copied into Redis, so a user does not get a second copy of the same daily cap.

If Redis is unset, bursts use the previous Postgres window, or the previous in-memory window for routes that were already in-memory. If a Redis call fails, the burst fails closed for 60 seconds.

A cache hit still consumes the burst limit. It does not consume the daily quota or the token budget, because it does not call a model.

429 responses include `Retry-After` and a message such as `Too many requests. Try again in 45 seconds.` The tune, question, and username forms show that message.

Current burst limits:

| Route | Limit | Window | Key |
| --- | --- | --- | --- |
| Optimize | 20 | 10 min | user |
| Optimize daily quota | 40 | 24 h | user, Postgres |
| Questions | 30 | 10 min | user |
| Question daily quota | 80 | 24 h | user, Postgres |
| Verify key | 10 | 10 min | user |
| Share and unshare | 30 | 10 min | user |
| History list | 60 | 10 min | user |
| History delete | 30 | 10 min | user, in-memory fallback |
| Question history | 60 | 10 min | user, in-memory fallback |
| Account exists, resolve login | 20 | 10 min | user |
| Check email | 30 | 10 min | user |
| Delete account | 5 | 1 h | user |
| Sync account | 20 | 10 min | user |
| Record signup intent | 10 | 10 min | user |
| Require signup | 20 | 10 min | user |
| Next robot | 30 | 10 min | user |
| Check username | 10 | 1 min | IP |
| Job status | 600 | 10 min | user |

## Optimization cache

A repeat of the same optimization is stored for 24 hours. The key is a SHA-256 of the normalized prompt (trim, NFC, collapsed whitespace, original case), mode, provider, model, and prompt version. The prompt text is not part of the key.

The shared key `mindtune:opt:s:{hash}` is used only when the prompt has no email, phone, long digit run, SSN pattern, secret-like word, or URL with a query, and the caller is not using their own API key. Anything else is stored at `mindtune:opt:u:{userId}:{keyHash}:{hash}`. `keyHash` is a short hash of the API key, or `server`. The API key is not stored in the cache key.

Lookup checks the caller's own key first, then the shared key. If the model output itself looks personal, it is stored only on the caller's key. A Redis error skips the cache and calls the model.

## Background work

Prompts of 4,000 characters or more are published to `mindtune-optimize` when Redis and Vercel Queues are both available. The HTTP handler returns 202 `{ jobId, status: "queued" }` and the page polls `GET /api/jobs/{id}` about every 2 seconds. Shorter prompts still stream. If enqueue fails, the request runs the model inline, which is the previous behavior.

The queue message is `{ jobId }` only. The prompt and an optional bring-your-own API key sit in Redis for 30 minutes (`mindtune:job-payload:{id}`) and are deleted after success or the final failure. Job status (`mindtune:job:{id}`) is kept for 24 hours and is readable only by that user.

The consumer retries twice (three deliveries total) and then marks the job failed. `mindtune-ingest` is the same pattern for a future document import. It acknowledges messages and does not read a file yet. There is no public ingest API.

Vercel Queues is the right tool here because each optimization is one retried task. Vercel Workflow fits multi-step jobs that sleep or wait on an external callback. Inngest would be a third-party broker for the same single-step work.
