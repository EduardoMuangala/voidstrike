/**
 * The lists everybody sees, handed on without the cookie that Supabase's network ties to every answer: with it, Vercel would keep nothing.
 * Asked for once a minute at most for each list, however many people are looking.
 */
const HOME = 'https://rsembfepbmxuujziltxd.supabase.co/functions/v1/palanca-ranking/';
const KNOWN = ['board', 'country', 'days', 'mission'];
const say = (body, status, kept) => new Response(body, { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': kept ? 'public, max-age=30' : 'no-store', ...(kept ? { 'Vercel-CDN-Cache-Control': kept } : {}) } });

export async function GET(req) {
  const q = new URL(req.url).searchParams, what = q.get('que') === 'paises' ? 'paises' : 'ranking', on = new URLSearchParams();
  for (const k of KNOWN) { const v = q.get(k); if (v) { if (!/^[A-Za-z0-9]{1,20}$/.test(v)) return say('{"error":"pedido_mau"}', 400, 'public, s-maxage=60'); on.set(k, v); } }
  try {
    const r = await fetch(`${HOME}${what}?${on}`, { signal: AbortSignal.timeout(8000) }), t = await r.text();
    return say(t, r.status, r.ok ? `public, s-maxage=${on.get('days') ? 300 : 60}, stale-while-revalidate=600, stale-if-error=86400` : r.status === 400 ? 'public, s-maxage=60' : '');
  } catch { return say('{"error":"ocupado"}', 503, ''); }
}
