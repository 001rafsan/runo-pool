// RUNO Pool: eight-ball on the RUNO table. Pure rules and physics: no screen, no network.
// The table is 2 x 1 units; every shot is simulated here in fixed steps, so the server and every device agree.
// 2 players, or 4 in two teams (seats 0 and 2 against 1 and 3). Solids 1-7, stripes 9-15, the 8 last.
export const R = .024, TW = 2, TH = 1, HEAD = [.5, .5], FOOT = [1.5, .5];
export const POCKETS = [[0, 0], [1, -.012], [2, 0], [0, 1], [1, 1.012], [2, 1]];
const PR = [.062, .052, .062, .062, .052, .062], DT = 1 / 300, EVERY = 6, MAXV = 4.4;
export const group = id => id === 0 ? null : id === 8 ? 8 : id < 8 ? 's' : 't';
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r3 = v => Math.round(v * 1000) / 1000;

function rack(quick, rnd) {
  const ids = quick ? [1, 9, 2, 10, 8, 3, 11, 4, 12] : [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  const rest = ids.filter(i => i !== 8 && i !== 1); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const order = [1, ...rest.slice(0, 3), 8, ...rest.slice(3)], balls = [{ id: 0, x: HEAD[0], y: HEAD[1], in: false }];
  let k = 0; const d = R * 2.02;
  for (let row = 0; row < 5 && k < order.length; row++) for (let i = 0; i <= row && k < order.length; i++) {
    balls.push({ id: order[k++], x: r3(FOOT[0] + row * d * .866), y: r3(FOOT[1] + (i - row / 2) * d), in: false });
  }
  return balls;
}
// Run one shot to rest. Returns the frames to show, the first ball the cue touched, the pocketed balls in order and cushion count.
export function simulate(balls, angle, power) {
  const B = balls.filter(b => !b.in).map(b => ({ ...b, vx: 0, vy: 0 })), cue = B.find(b => b.id === 0);
  const v0 = .35 + Math.max(0, Math.min(1, power)) * (MAXV - .35); cue.vx = Math.cos(angle) * v0; cue.vy = Math.sin(angle) * v0;
  const frames = [], potted = []; let first = null, rails = 0, step = 0;
  const snap = () => frames.push(B.flatMap(b => b.in ? [-1, -1] : [r3(b.x), r3(b.y)]));
  snap();
  while (step++ < 300 * 14) {
    let moving = false;
    for (const b of B) {
      if (b.in) continue; const s = Math.hypot(b.vx, b.vy); if (!s) continue;
      const ns = Math.max(0, s - (.42 + .32 * s) * DT); b.vx *= ns / s; b.vy *= ns / s; if (ns < .004) { b.vx = b.vy = 0; continue; }
      moving = true; b.x += b.vx * DT; b.y += b.vy * DT;
    }
    for (let i = 0; i < B.length; i++) { const a = B[i]; if (a.in) continue;
      for (let j = i + 1; j < B.length; j++) { const c = B[j]; if (c.in) continue;
        const dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4 * R * R || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, rel = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
        const push = (2 * R - d) / 2; a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
        if (rel <= 0) continue; const k = rel * .96;
        a.vx -= k * nx; a.vy -= k * ny; c.vx += k * nx; c.vy += k * ny; moving = true;
        if (first === null && (a.id === 0 || c.id === 0)) first = a.id === 0 ? c.id : a.id;
      } }
    for (const b of B) {
      if (b.in) continue;
      const pi = POCKETS.findIndex(([px, py], i) => Math.hypot(b.x - px, b.y - py) < PR[i]);
      if (pi >= 0 || b.x < -R * 2 || b.x > TW + R * 2 || b.y < -R * 2 || b.y > TH + R * 2) { b.in = true; b.vx = b.vy = 0; potted.push({ id: b.id, pocket: pi >= 0 ? pi : nearest(b) }); continue; }
      const mouthX = b.y < .075 || b.y > TH - .075, mouthY = b.x < .075 || b.x > TW - .075 || Math.abs(b.x - 1) < .06;
      if (!mouthX) { if (b.x < R && b.vx < 0) { b.x = R; b.vx = -b.vx * .78; b.vy *= .94; rails++; } if (b.x > TW - R && b.vx > 0) { b.x = TW - R; b.vx = -b.vx * .78; b.vy *= .94; rails++; } }
      if (!mouthY) { if (b.y < R && b.vy < 0) { b.y = R; b.vy = -b.vy * .78; b.vx *= .94; rails++; } if (b.y > TH - R && b.vy > 0) { b.y = TH - R; b.vy = -b.vy * .78; b.vx *= .94; rails++; } }
    }
    if (step % EVERY === 0) snap();
    if (!moving) break;
  }
  snap();
  return { frames, potted, first, rails, rest: B.map(b => ({ id: b.id, x: r3(b.x), y: r3(b.y), in: b.in })) };
}
const nearest = b => POCKETS.reduce((k, [x, y], i) => Math.hypot(b.x - x, b.y - y) < Math.hypot(b.x - POCKETS[k][0], b.y - POCKETS[k][1]) ? i : k, 0);

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = n === 4 ? 4 : 2;
    Object.assign(this, { n, rnd, rules, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'aim', turn: Math.floor(rnd() * n), shots: 0, broke: false,
      groups: [null, null], balls: rack(rules === 'quick', rnd), last: null, foul: false });
  }
  team(p) { return p % 2; }
  mine(p) { return this.groups[this.team(p)]; }
  left(t) { const g = this.groups[t]; return g ? this.balls.filter(b => !b.in && group(b.id) === g).length : null; }
  onEight(p) { const g = this.mine(p); return !!g && this.left(this.team(p)) === 0; }
  ballsOn(p) { // what this player may hit first
    const g = this.mine(p); if (this.onEight(p)) return [8];
    return this.balls.filter(b => !b.in && b.id !== 0 && (g ? group(b.id) === g : b.id !== 8)).map(b => b.id);
  }
  finish(team) {
    this.phase = 'over'; this.over = true; this.winners = [...Array(this.n).keys()].filter(p => p % 2 === team); this.winner = this.winners[0]; this.turn = this.winner;
    const t2 = 1 - team; this.gained = (this.left(t2) ?? 7) * 10 + 20; this.prize = Math.max(20, this.gained * 2);
  }
  shoot(p, angle, power) {
    if (this.over || p !== this.turn || this.phase !== 'aim' || !Number.isFinite(angle) || !Number.isFinite(power)) return false;
    const allowed = this.ballsOn(p), wasOn8 = this.onEight(p), t = this.team(p), sim = simulate(this.balls, angle, power);
    const pots = sim.potted.map(x => x.id), cueIn = pots.includes(0), eightIn = pots.includes(8), breaking = !this.broke;
    let foul = cueIn || sim.first === null || !allowed.includes(sim.first);
    if (breaking) foul = cueIn; // anything goes on the break but the cue ball in a pocket
    this.balls = this.balls.map(b => sim.rest.find(x => x.id === b.id) || b);
    const res = { a: angle, p: power, frames: sim.frames, ids: this.balls.filter(b => !b.in || pots.includes(b.id)).map(b => b.id), potted: sim.potted, first: sim.first, foul, cueIn, broke: breaking };
    // the frames list the balls that were on the table before the shot, in table order
    res.ids = sim.rest.map(b => b.id);
    this.broke = true; this.shots++;
    if (eightIn) {
      if (breaking) { const e = this.balls.find(b => b.id === 8); Object.assign(e, { in: false, ...this.free(FOOT) }); res.respot = true; }
      else { const won = wasOn8 && !foul; this.finish(won ? t : 1 - t); res.eight = won ? 'win' : 'lose'; this.last = { p, ...res, frames: undefined }; return res; }
    }
    if (cueIn) { const c = this.balls.find(b => b.id === 0); Object.assign(c, { in: false, ...this.free(HEAD) }); }
    const own = pots.filter(id => id !== 0 && id !== 8);
    if (!this.groups[t] && !foul && own.length && !breaking) { const g = group(own[0]); this.groups[t] = g; this.groups[1 - t] = g === 's' ? 't' : 's'; res.claimed = g; }
    const scored = !foul && own.some(id => !this.groups[t] || group(id) === this.groups[t]);
    res.again = scored; this.foul = foul;
    if (!scored) { this.turn = (p + 1) % this.n; if (this.turn === 0) this.round++; }
    this.last = { p, ...res, frames: undefined };
    if (this.shots >= 160) { const a = this.left(0) ?? 7, b = this.left(1) ?? 7; this.finish(a <= b ? 0 : 1); }
    return res;
  }
  free([x, y]) { // nearest open spot along the line
    for (let k = 0; k < 40; k++) { const px = x + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * R * 2.2; if (this.balls.every(b => b.in || Math.hypot(b.x - px, b.y - y) > R * 2.1)) return { x: r3(px), y }; }
    return { x, y };
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : [{ t: 'shot', a: 0, p: .6 }]; }

