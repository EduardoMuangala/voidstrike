const seen = new Map<string, Promise<string>>();
/** A picture so far out of focus that only its colours are left. Made once and very small, and then the browser just stretches it. */
export function haze(url: string) {
  let p = seen.get(url);
  if (!p) seen.set(url, (p = new Promise((ok, no) => {
    const im = new Image(), few = document.createElement('canvas'), out = document.createElement('canvas');
    im.onload = () => {
      few.width = 48; few.height = 27; out.width = 192; out.height = 108;
      few.getContext('2d')!.drawImage(im, 0, 0, 48, 27);
      const g = out.getContext('2d')!;
      g.filter = 'blur(6px) saturate(1.25)';
      g.drawImage(few, -14, -8, 220, 124);
      ok(out.toDataURL('image/jpeg', 0.92));
    };
    im.onerror = no;
    im.src = url;
  })));
  return p;
}
