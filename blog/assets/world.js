// A point agent in rooms that walls separate, together with the two planners of the post.
// The dynamics are exact. In the paper, a trained network predicts them from images.
export const H = 5, STEP = .55, ALPHA = .12, DELTA = .1, ROOM = .9, PAD = .08;
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export class World {
  constructor(x, y, walls) { this.x = x; this.y = y; this.walls = walls; }
  out(p) { return Math.abs(p[0]) > this.x - .13 || Math.abs(p[1]) > this.y - .13; }
  // does the way from p to q touch a wall, where every wall is a rectangle that is widened by pad in all directions
  hit(p, q, pad = PAD) {
    const dx = q[0] - p[0], dy = q[1] - p[1];
    for (const [a, b] of this.walls) {
      const x0 = Math.min(a[0], b[0]) - pad, x1 = Math.max(a[0], b[0]) + pad, y0 = Math.min(a[1], b[1]) - pad, y1 = Math.max(a[1], b[1]) + pad; let s = 0, t = 1;
      if (dx) { const u = (x0 - p[0]) / dx, v = (x1 - p[0]) / dx; s = Math.max(s, Math.min(u, v)); t = Math.min(t, Math.max(u, v)); } else if (p[0] < x0 || p[0] > x1) continue;
      if (dy) { const u = (y0 - p[1]) / dy, v = (y1 - p[1]) / dy; s = Math.max(s, Math.min(u, v)); t = Math.min(t, Math.max(u, v)); } else if (p[1] < y0 || p[1] > y1) continue;
      if (s <= t) return true;
    }
    return false;
  }
  // states that a wall separates look a little less alike
  far(p, q, room = ROOM) { return dist(p, q) + (this.hit(p, q) ? room : 0); }
  // the goal is only reached if no wall lies in between
  at(p, goal, d = STEP / 2) { return dist(p, goal) < d && !this.hit(p, goal); }
  step(p, a) { for (const f of [1, .7, .4]) { const q = [p[0] + f * a[0], p[1] + f * a[1]]; if (!this.out(q) && !this.stop(p, q)) return q; } return p; }
  // walls stop every movement, doors with a direction only those against it
  stop(p, q) { return this.hit(p, q) || this.wrong(p, q); }
  wrong(p, q) { for (const g of this.gates || []) { const i = g.n[0] ? 0 : 1, a = (p[i] - g.at[i]) * g.n[i], b = (q[i] - g.at[i]) * g.n[i]; if (a > 0 && b <= 0) { const t = a / (a - b), c = p[1 - i] + t * (q[1 - i] - p[1 - i]); if (Math.abs(c - g.at[1 - i]) < g.w) return true; } } return false; }
  actions(r, h = H) { let t = 6.283 * r(); return Array.from({ length: h }, () => { t += .55 * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283 * r()); const m = STEP * (.75 + .3 * r()); return [m * Math.cos(t), m * Math.sin(t)]; }); }
  // random rollouts backward from the goal, each step checked with a forward step
  // reversed uses the forward step with the opposite action in place of a learned backward step, without the check
  backward(goal, r, n = 512, h = H, reversed = false) {
    const paths = [], subs = [];
    for (let i = 0; i < n; i++) {
      const path = [goal];
      for (const a of this.actions(r, h)) {
        const p = path[path.length - 1], q = reversed ? this.step(p, [-a[0], -a[1]]) : [p[0] - a[0], p[1] - a[1]];
        if (reversed) { if (dist(p, q) < .05) break; path.push(q); subs.push([q[0], q[1], path.length - 1]); continue; }
        if (this.out(q) || dist(this.step(q, a), p) > DELTA) break;
        path.push(q); subs.push([q[0], q[1], path.length - 1]);
      }
      if (path.length > 1) paths.push(path);
    }
    // thin out subgoals that nearly coincide, keeping the one with fewer steps left
    const cell = new Map(); for (const s of subs) { const k = Math.round(s[0] / .22) + '_' + Math.round(s[1] / .22) + '_' + this.room(s), o = cell.get(k); if (!o || s[2] < o[2]) cell.set(k, s); }
    return { paths, subs: [...cell.values()] };
  }
  // two search trees, one forward from the start and one backward from the goal, extended round by round until they meet
  *trees(start, goal, r, prior, o = {}) {
    const n = o.n ?? 2, A = 8, F = [{ p: start, up: -1, d: 0 }], K = [{ p: goal, up: -1, d: 0 }], near = (T, q) => { let b = 0, v = Infinity; T.forEach((t, i) => { const d = this.far(t.p, q); if (d < v) { v = d; b = i; } }); return [b, v]; };
    const act = () => { const t = 6.283 * r(), m = STEP * (.6 + .45 * r()); return [m * Math.cos(t), m * Math.sin(t)]; };
    const next = (T, p) => { const a = act(); if (T === F) return this.step(p, a); const q = [p[0] - a[0], p[1] - a[1]]; if (this.out(q)) return null; return prior && this.hit(q, p) ? null : q; };
    for (let k = 0; k < (o.rounds ?? 500); k++) {
      for (const [T, O] of [[F, K], [K, F]]) for (let i = 0; i < n; i++) {
        const meet = i < n / 2, aim = O[Math.floor(r() * O.length)].p, u = meet ? near(T, aim)[0] : Math.floor(r() * T.length); let best = null, v = -Infinity;
        for (let j = 0; j < A; j++) { const q = next(T, T[u].p); if (!q) continue; const c = meet ? -this.far(q, aim) : near(T, q)[1]; if (c > v) { v = c; best = q; } }
        if (best && near(T, best)[1] > .24) T.push({ p: best, up: u, d: T[u].d + 1, bad: this.hit(T[u].p, best) });
      }
      let m = null, c = Infinity; F.forEach((f, i) => K.forEach((b, j) => { if (dist(f.p, b.p) < .3 && !this.hit(f.p, b.p) && f.d + b.d < c) { c = f.d + b.d; m = [i, j]; } }));
      let path = null; if (m) { path = []; for (let i = m[0]; i >= 0; i = F[i].up) path.unshift(F[i].p); for (let j = m[1]; j >= 0; j = K[j].up) path.push(K[j].p); }
      yield { F, K, path }; if (path) return;
    }
  }
  // distance to the closest inner wall
  gap(p) { let v = 9; for (const [a, b] of this.walls) { const l = dist(a, b) ** 2, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)); v = Math.min(v, dist(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])])); } return v; }
  room(p) { return Math.floor((p[0] + 3) / 2) + 3 * Math.floor((p[1] + 3) / 2); }
  // one forward search from p, where room is the additional distance between states that a wall separates
  search(p, goal, subs, r, n = 400, room = ROOM) {
    const fan = []; let best = null, cost = Infinity, near = false;
    for (let i = 0; i < n; i++) { const f = [p]; for (const a of this.actions(r)) f.push(this.step(f[f.length - 1], a)); fan.push(f); for (let h = 1; h <= H; h++) if (this.at(f[h], goal)) near = true; }
    for (const f of fan) for (let h = 1; h <= H; h++) {
      let c = this.far(f[h], goal, room), to = null;
      if (subs && !near) for (const s of subs) { const v = Math.hypot(f[h][0] - s[0], f[h][1] - s[1]) + ALPHA * s[2]; if (v < c && (v + room < c || !this.hit(f[h], s))) { c = this.hit(f[h], s) ? v + room : v; to = s; } }
      c += ALPHA * h * .5; if (c < cost) { cost = c; best = { path: f.slice(0, h + 1), to }; }
    }
    return { fan, best: best.path, to: best.to, near };
  }
  // full episode without drawing
  run(start, goal, both, r, steps = 26) {
    let p = start; for (let i = 0; i < steps; i++) { if (this.at(p, goal)) return true; p = this.search(p, goal, both ? this.backward(goal, r, 300).subs : null, r, 200).best[1]; }
    return this.at(p, goal);
  }
}

