/**
 * Everything in the menu that can be pressed is a drop of glass: light gathers where the hand is, a press sends a ring through
 * it, and at the rim it bends what lies behind. Weak computers get the same shapes without the bending and the blur.
 */
const LIT = '.go, .ghost, .link, .tab, .tab_, .who, .poster, .stop, .slots li, .seg label, .orb';
/** Only this family of browsers can bend what is behind an element. */
const bends = 'userAgentData' in navigator && CSS.supports('backdrop-filter', 'url(#a) blur(1px)');
const NS = 'http://www.w3.org/2000/svg';
let shelf: SVGSVGElement | null = null;

export function glass(root: HTMLElement) {
  const at = (e: PointerEvent) => (e.target as Element | null)?.closest?.<HTMLElement>(LIT) ?? null;
  root.addEventListener('pointermove', (e) => {
    const b = at(e);
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--x', `${(e.clientX - r.left).toFixed(0)}px`);
    b.style.setProperty('--y', `${(e.clientY - r.top).toFixed(0)}px`);
  }, { passive: true });
  root.addEventListener('pointerdown', (e) => {
    const b = at(e);
    if (!b || (b as HTMLButtonElement).disabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = b.getBoundingClientRect(), i = document.createElement('i'), d = Math.max(r.width, r.height) * 2.2;
    i.className = 'wave';
    i.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${d}px;height:${d}px`;
    i.onanimationend = () => i.remove();
    b.append(i);
  });
}

/** Bends the picture behind an element along its rim, as thick glass does. One lens for each size, made once. */
export function lens(el: HTMLElement, radius = 1e3) {
  if (!bends || el.closest('.plain')) return;
  const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight), r = Math.min(radius, w / 2, h / 2), id = `lens-${w}-${h}-${Math.round(r)}`;
  if (w < 20 || h < 20 || w * h > 5e5) return;
  if (!document.getElementById(id)) {
    if (!shelf) { shelf = document.createElementNS(NS, 'svg'); shelf.setAttribute('width', '0'); shelf.setAttribute('height', '0'); shelf.style.position = 'absolute'; document.body.append(shelf); }
    const c = document.createElement('canvas'), g = c.getContext('2d')!, im = g.createImageData((c.width = w), (c.height = h)), rim = Math.min(26, h * 0.42);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // how far inside the rounded outline, and which way out
      const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r), l = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), d = r - l - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0;
      if (qx > 0 && qy > 0) { nx = (qx / (l || 1)) * Math.sign(px); ny = (qy / (l || 1)) * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
      const k = Math.max(0, 1 - Math.max(0, d) / rim), m = k * k * (3 - 2 * k), o = (y * w + x) * 4;
      im.data[o] = 128 - nx * m * 127; im.data[o + 1] = 128 - ny * m * 127; im.data[o + 2] = 128; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const f = document.createElementNS(NS, 'filter');
    f.id = id;
    for (const [k, v] of Object.entries({ x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, String(v));
    f.innerHTML = `<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${Math.round(rim * 2.1)}" xChannelSelector="R" yChannelSelector="G"/>`;
    shelf.append(f);
  }
  el.style.setProperty('backdrop-filter', `url(#${id}) blur(2.5px) saturate(165%) brightness(1.08)`);
}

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
