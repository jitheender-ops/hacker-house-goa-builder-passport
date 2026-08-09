import { ImageResponse } from 'next/og'

export const runtime = 'edge'

const NAME_MAX = 40
const TITLE_MAX = 30

// Best-effort in-memory rate limit. Edge runtimes are stateless across
// regions/instances, so this only smooths out a single hot instance — it is
// not a substitute for a real rate limiter (e.g. Vercel KV / Upstash) if this
// route sees abuse.
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 30
const hits = new Map<string, { count: number; windowStart: number }>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const entry = hits.get(ip)
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    hits.set(ip, { count: 1, windowStart: now })
    return false
  }
  entry.count += 1
  return entry.count > RATE_LIMIT_MAX_REQUESTS
}

/** Strips control characters and clamps length so the OG card can't be broken or abused. */
function sanitize(value: string, maxLength: number): string {
  // eslint-disable-next-line no-control-regex
  const stripped = value.replace(/[\u0000-\u001F\u007F]/g, '').trim()
  return stripped.slice(0, maxLength) || ''
}

export async function GET(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (isRateLimited(ip)) {
    return new Response('Too many requests', { status: 429 })
  }

  const { searchParams } = new URL(req.url)
  const name = sanitize(searchParams.get('name') ?? '', NAME_MAX) || 'Builder'
  const title = sanitize(searchParams.get('title') ?? '', TITLE_MAX) || 'Creative Builder'

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          padding: '72px',
          justifyContent: 'space-between',
          fontFamily: 'sans-serif',
          background:
            'linear-gradient(150deg, #0a3327 0%, #12271f 45%, #7a2f4a 78%, #c98a2e 100%)',
          color: '#f4ecd8',
        }}
      >
        {/* sun */}
        <div
          style={{
            position: 'absolute',
            top: '-120px',
            right: '-80px',
            width: '420px',
            height: '420px',
            borderRadius: '9999px',
            background:
              'radial-gradient(circle, #f7d774 0%, #f0a93a 55%, rgba(240,169,58,0) 72%)',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '18px',
              height: '18px',
              borderRadius: '9999px',
              background: '#f5c445',
            }}
          />
          <div style={{ fontSize: '28px', letterSpacing: '4px', fontWeight: 600 }}>
            HACKER HOUSE GOA · 2026
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: '34px', color: '#f5c445', fontWeight: 600 }}>
            {title}
          </div>
          <div
            style={{
              fontSize: '108px',
              fontWeight: 800,
              lineHeight: 1,
              marginTop: '10px',
              letterSpacing: '-3px',
            }}
          >
            {name}
          </div>
          <div style={{ fontSize: '30px', marginTop: '28px', color: '#d7e3da' }}>
            Builder Passport · Where builders become founders
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