// nine rooms of size two by two, doors given as [wall between two rooms, offset]
const DOORS = { '0-1': .5, '1-2': -.5, '4-5': .5, '7-8': .5, '6-7': -.5, '0-3': -.5, '3-6': .5, '2-5': .5, '1-4': .5 };
export function maze(d = .42, D0 = DOORS, order = null) {
  const w = [], doors = [], gates = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (const [dc, dr] of [[1, 0], [0, 1]]) {
    if (c + dc > 2 || r + dr > 2) continue;
    const a = r * 3 + c, b = (r + dr) * 3 + c + dc, k = a + '-' + b, cx = 2 * c - 2, cy = 2 * r - 2, o = D0[k];
    const P = t => dc ? [cx + 1, cy + t] : [cx + t, cy + 1];
    if (o === undefined) w.push([P(-1), P(1)]); else { w.push([P(-1), P(o - d)], [P(o + d), P(1)]); doors.push([a, b]); const i = order ? order.indexOf(a) : -1, j = order ? order.indexOf(b) : -1; if (i >= 0 && j >= 0) { const s = (i + 1) % order.length === j ? 1 : -1; gates.push({ at: P(o), n: [dc * s, dr * s], w: d, from: s > 0 ? a : b, to: s > 0 ? b : a }); } }
  }
  const W = new World(3, 3, w); W.doors = doors; if (order) W.gates = gates;
  W.rooms = (from) => { const D = { [from]: 0 }, Q = [from]; while (Q.length) { const x = Q.shift(); for (const [a, b] of doors) for (const [u, v] of [[a, b], [b, a]]) if (u === x && !(v in D) && !gates.some(g => g.from === v && g.to === u)) { D[v] = D[x] + 1; Q.push(v); } } return D; };
  W.center = i => [2 * (i % 3) - 2, 2 * Math.floor(i / 3) - 2];
  return W;
}

