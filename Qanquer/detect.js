// Counts jumps and strikes from body landmarks (MediaPipe Pose, 33 points).
// Pure logic: no camera and no page code, so it can be tested on its own.
// Points: 11/12 shoulders, 13/14 elbows, 15/16 wrists, 23/24 hips, 25/26 knees, 27/28 ankles.

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const seen = (lm, ids) => ids.every(i => (lm[i].visibility ?? 1) > 0.5);

export const bodyVisible = lm => !!lm && seen(lm, [11, 12, 23, 24]);
export const wholeBody = lm => !!lm && seen(lm, [11, 12, 23, 24, 27, 28]) &&
  [0, 27, 28].every(i => lm[i].y > 0 && lm[i].y < 1);

// A jump is a quick rise and fall of the torso, measured in torso lengths,
// so the distance to the phone does not matter.
export class JumpCounter {
  constructor() { this.last = -1e9; this.amp = 0.1; this.reset(); }
  reset() { this.s = null; this.up = false; }
  push(lm, t) {
    if (!bodyVisible(lm)) { this.reset(); return false; }
    const sh = mid(lm[11], lm[12]), hip = mid(lm[23], lm[24]);
    const torso = Math.abs(hip.y - sh.y);
    if (torso < 0.03) return false;
    if (this.s === null || t - this.t > 400) {
      this.torso = torso; this.y0 = (sh.y + hip.y) / 2;
      this.s = this.lo = this.hi = 0; this.loT = this.hiT = this.t = t; this.up = false;
      return false;
    }
    const dt = t - this.t; this.t = t;
    this.torso += (torso - this.torso) * Math.min(1, dt / 1500);
    const raw = (this.y0 - (sh.y + hip.y) / 2) / this.torso;
    this.s += (raw - this.s) * (1 - Math.exp(-dt / 35));
    this.amp = Math.max(0.06, this.amp * Math.exp(-dt / 3000));
    const need = Math.max(0.045, this.amp * 0.4), s = this.s;
    if (this.up) {
      if (s > this.hi) { this.hi = s; this.hiT = t; }
      else if (s < this.hi - need) {
        const rise = this.hi - this.lo, time = this.hiT - this.loT;
        this.up = false; this.lo = s; this.loT = t;
        if (rise < 1 && time < 500 && this.hiT - this.last > 180) {
          this.amp = Math.max(this.amp, Math.min(rise, 0.5));
          this.last = this.hiT;
          return true;
        }
      }
    } else if (s <= this.lo + 0.01) { this.lo = Math.min(this.lo, s); this.loT = t; }
    else if (s > this.lo + need) { this.up = true; this.hi = s; this.hiT = t; }
    return false;
  }
}

const sub = (a, b) => [a.x - b.x, a.y - b.y, a.z - b.z];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(...a);
const minus = (a, b) => a.map((v, i) => v - b[i]);

