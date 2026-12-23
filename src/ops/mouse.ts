/**
 * Turns what the mouse sends into an even movement of the camera.
 *
 * A mouse reports when it likes and pictures come when the screen likes: of two pictures in a row one gets three
 * reports and the next only two, or none. Drawn as they come, a steady hand looks like a jerky one. Here every
 * report keeps its time, so each picture takes just the part of the movement that belongs to its own stretch of
 * time, a few milliseconds back. A light filter then rounds off the steps of a slow hand and leaves a fast one alone.
 * Nothing is lost: when the hand stops, the camera ends up exactly where the counts say.
 */
const N = 256;
export class Mouse {
  /** 0 takes the counts as they are, 1 is the softest. */
  soft = 0.5;
  private t = new Float64Array(N);
  private g = new Float64Array(N);
  private x = new Float64Array(N);
  private y = new Float64Array(N);
  private head = 0;
  private tail = 0;
  /** Up to when the movement has been handed out. */
  private at = 0;
  private last = -1e9;
  /** Milliseconds between two reports of a moving mouse, as they have been lately. */
  gap = 8;
  private tick = 0;
  private sure = 0;
  private dense = 0;
  private late = 0;
  private wait = 10;
  /** Movement that the filter still holds back. */
  private rx = 0;
  private ry = 0;
  private speed = 0;

  /** Forgets everything, as when the mouse is let go. */
  clear() { this.head = this.tail = 0; this.rx = this.ry = this.speed = 0; this.last = -1e9; this.sure = 0; }

  /** One report: when it was made and how far the mouse had moved since the one before. */
  push(t: number, dx: number, dy: number) {
    if (!dx && !dy) return;
    const d = t - this.last, going = d < 40 && this.last > 0;
    let q = t, g = Math.min(this.gap, 16);
    if (going) {
      // the mouse itself is as regular as a clock; what varies is when the computer gets round to noticing
      const k = Math.max(1, Math.round((t - this.tick) / this.gap)), p = this.tick + k * this.gap, e = t - p;
      if (Math.abs(e) < this.gap * 0.8 + 1.5) { q = p + e * 0.10; this.gap = Math.min(24, Math.max(0.12, this.gap + (e / k) * (this.sure < 30 ? 0.12 : 0.012))); this.sure++; }
      else this.sure = Math.min(this.sure, 8);
      q = Math.max(q, this.tick);
      g = q - this.tick;
    }
    this.last = Math.max(this.last, t);
    this.tick = q;
    // a report whose time has already been drawn came too late: next time wait a little longer
    this.late = q - g < this.at && going ? Math.min(8, Math.max(this.late, this.at - (q - g))) : this.late * 0.999;
    if ((this.tail + 1) % N === this.head) { const h = this.head; this.head = (h + 1) % N; this.x[this.head] += this.x[h]; this.y[this.head] += this.y[h]; }
    const i = this.tail;
    this.t[i] = q; this.g[i] = g; this.x[i] = dx; this.y[i] = dy;
    this.tail = (i + 1) % N;
  }

  /** Everything the browser has put together into one event, each report with its own time. */
  feed(e: MouseEvent) {
    const dx = e.movementX, dy = e.movementY;
    if (!dx && !dy) return;
    // the fastest mice send so much that asking for each report would cost more than it gives
    if (this.dense > 0) { this.dense--; return this.push(e.timeStamp, dx, dy); }
    const list = (e as PointerEvent).getCoalescedEvents?.() ?? [], n = list.length;
    if (n > 48) this.dense = 400;
    if (n < 2) return this.push(e.timeStamp, dx, dy);
    let x = 0, y = 0, way = 0;
    for (const q of list) { x += q.movementX; y += q.movementY; way += Math.abs(q.movementX) + Math.abs(q.movementY); }
    // some browsers count the parts in other units than the whole, or among them the jumps back of a hidden cursor
    const all = Math.abs(dx) + Math.abs(dy), good = Math.abs(x - dx) + Math.abs(y - dy) < 2 + 0.02 * all && way < 12 + 2.5 * all;
    for (const q of list) this.push(q.timeStamp, good ? q.movementX : dx / n, good ? q.movementY : dy / n);
  }

  readonly out = { x: 0, y: 0 };
  /** The movement for the picture of this moment, `ms` after the one before. */
  take(now: number, ms: number) {
    const { t, g, x, y, out } = this;
    // just far enough back that the reports of that time have arrived
    this.wait += (Math.min(18, this.gap + 0.8 + this.late) - this.wait) * Math.min(1, ms / (this.sure < 60 ? 150 : 900));
    const end = Math.max(this.at, now - this.wait);
    let sx = 0, sy = 0;
    while (this.head !== this.tail) {
      const i = this.head, t0 = t[i] - g[i];
      if (t0 >= end) break;
      if (t[i] <= end) { sx += x[i]; sy += y[i]; this.head = (i + 1) % N; continue; }
      const k = (end - t0) / g[i];
      sx += x[i] * k; sy += y[i] * k;
      x[i] *= 1 - k; y[i] *= 1 - k;
      g[i] = t[i] - end;
      break;
    }
    this.at = end;
    // rounded off in proportion to how slow the hand is
    const v = Math.hypot(sx, sy) / Math.max(ms, 1);
    this.speed += (v - this.speed) * Math.min(1, ms / 50);
    const tau = this.soft * (7 + 38 / (1 + this.speed * 2.2)), k = tau > 0.5 ? 1 - Math.exp(-ms / tau) : 1;
    this.rx += sx; this.ry += sy;
    out.x = this.rx * k; out.y = this.ry * k;
    if (Math.abs(this.rx - out.x) + Math.abs(this.ry - out.y) < 0.004) { out.x = this.rx; out.y = this.ry; }
    this.rx -= out.x; this.ry -= out.y;
    return out;
  }
}