// ---- aiming help, for bots and for the guide on screen
// shots that send ball id toward a pocket: [{ angle, cut, id, pocket, dist }]
export function lines(g, ids) {
  const cue = g.balls.find(b => b.id === 0), out = [];
  for (const id of ids) { const b = g.balls.find(x => x.id === id); if (!b || b.in) continue;
    POCKETS.forEach(([px, py], k) => {
      const tx = px - b.x, ty = py - b.y, td = Math.hypot(tx, ty), gx = b.x - tx / td * R * 2, gy = b.y - ty / td * R * 2;
      const ax = gx - cue.x, ay = gy - cue.y, ad = Math.hypot(ax, ay); if (ad < R) return;
      const cut = Math.acos(Math.max(-1, Math.min(1, (ax * tx + ay * ty) / (ad * td)))); if (cut > 1.3) return;
      const clear = (x0, y0, x1, y1, skip) => g.balls.every(o => { if (o.in || skip.includes(o.id)) return true; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), t = Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.y - y0) * dy) / (L * L))); return Math.hypot(x0 + dx * t - o.x, y0 + dy * t - o.y) > R * 2; });
      if (!clear(cue.x, cue.y, gx, gy, [0, id]) || !clear(b.x, b.y, px, py, [id])) return;
      out.push({ angle: Math.atan2(ay, ax), cut, id, pocket: k, dist: ad + td });
    }); }
  return out.sort((a, b) => (a.cut * 1.6 + a.dist) - (b.cut * 1.6 + b.dist));
}
export function think(g, rnd = Math.random) {
  if (g.over) return null; const p = g.turn, cue = g.balls.find(b => b.id === 0);
  if (!g.broke) return { t: 'shot', a: Math.atan2(FOOT[1] - cue.y + (rnd() - .5) * .02, FOOT[0] - cue.x), p: .95 };
  const ids = g.ballsOn(p), opts = lines(g, ids).slice(0, 5);
  let best = null, score = -1e9;
  const tryShot = (a, pw) => {
    const s = simulate(g.balls, a, pw), pots = s.potted.map(x => x.id), mine = g.mine(p), on8 = g.onEight(p);
    let v = 0; if (pots.includes(0) || s.first === null || !ids.includes(s.first)) v -= 12;
    if (pots.includes(8)) v += on8 && !pots.includes(0) && ids.includes(s.first) ? 200 : -300;
    v += pots.filter(id => id !== 0 && id !== 8 && (!mine || group(id) === mine)).length * 10 - pots.filter(id => mine && id !== 0 && id !== 8 && group(id) !== mine).length * 4;
    if (v > score) { score = v; best = { t: 'shot', a, p: pw }; }
  };
  for (const o of opts) for (const pw of [.4, .62]) tryShot(o.angle + (rnd() - .5) * .012, pw);
  if (!best || score < 0) { // nothing clean: hit the nearest ball on and hope
    const t = ids.map(id => g.balls.find(b => b.id === id)).sort((a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y))[0];
    if (t) tryShot(Math.atan2(t.y - cue.y, t.x - cue.x) + (rnd() - .5) * .05, .55);
    if (!best) best = { t: 'shot', a: rnd() * Math.PI * 2, p: .5 };
  }
  best.a += (rnd() - .5) * .045; // a steady hand, not a perfect one
  return best;
}
export function applyMove(g, p, a) {
  if (!a || a.t !== 'shot') return false;
  return g.shoot(p, +a.a, +a.p);
}
export function sanitize(m) { if (String(m?.t) !== 'shot') return null; const a = +m.a, p = +m.p; if (!Number.isFinite(a) || !Number.isFinite(p)) return null; return { t: 'shot', a: Math.round(a * 1e5) / 1e5, p: Math.max(.05, Math.min(1, Math.round(p * 1000) / 1000)) }; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return 900 + (res?.frames?.length || 100) * 20 + (res?.potted?.length ? 400 : 0); }
export const GAME = { id: 'pool', min: 2, max: 4, modes: [2, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