// Strikes use the 3D landmarks (metres). A strike is a fast hand movement away from guard;
// its direction and the elbow angle decide the type. Kicks are a foot raised above the other knee.
export class StrikeCounter {
  constructor(stance = 'orthodox') { this.lead = stance === 'southpaw' ? 'right' : 'left'; this.reset(); }
  reset() { this.arm = { left: null, right: null }; this.leg = { left: false, right: false }; }
  push(world, t) {
    const out = [];
    for (const [side, s, e, w, os] of [['left', 11, 13, 15, 12], ['right', 12, 14, 16, 11]]) {
      if ((world[w].visibility ?? 1) < 0.4 || (world[e].visibility ?? 1) < 0.3) { this.arm[side] = null; continue; }
      const type = this.hand(side, world[s], world[e], world[w], world[os], t);
      if (type) out.push({ t, side, type });
    }
    for (const [side, ankle, knee, other] of [['left', 27, 25, 26], ['right', 28, 26, 25]]) {
      if ((world[ankle].visibility ?? 1) < 0.5 || (world[other].visibility ?? 1) < 0.5) continue;
      const height = world[other].y - world[ankle].y; // y grows downwards
      if (!this.leg[side] && height > 0.05) { this.leg[side] = true; out.push({ t, side, type: 'kick' }); }
      else if (this.leg[side] && height < -0.15) this.leg[side] = false;
    }
    return out;
  }
  hand(side, sh, el, wr, other, t) {
    const p = sub(wr, sh);
    let a = this.arm[side];
    if (!a || t - a.t > 250) { this.arm[side] = { t, p, v: [0, 0, 0], on: false, last: -1e9, reach: 0.5 }; return null; }
    const dt = (t - a.t) / 1000;
    if (dt <= 0) return null;
    const k = 1 - Math.exp(-dt / 0.03);
    const q = a.p.map((x, i) => x + (p[i] - x) * k);
    const v = minus(q, a.p).map(x => x / dt);
    const speed = len(v);
    const upper = sub(sh, el), fore = sub(wr, el);
    a.reach += (len(upper) + len(fore) - a.reach) * 0.05;
    const angle = Math.acos(Math.max(-1, Math.min(1, dot(upper, fore) / (len(upper) * len(fore) || 1)))) * 180 / Math.PI;
    a.t = t; const prev = a.p; a.p = q; a.v = v;
    if (!a.on) {
      if (speed > 1.3) Object.assign(a, { on: true, from: prev, peak: speed, start: t, raw: p, angle });
      return null;
    }
    a.peak = Math.max(a.peak, speed);
    const move = minus(q, a.from);
    // Remember the furthest point: slow phones see only two or three frames of a jab.
    if (len(minus(p, a.from)) > len(minus(a.raw, a.from))) { a.raw = p; a.angle = angle; }
    const ended = speed < a.peak * 0.45 || dot(v, move) < 0;
    if (!ended && t - a.start < 500) return null;
    a.on = false;
    const type = this.classify(side, a, minus(a.raw, a.from), a.raw, a.angle, sh, other);
    if (!type || t - a.last < 160) return null;
    a.last = t;
    return type;
  }
  classify(side, a, d, end, angle, sh, other) {
    const dist = len(d);
    if (dist < 0.15 || a.peak < 1.6) return null;
    if (a.from[1] > 0.35) return null;                       // hand came up from the waist: raising the guard
    const grow = (len(end) - len(a.from)) / a.reach;
    const inward = sub(other, sh), w = len(inward) || 1;
    const across = dot(d, inward) / w;
    if (grow > 0.18 && angle > 135 && end[1] < 0.35) return side === this.lead ? 'jab' : 'cross';
    if (-d[1] > dist * 0.65 && angle < 135) return 'uppercut';
    if (across > dist * 0.55 && angle < 150) return 'hook';
    return null;                                              // pulling the hand back
  }
}

// Splits hits into runs, so rest is not counted as training time.
export function stats(times, pauses, elapsed, gap = 1200) {
  const runs = [];
  let misses = 0;
  times.forEach((t, i) => {
    const prev = times[i - 1], r = runs.at(-1);
    const paused = i && pauses.some(p => p >= prev && p <= t);
    if (i && t - prev <= gap && !paused) { r.to = t; r.n++; }
    else {
      if (i && !paused && t - prev <= 5000 && r.n >= 3) misses++;
      runs.push({ from: t, to: t, n: 1 });
    }
  });
  const time = r => r.n > 1 ? (r.to - r.from) * r.n / (r.n - 1) : 400;
  const active = Math.min(elapsed, runs.reduce((s, r) => s + time(r), 0));
  const pace = active ? times.length / active * 60000 : 0;
  let top = 0;
  for (const r of runs) {
    const list = times.filter(t => t >= r.from && t <= r.to);
    for (let i = 0, j = 0; j < list.length; j++) {
      while (list[j] - list[i] > 5000) i++;
      if (list[j] - list[i] >= 3000) top = Math.max(top, (j - i) / (list[j] - list[i]) * 60000);
    }
  }
  return { runs, misses, active, pace, top: Math.max(top, pace), run: Math.max(0, ...runs.map(r => r.n)) };
}

export function paceNow(times, now) {
  const list = times.filter(t => t > now - 5000);
  return list.length > 1 && now - list.at(-1) < 1500 ? (list.length - 1) / (list.at(-1) - list[0]) * 60000 : 0;
}

// Two or more strikes less than 0.9 s apart make a combo.
export function combos(strikes) {
  const groups = [];
  strikes.forEach((s, i) => { if (i && s.t - strikes[i - 1].t < 900) groups.at(-1).push(s); else groups.push([s]); });
  const list = groups.filter(g => g.length > 1);
  return { count: list.length, longest: Math.max(0, ...list.map(g => g.length)) };
}
