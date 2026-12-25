/**
 * A mission asks for a hundred files, and on a poor line one of them gets lost now and then. So the game never asks for more than a few at a time,
 * and asks again, a little later each time, before it gives up and says which file it was.
 */
const real = window.fetch.bind(window), queue: (() => void)[] = [], WAIT = [400, 1200, 3000, 6000];
let busy = 0;
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
async function turn<T>(f: () => Promise<T>) {
  if (busy >= 10) await new Promise<void>((r) => queue.push(r));
  busy++;
  try { return await f(); } finally { busy--; queue.shift()?.(); }
}
export function steady(base: string) {
  const own = new URL(base, location.href).href;
  window.fetch = (what, o) => {
    const url = new URL(typeof what === 'string' ? what : what instanceof URL ? what.href : what.url, location.href).href;
    if (!url.startsWith(own) || (o?.method && o.method !== 'GET')) return real(what, o);
    const name = url.slice(own.length);
    return turn(async () => {
      let why = '';
      for (let i = 0; ; i++) {
        try {
          const r = await real(url, i ? { cache: 'reload' } : undefined);
          if (r.status === 404) return r;
          // read to its end here, because a line can also break half way
          if (r.ok) return new Response(await r.arrayBuffer(), { status: 200, headers: r.headers });
          why = String(r.status);
        } catch (e) { why = e instanceof Error ? e.message : 'rede'; }
        if (i >= WAIT.length) throw new Error(`${name} (${why})`);
        await pause(WAIT[i] * (0.8 + Math.random() * 0.4));
      }
    });
  };
}
/** The same patience for pictures, which the browser fetches by itself. */
export async function picture<T>(loader: { loadAsync(url: string): Promise<T> }, url: string): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await turn(() => loader.loadAsync(url)); } catch { if (i >= WAIT.length) throw new Error(`${url.split('/ops/').at(-1)} (imagem)`); }
    await pause(WAIT[i] * (0.8 + Math.random() * 0.4));
  }
}