// Planning at three time scales. One step of the highest level consists of four short movements of five time steps each.
// The highest level compares random sequences of its steps, and the levels below follow its first step.
export function levels(W, start, goal, subs, r, o = {}) {
  const { n = 300, depth = 6, max = 8, m = .3 } = o, plans = [], track = [start]; let p = start, done = -1;
  for (let k = 0; k < max && done < 0; k++) {
    let best = null, cost = Infinity;
    for (let i = 0; i < n; i++) {
      const f = [p]; let t = 6.283 * r();
      for (let h = 1; h <= depth; h++) {
        const l = m * (.15 + .85 * Math.sqrt(r())), c = (r() - .5) * .9; t += (r() - .5) * 2.4;
        for (let j = 0; j < 4; j++) { t += c / 4; const u = f[f.length - 1], q = [u[0] + l * Math.cos(t), u[1] + l * Math.sin(t)]; f.push(W.out(q) || W.hit(u, q) || W.gap(q) < .17 ? u : q); }
        const e = f[f.length - 1]; let v = W.far(e, goal), to = null;
        if (subs) for (const s of subs) { const w = dist(e, s) + .25 * s[2]; if (w < v && !W.hit(e, s)) { v = w; to = s; } }
        if (v + .05 * h < cost) { cost = v + .05 * h; best = { path: f.slice(), to }; }
      }
    }
    plans.push(best); for (let j = 1; j <= 4; j++) { track.push(best.path[j]); if (done < 0 && W.at(best.path[j], goal, .3)) { done = track.length - 1; break; } } p = track[track.length - 1];
  }
  return { plans, track, done };
}
// predictions of the highest level backward from the goal, thinned out so that each region keeps the state with the fewest steps left
export function levelsBack(W, goal, r, o = {}) {
  const { n = 512, depth = 5, m = .3 } = o, cell = new Map();
  for (let i = 0; i < n; i++) { const f = [goal]; let t = 6.283 * r(), ok = true;
    for (let k = 1; k <= depth && ok; k++) { const l = m * (.4 + .6 * Math.sqrt(r())), c = (r() - .5) * .9; t += (r() - .5) * 2.4; for (let j = 0; j < 4 && ok; j++) { t += c / 4; const u = f[f.length - 1], q = [u[0] + l * Math.cos(t), u[1] + l * Math.sin(t)]; if (W.out(q) || W.hit(u, q) || W.gap(q) < .12) ok = false; else f.push(q); }
      if (ok) { const e = f[f.length - 1], y = Math.round(e[0] / .3) + '_' + Math.round(e[1] / .3) + (e[0] > 0) + (e[1] > 0), z = cell.get(y); if (!z || k < z[2]) cell.set(y, [e[0], e[1], k, f.slice()]); } } }
  return [...cell.values()];
}

// eight rooms form a ring with doors that can be passed in one direction only, while the central room has two ordinary doors
export const ring = () => maze(.42, { '0-1': .45, '1-2': -.45, '2-5': .45, '5-8': -.45, '7-8': .45, '6-7': -.45, '3-6': .45, '0-3': -.45, '1-4': .45, '4-7': -.45 }, [0, 1, 2, 5, 8, 7, 6, 3]);

// Planning at two time scales in the maze. One coarse step covers four actions, and a movement that a wall blocks has no effect.
const coarse = (W, p, r, t) => { const f = [p], l = STEP * (.35 + .65 * Math.sqrt(r())), c = (r() - .5) * 1.6; t.a += (r() - .5) * 2.6; for (let j = 0; j < 4; j++) { t.a += c / 4; const u = f[f.length - 1], q = [u[0] + l * Math.cos(t.a), u[1] + l * Math.sin(t.a)]; f.push(W.out(q) || W.hit(u, q) ? u : q); } return f; };
export function coarseBack(W, goal, r, n = 512, depth = 24) {
  const cell = new Map(); for (let i = 0; i < n; i++) { let p = goal, up = null; const t = { a: 6.283 * r() }; for (let k = 1; k <= depth; k++) { const f = coarse(W, p, r, t), e = f[4]; if (dist(e, p) < .1) { t.a += 2; continue; } const s = [e[0], e[1], k, f, up], y = Math.round(e[0] / .3) + '_' + Math.round(e[1] / .3) + '_' + W.room(e), z = cell.get(y); if (!z || k < z[2]) cell.set(y, s); p = e; up = s; } }
  return [...cell.values()];
}
// the state that the agent should reach after one coarse step, together with the coarse plan
export function upper(W, p, goal, subs, r, n = 300, depth = 6, pen = .06) {
  let best = null, cost = Infinity; const direct = subs && dist(p, goal) < 1.2 && !W.hit(p, goal);
  for (let i = 0; i < n; i++) { const f = [p], t = { a: 6.283 * r() }; for (let h = 1; h <= depth; h++) { f.push(...coarse(W, f[f.length - 1], r, t).slice(1)); const e = f[f.length - 1]; let v = W.far(e, goal), to = null; if (subs && !direct) for (const s of subs) { const w = Math.hypot(e[0] - s[0], e[1] - s[1]) + pen * s[2]; if (w < v && !W.hit(e, s)) { v = w; to = s; } } v += pen * h; if (v < cost) { cost = v; best = { path: f.slice(), to }; } } }
  return best;
}
