import { Stage, C, $, bars, choose, say, wait, clamp, rndSeed, mat, phone, calm, THREE } from '../assets/lab.js';
import { World, maze, rng, dist, STEP, levels, levelsBack, ring, coarseBack, upper } from '../assets/world.js';
const P = (p, y = .12) => [p[0], y, -p[1]], deg = a => a * Math.PI / 180;

/* ---------- Figure 1, encoder and predictor ---------- */
{
  const R = new World(1, 1, []), st = new Stage('f1', { eye: [0, 13.6, 6.2], look: [0, .3, -.45], fov: 18.8, ratio: 2.7, narrow: 1.8, turn: .35, span: 8 });
  const W = [[.9, .2, -.5], [-.4, .8, .1], [.5, .6, .4], [-.7, .3, -.2], [.2, -.9, .3], [.8, -.5, 0]], num = p => W.map(w => .18 + .42 * (1 + Math.tanh(1.3 * (w[0] * p[0] + w[1] * p[1]) + w[2])));
  const room = (x, ghost) => { const g = st.group([x, 0, 0]); st.box(2.2, .1, 2.2, C.floor, [0, .05, 0], { to: g }); for (const [w, d, a, b] of [[2.2, .1, 0, -1.05], [2.2, .1, 0, 1.05], [.1, 2.2, -1.05, 0], [.1, 2.2, 1.05, 0]]) st.box(w, .3, d, C.wall, [a, .2, b], { to: g, r: .03 }); const b = st.ball(.15, C.orange, [0, .26, 0], { to: g, glow: .15, alpha: ghost ? .75 : 1 }); return { g, b }; };
  const stack = (x, c) => { const g = st.group([x, 0, 0]); st.box(1.02, .08, .72, C.white, [0, .04, 0], { to: g }); return W.map((_, i) => { const m = st.box(.24, 1, .24, c, [(i % 3 - 1) * .3, .5, i < 3 ? -.16 : .16], { to: g, r: .04 }); return m; }); };
  const A = room(-4.9), S0 = stack(-1.75, C.blue), S1 = stack(2.05, C.orange), B = room(4.9, true);
  const box = (x, t) => { st.box(.95, .95, .95, C.white, [x, .5, 0], { r: .16 }); st.label(t, phone ? [x, 0, 1.1] : [x, .56, .5], phone ? '' : 'tag'); }; box(-3.05, 'encoder'); box(.2, 'predictor');
  for (const [a, b] of [[-3.75, -3.55], [-2.55, -2.32], [-1.16, -.34], [.74, 1.42], [2.66, 3.72]]) st.arrow([a, .45, 0], [b, .45, 0], C.dim, { r: .03 });
  st.label('image', [-4.9, .3, -1.5], 'big'); st.label('state', [-1.75, .3, -1.5], 'big b'); st.label('predicted<span class="w"> state</span>', [2.05, .3, -1.5], 'big o'); st.label('<span class="w">predicted </span>position', [4.9, .3, -1.5], 'big');
  let dial = null, seq = [], trail = st.group([4.9, 0, 0]); const start = [-.45, -.4]; const hs = (L, v) => L.forEach((m, i) => { m.scale.y = v[i]; m.position.y = .08 + v[i] / 2; });
  st.label('action', [.2, .3, -2.35], 'o'); st.arrow([.2, .45, -1.12], [.2, .45, -.56], C.dim, { r: .03 });
  const pos = n => { let p = start; for (const a of seq.slice(0, n)) p = R.step(p, a); return p; };
  const act = () => { const t = deg(+$('#ang').value); return [.42 * Math.cos(t), .42 * Math.sin(t)]; };
  let shown = null;
  const draw = async anim => {
    seq[seq.length - 1] = act(); const a = seq[seq.length - 1], p = pos(seq.length - 1), q = pos(seq.length);
    if (dial) st.scene.remove(dial); dial = st.arrow([.2 - a[0], .45, -1.65 + a[1]], [.2 + a[0], .45, -1.65 - a[1]], C.orange, { r: .05 }); $('#angv').textContent = $('#ang').value + '°';
    A.b.position.set(start[0], .26, -start[1]); st.clear(trail); for (let i = 0; i < seq.length; i++) { const u = pos(i), v = pos(i + 1); if (dist(u, v) > .02) st.tube([[u[0], .2, -u[1]], [v[0], .2, -v[1]]], .025, C.orange, { to: trail }); st.ball(.06, i ? C.orangeF : C.ink, [u[0], .2, -u[1]], { to: trail }); }
    const from = shown || num(p), to = num(q); hs(S0, num(p)); B.b.position.set(q[0], .26, -q[1]); shown = to;
    say('s1', seq.length === 1 ? 'The predictor estimates the state after <b>one action</b>.' : `The predicted state has been used as the input again, so that it now describes the outcome of <b>${seq.length} actions</b>.`);
    if (anim) await st.tween(500, t => hs(S1, to.map((v, i) => from[i] + (v - from[i]) * t))); else hs(S1, to);
  };
  seq = [act()]; draw(); $('#ang').oninput = () => draw(); $('#more').onclick = () => { if (seq.length < 8) { seq.push(act()); draw(true); } $('#more').disabled = seq.length >= 8; }; $('#less').onclick = () => { seq = [act()]; $('#more').disabled = false; draw(true); };
}

/* ---------- the maze of Figures 2, 3 and 5 ---------- */
function mazeStage(id, o = {}) {
  const W = o.world || maze(), st = new Stage(id, { eye: [0, 9.4, 6.2], look: [0, 0, .1], fov: 30, ratio: 1.75, narrow: 1.25, tight: .76, turn: .5, span: 6, ...o }), tiles = [];
  for (let i = 0; i < 9; i++) { const c = W.center(i); tiles.push(st.box(1.98, .1, 1.98, C.floor, [c[0], -.05, -c[1]], { r: .02 })); }
  const wall = (a, b) => { const l = dist(a, b), m = st.box(l + .1, .36, .1, C.wall, [(a[0] + b[0]) / 2, .18, -(a[1] + b[1]) / 2], { r: .03 }); m.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); };
  W.walls.forEach(w => wall(...w)); [[[-3, -3], [3, -3]], [[3, -3], [3, 3]], [[3, 3], [-3, 3]], [[-3, 3], [-3, -3]]].forEach(w => wall(...w));
  const S = { W, st, tiles, start: [.1, -2.5], goal: [-1.6, 2.1] };
  S.agent = st.ball(.17, C.orange, P(S.start, .19), { glow: .15 }); S.star = st.star(.27, C.green, P(S.goal, .06)); st.solid(S.agent, .17); st.solid(S.star, .24); S.la = st.label('agent', S.agent, 'tag sm o').by(.18, -1); S.lg = st.label('goal', S.star, 'tag sm g').by(.24, -1);
  const ok = p => { const q = [clamp(p.x, -2.8, 2.8), clamp(-p.z, -2.8, 2.8)]; for (const i of [0, 1]) for (const w of [-1, 1]) if (Math.abs(q[i] - w) < .17) q[i] = w + (q[i] < w ? -.17 : .17); return q; };
  const place = () => { S.la.show(true); S.agent.position.set(...P(S.start, .19)); S.star.position.set(...P(S.goal, .06)); st.dirty(); };
  const grab = (m, k, r) => { const big = st.ball(r, C.white, null, { alpha: .001, to: m }); big.castShadow = big.receiveShadow = false; st.drag(m, .15, p => { S.moved?.(); S[k] = ok(p); place(); S.change?.(); }, () => S.dropped?.()); };
  grab(S.agent, 'start', .32); grab(S.star, 'goal', .34); S.place = place;
  S.random = (near) => { for (let i = 0; i < 200; i++) { const p = [(Math.random() * 2 - 1) * 2.6, (Math.random() * 2 - 1) * 2.6]; if ([0, 1].every(i => Math.abs(Math.abs(p[i]) - 1) > .25) && W.room(p) !== W.room(S.start) && (!near || W.rooms(W.room(S.start))[W.room(p)] <= near)) { S.goal = p; break; } } place(); };
  return S;
}
function planner(id, sid, both) {
  const S = mazeStage(id), { st, W } = S, fan = st.many('tube', 2200, .011, C.orangeF, { alpha: .9 }), back = st.many('tube', 2400, .011, C.purpleF, { alpha: .9 }), dots = st.many('dot', 700, .036, C.purple), path = st.group(), trail = st.group(); let job = 0, mode = 'fwd', B = null, tags = [];
  const R = { S, get mode() { return mode; } }, seg = (F, y) => F.flatMap(f => f.slice(1).map((q, i) => [P(f[i], y), P(q, y)]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[2] - b[2]) > .01));
  const paint = c => S.tiles.forEach((t, i) => t.material = c ? c[i] : S.tiles0[i]); S.tiles0 = S.tiles.map(t => t.material);
  const wipe = () => { tags.forEach(t => t.off()); tags = []; paint(); }; const rooms = () => W.rooms(W.room(S.start))[W.room(S.goal)];
  const far = () => { const n = rooms(); return n === 0 ? 'in the same room as the agent' : n === 1 ? 'one room away' : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven'][n]} rooms away`; };
  const show = (p, r) => { const s = W.search(p, S.goal, mode === 'both' ? B.subs : null, r); fan.set(seg(s.fan.slice(0, 90), .1)); st.clear(path); if (dist(s.best[0], s.best[s.best.length - 1]) > .03) st.tube(s.best.filter((q, i, a) => !i || dist(q, a[i - 1]) > .02).map(q => P(q, .17)), .035, C.orange, { to: path, glow: .15 }); return s; };
  const grow = async () => { const r = rng(rndSeed()); B = W.backward(S.goal, r); if (mode !== 'both') { back.set([]); dots.set([]); return; } const Q = B.paths.filter(p => p.length > 3).slice(0, 330), own = job; for (let k = 1; k <= 5; k++) { if (own !== job) return; back.set(seg(Q.map(q => q.slice(0, k + 1)), .08)); dots.set(B.subs.filter(s => s[2] <= k).map(s => P(s, .1))); await wait(R.quick ? 0 : 130); } };
  const idle = async q => { job++; R.quick = q; wipe(); st.clear(trail); S.place(); R.done?.(); const own = job; await grow(); if (own !== job) return; show(S.start, rng(rndSeed())); say(sid, `The goal is <b>${far()}</b>. ` + (mode === 'both' ? 'The purple states show from where it can be reached.' : 'The orange lines show the predicted sequences.')); };
  S.moved = () => { job++; wipe(); st.clear(trail); st.clear(path); fan.set([]); back.set([]); dots.set([]); }; S.dropped = () => idle();
  R.set = m => { mode = m; idle(); };
  R.run = async () => {
    await idle(true); const own = job; R.busy?.(); const r = rng(rndSeed()); let p = S.start; const past = [p];
    for (let i = 0; i < 30; i++) {
      if (mode === 'both') { B = W.backward(S.goal, r); }
      const s = show(p, r), q = s.best[1]; await wait(i < 2 ? 420 : 120); if (own !== job) return;
      if (dist(p, q) > .01) st.tube([P(p, .15), P(q, .15)], .04, C.ink, { to: trail }); const a = p; p = q; past.push(p);
      await st.tween(i < 2 ? 330 : 170, t => S.agent.position.set(...P([a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t], .19))); if (own !== job) return;
      if (W.at(p, S.goal, STEP / 2 + .05)) { if (dist(p, S.goal) > .02) st.tube([P(p, .15), P(S.goal, .15)], .04, C.ink, { to: trail }); S.la.show(false); fan.set([]); st.clear(path); say(sid, `The agent <b>reaches the goal</b> after ${past.length} actions.`); R.done?.(); return; }
      const L = past.slice(-8); if (L.length > 7 && L.every(u => dist(u, p) < .8)) break;
    }
    fan.set([]); st.clear(path); R.done?.(); say(sid, mode === 'both' ? `The agent <b>does not reach the goal</b>, because the purple states do not extend close enough to its position.` : `The agent <b>does not reach the goal</b>. It stays where the direct distance to the goal is small, although the path from there is long.`);
  };
  R.all = async () => {
    job++; const own = job; S.place(); wipe(); st.clear(trail); st.clear(path); fan.set([]); back.set([]); dots.set([]); R.busy?.(); const from = W.room(S.start), D = W.rooms(from), order = [...Array(9).keys()].sort((a, b) => D[a] - D[b]), M = S.tiles0.slice(); let sum = 0, wide = 0;
    for (const i of order) { let k = 0; say(sid, `Goals in the rooms at a distance of ${D[i]} are being tested.`); for (let j = 0; j < 4; j++) { const r = rng(rndSeed()), c = W.center(i), g = [c[0] + (r() - .5) * 1.1, c[1] + (r() - .5) * 1.1]; k += W.run(S.start, g, mode === 'both', r) ? 1 : 0; await new Promise(f => setTimeout(f, 0)); if (own !== job) return; } sum += k; if (D[i] > 2) wide += k; const m = st.box(.1, .1, .1, k === 4 ? C.greenF : k ? C.goldF : C.redF, [0, -9, 0]); M[i] = m.material; st.scene.remove(m); paint(M); const c = W.center(i), o = i === from ? S.start : i === W.room(S.goal) ? S.goal : null, e = o ? [o[0] > c[0] ? -.5 : .5, o[1] > c[1] ? -.5 : .5] : [0, 0]; tags.push(st.label(`${k} of 4`, [c[0] + e[0], .1, -c[1] - e[1] + (o ? 0 : .1)], 'tag ' + (k === 4 ? 'g' : k ? 'y' : 'r'))); }
    R.done?.(); say(sid, `With ${mode === 'both' ? '<b>both directions</b>' : '<b>forward predictions only</b>'}, the planner reaches ${sum} of 36 goals from this position.` + (order.some(i => D[i] > 2) ? ` Among the goals that are at least three rooms away, it reaches <b>${wide} of ${4 * order.filter(i => D[i] > 2).length}</b>.` : ''));
  };
  st.o.ready = () => idle(); mode = both || 'fwd'; return R;
}
/* ---------- opening animation, both directions grow until they meet ---------- */
{
  const S = mazeStage('f0', { eye: [0, 9.2, 6.6], ratio: 2.25, turn: .4 }), { st, W } = S, K = 10, N = 240, EX = [[[.1, -2.5], [-1.6, 2.1]], [[-2.1, -2.1], [.3, .3]], [[2.2, -2.3], [-2.2, -.3]]];
  const mk = (c, n, r) => st.many('tube', n, r, c, { alpha: .9 }), lf = mk(C.orangeF, N * K, .0125), lb = mk(C.purpleF, N * K, .0125), tf = mk(C.orange, N, .016), tb = mk(C.purple, N, .016), dots = st.many('dot', 900, .034, C.purple), path = st.group(), trail = st.group();
  const ring = st.add(new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 10, 48), new THREE.MeshStandardMaterial({ color: C.ink }))); ring.rotation.x = Math.PI / 2; ring.visible = false; let job = 0, on = true, turn = 0;
  const wipe = () => { [lf, lb, tf, tb, dots].forEach(m => m.set([])); st.clear(path); st.clear(trail); ring.visible = false; S.la.show(true); }, seg = (a, b, y) => [P(a, y), P(b, y)];
  // forward and backward sequences together with the shortest connection between them
  const plan = () => { for (let t = 0; t < 6; t++) { const r = rng(rndSeed()), F = [], B = W.backward(S.goal, r, 700, K).paths; for (let i = 0; i < N; i++) { const f = [S.start]; for (const a of W.actions(r, K)) f.push(W.step(f[f.length - 1], a)); F.push(f); }
      let m = null, c = 1e9; for (const f of F) for (const b of B) for (let i = 0; i < f.length; i++) for (let j = 0; j < b.length; j++) { const e = Math.max(i, j) * 2 + i + j; if (e < c && Math.abs(f[i][0] - b[j][0]) < .16 && Math.abs(f[i][1] - b[j][1]) < .16 && !W.hit(f[i], b[j])) { c = e; m = { f, b, i, j }; } }
      if (m) { const L = [...m.f.slice(0, m.i + 1), ...m.b.slice(0, m.j + 1).reverse()], V = B.sort((x, y) => y.length - x.length).slice(0, N - 1); return { F, B: [m.b, ...V], k: Math.max(m.i, m.j, 1), at: m.f[m.i], L: L.filter((q, i) => !i || dist(q, L[i - 1]) > .02) }; } } return null; };
  const live = async own => { while (own === job && (!on || !st.seen || document.hidden)) await new Promise(r => setTimeout(r, 200)); return own === job; };
  const grow = (D, u) => { const k = Math.floor(u), t = u - k; for (const [A, done, tip] of [[D.F, lf, tf], [D.B, lb, tb]]) { if (D.k0 !== k) done.set(A.flatMap(f => f.slice(1, k + 1).map((q, i) => dist(f[i], q) > .02 ? seg(f[i], q, .09) : null).filter(Boolean))); tip.set(t ? A.filter(f => f[k + 1] && dist(f[k], f[k + 1]) > .02).map(f => seg(f[k], [f[k][0] + (f[k + 1][0] - f[k][0]) * t, f[k][1] + (f[k + 1][1] - f[k][1]) * t], .1)) : []); } if (D.k0 !== k) dots.set(D.B.flatMap(b => b.slice(1, k + 1)).filter((_, i) => i % 2 === 0).map(q => P(q, .11))); D.k0 = k; };
  const line = (L, y, r, c, g) => { if (L.length > 1) st.tube(L.map(q => P(q, y)), r, c, { to: g, glow: .1, n: 150 }); };
  const show = async own => {
    wipe(); S.place(); const D = plan(); if (!D) { say('s0', 'The predictions do not meet, because the goal is too far away.'); await new Promise(r => setTimeout(r, 3500)); return own === job; }
    say('s0', 'The same model predicts <b>forward</b> from the agent and <b>backward</b> from the goal.');
    if (calm) { grow(D, D.k); line(D.L, .18, .045, C.ink, path); return false; }
    await st.tween(700, () => {}); for (let k = 0; k < D.k; k++) { if (!await live(own)) return false; await st.tween(430, t => { if (own === job) grow(D, k + t); }, t => t); } if (!await live(own)) return false;
    say('s0', 'The predictions <b>meet</b>, which yields a path from the agent to the goal.'); ring.position.set(...P(D.at, .2)); ring.visible = true; await st.tween(450, t => ring.scale.setScalar(2.4 - 1.4 * t)); line(D.L, .17, .042, C.ink, path); await st.tween(900, () => {}); if (!await live(own)) return false; ring.visible = false;
    say('s0', 'The agent can now <b>follow this path</b>, although no forward prediction had reached the goal.'); tf.set([]); tb.set([]); S.la.show(false);
    for (let i = 1; i < D.L.length; i++) { const a = D.L[i - 1], q = D.L[i]; await st.tween(60 + 260 * dist(a, q), t => { if (own === job) S.agent.position.set(...P([a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t], .19)); }, t => t); if (!await live(own)) return false; } S.la.show(false);
    await st.tween(1900, () => {}); return own === job;
  };
  const play = async () => { const own = ++job; while (await live(own)) { [S.start, S.goal] = EX[turn++ % EX.length].map(p => [...p]); if (!await show(own)) return; } };
  S.moved = () => { job++; wipe(); }; S.dropped = async () => { const own = ++job; while (await live(own)) { const a = [...S.start], b = [...S.goal]; if (!await show(own)) return; S.start = a; S.goal = b; } };
  if (calm) $('#play0').remove(); else $('#play0').onclick = e => { on = !on; e.target.textContent = on ? 'Pause' : 'Play'; }; st.o.ready = play;
}
{ const F = planner('f2', 's2'); $('#run2').onclick = () => F.run(); $('#new2').onclick = () => { F.S.random(); F.S.dropped(); }; }
{ const F = planner('f5', 's5', 'both'); let init = true; choose('mode5', m => { if (init) { init = false; return; } F.set(m); }, 'both'); $('#run5').onclick = () => F.run(); $('#new5').onclick = () => { F.S.random(); F.S.dropped(); }; $('#all5').onclick = () => F.all(); }

/* ---------- Figure 3, distance and path length ---------- */
{
  const S = mazeStage('f3'), { st, W } = S, g = st.group(), N = 61, xy = i => [-2.9 + 5.8 * (i % N) / (N - 1), -2.9 + 5.8 * Math.floor(i / N) / (N - 1)], id = p => Math.round((p[0] + 2.9) / 5.8 * (N - 1)) + N * Math.round((p[1] + 2.9) / 5.8 * (N - 1)); S.start = [.55, .55]; S.goal = [-1.45, .4]; S.place();
  const clear = (a, b) => !W.hit(a, b, .11) && !W.out(a) && !W.out(b); const l1 = st.label('', [0, 0, 0], 'tag r'), l2 = st.label('', [0, 0, 0], 'tag b');
  const route = () => { const D = new Float64Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), a = id(S.start), b = id(S.goal), Q = [[0, a]]; D[a] = 0; const J = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; while (Q.length) { let k = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[k][0]) k = i; const [d, u] = Q[k]; Q[k] = Q[Q.length - 1]; Q.pop(); if (u === b) break; if (d > D[u]) continue; for (const [x, y] of J) { const c = u % N + x, r = Math.floor(u / N) + y; if (c < 0 || r < 0 || c >= N || r >= N) continue; const v = r * N + c, e = d + Math.hypot(x, y); if (e < D[v] && !W.hit(xy(u), xy(v), .11)) { D[v] = e; from[v] = u; Q.push([e, v]); } } } let L = [S.goal], u = from[b]; while (u >= 0 && u !== a) { L.push(xy(u)); u = from[u]; } L.push(S.start); const O = [L[0]]; let i = 0; while (i < L.length - 1) { let j = L.length - 1; while (j > i + 1 && !clear(L[i], L[j])) j--; O.push(L[j]); i = j; } return O; };
  const draw = () => { st.clear(g); const a = S.start, b = S.goal, d = dist(a, b), L = route(), len = L.slice(1).reduce((s, p, i) => s + dist(p, L[i]), 0); if (d > .1) { const n = Math.max(2, Math.round(d / .22)); for (let i = 0; i < n; i++) { const f = t => P([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], .5); st.tube([f((i + .15) / n), f((i + .75) / n)], .028, C.red, { to: g, n: 2 }); } } st.tube(L.map(p => P(p, .1)), .045, C.blue, { to: g, glow: .15, n: 90 });
    l1.set(`distance ${d.toFixed(1)}`).by(.08, 1).move([(a[0] + b[0]) / 2, .5, -(a[1] + b[1]) / 2]); let h = len / 2, m = L[0]; for (let i = 1; i < L.length; i++) { const e = dist(L[i], L[i - 1]); if (h <= e) { const t = h / e; m = [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t]; break; } h -= e; } l2.set(`path ${len.toFixed(1)}`).move(P(m, .15)); const same = len / d < 1.15; l2.show(!same);
    say('s3', same ? 'No wall lies in between, so that distance and path length agree.' : `The path is <b>${(len / d).toFixed(1)} times</b> as long as the direct distance, although the planner only considers the latter.`); };
  S.change = draw; draw();
}

/* ---------- Figure 4, one backward step and its check ---------- */
{
  const wall = [[0, -1.6], [0, .25]], W = new World(3, 1.6, [wall]), st = new Stage('f4', { eye: [0, 6.2, 5.2], look: [0, 0, .1], fov: 27, ratio: 2.2, narrow: 1.55, tight: .88, turn: .45, span: 6 });
  st.box(6.1, .1, 3.3, C.floor, [0, -.05, 0], { r: .02 }); for (const [w, d, x, z] of [[6.2, .1, 0, -1.65], [6.2, .1, 0, 1.65], [.1, 3.3, -3.05, 0], [.1, 3.3, 3.05, 0]]) st.box(w, .36, d, C.wall, [x, .18, z], { r: .03 }); st.box(.1, .36, 1.85, C.wall, [0, .18, .675], { r: .03 });
  const s = [.75, -.35]; const star = st.solid(st.star(.24, C.green, P(s, .06)), .4); const gl = st.label('goal', star, 'g').by(.42, 1); const ring = st.add(new THREE.Mesh(new THREE.TorusGeometry(.42, .022, 10, 60), new THREE.MeshStandardMaterial({ color: C.green })), P(s, .05)); ring.rotation.x = Math.PI / 2;
  st.label('1. backward prediction', [phone ? -1.35 : -1.05, .36, -2.1], 'p'); st.label('2. forward check', [phone ? 1.45 : 1.05, .36, -2.1], 'o');
  const g = st.group(), l3 = st.label('', [0, 0, 0], 'tag');
  const keepOff = (a, b, bend, side) => { for (let i = 1; i < 12; i++) { const t = i / 12, h = 2 * t * (1 - t); st.solid(st.group([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + bend * h, a[2] + (b[2] - a[2]) * t + side * h], g), .06); } };
  const draw = () => {
    const t = deg(+$('#ang4').value), a = [1.35 * Math.cos(t), 1.35 * Math.sin(t)], q = [s[0] - a[0], s[1] - a[1]]; $('#ang4v').textContent = $('#ang4').value + '°'; st.clear(g); const out = W.out(q), end = out ? null : W.step(q, a), ok = !out && dist(end, s) < .42;
    st.arrow(P(s, .2), P(q, .2), C.purple, { to: g, bend: .75, r: .032 }); keepOff(P(s, .2), P(q, .2), .75, 0); st.solid(st.ball(.13, C.purple, P(q, .16), { to: g, glow: .15 }), .13); gl.by(.42, Math.abs(a[0]) < .85 && q[1] < s[1] ? -1 : 1);
    if (end) { const w = [end[0] + (ok ? .07 : 0), end[1] - (ok ? .09 : 0)]; if (dist(q, w) > .06) { st.arrow(P(q, .14), P(w, .14), C.orange, { to: g, bend: .12, side: ok ? .5 : .18, r: .032 }); keepOff(P(q, .14), P(w, .14), .12, ok ? .5 : .18); } st.ball(.09, C.orange, P(w, .14), { to: g, glow: .15 }); }
    l3.show(!phone).set(ok ? 'kept' : 'discarded').cls('tag ' + (ok ? 'g' : 'r')).by(.13, q[1] > s[1] ? -1 : 1).move(P(q, .16)); ring.material.color.set(ok ? C.green : C.red); st.dirty();
    say('s4', out ? 'The backward step ends <b>outside the room</b>, so that the position is discarded.' : ok ? 'The forward prediction returns to the goal, so that the new position is <b>kept</b>.' : 'The forward prediction is stopped by the wall and does not return to the goal, so that the new position is <b>discarded</b>.');
  }; $('#ang4').oninput = draw; draw();
}

/* ---------- Figure 6, results of Tables 1 and 2 ---------- */
{
  const E = { room: [51.8, 58.0, 59.8, 82.7, 'A point agent has to move to a position in another room, 75 time steps away.'], push: [45.7, 45.5, 51.3, 68.0, 'An agent has to push a block with the shape of the letter T into a target pose, 50 time steps away.'], reach: [45.0, 53.7, 52.2, 59.5, 'A jointed manipulator has to reach a target position, 100 time steps away.'], cube: [51.0, 54.8, 53.3, 56.2, 'A robotic manipulator has to move a cube to a target position, 50 time steps away.'] };
  choose('env', v => { if (v === 'maze') { bars('b6', [['Two rooms away, forward', 64.3, C.orange], ['Two rooms away, subgoals', 94.7, C.purple], ['Three rooms away, forward', 29.0, C.orange], ['Three rooms away, subgoals', 59.0, C.purple], ['At least four, forward', 6.3, C.orange], ['At least four, subgoals', 10.7, C.purple]]); say('s6', 'The forward planner receives twice the usual number of samples.'); } else { const e = E[v]; bars('b6', [['Forward planning', e[0], C.orangeF], ['Forward, more samples', e[1], C.orange], ['Forward, longer sequences', e[2], C.orange], ['Backward subgoals', e[3], C.purple]]); say('s6', e[4] + ' The first planner makes about half as many predictions as the others.'); } }, 'room');
}

/* ---------- generated and inaccurate goals ---------- */
{
  const D = { room: { exact: [59.2, 82.7], gen: [57.8, 82.0], a: [58.5, 82.2], b: [57.2, 77.5], c: [53.5, 53.0] }, push: { exact: [51.8, 66.2], gen: [57.0, 78.3], a: [50.8, 66.2], b: [47.8, 53.2], c: [46.7, 45.7] } };
  const T = { exact: 'The planner receives the <b>image of the true goal</b>.', gen: 'The planner receives an image that a <b>flow-matching model</b> has generated from a description of the task.', a: 'A random vector with a <b>quarter of the length</b> of a large single step has been added to the goal.', b: 'A random vector with <b>half the length</b> of a large single step has been added to the goal.', c: 'The added vector is <b>as long as a large single step</b>, so that the subgoals no longer help.' };
  let env = 'room', k = 'gen'; const draw = () => { const d = D[env][k]; bars('bg', [['Best forward planner', d[0], C.orange], ['Backward subgoals', d[1], C.purple]]); say('sg', T[k] + (env === 'push' && k === 'gen' ? ' Here, only the pose of the block is evaluated, for which the true image results in 61.3 and 81.3 percent.' : '')); };
  choose('envg', v => { env = v; draw(); }, env); choose('kindg', v => { k = v; draw(); }, k);
}

/* ---------- maze with one-way doors ---------- */
{
  const S = mazeStage('fo', { world: ring() }), { st, W } = S, good = st.many('tube', 3200, .012, C.purpleF, { alpha: .9 }), bad = st.many('tube', 900, .024, C.red), dots = st.many('dot', 900, .036, C.purple), path = st.group(), trail = st.group(); let job = 0, mode = 'learned', B = null;
  for (const g of W.gates) st.arrow(P([g.at[0] - .36 * g.n[0], g.at[1] - .36 * g.n[1]], .05), P([g.at[0] + .36 * g.n[0], g.at[1] + .36 * g.n[1]], .05), C.gold, { r: .042 });
  S.start = [0, -.2]; S.goal = [2.2, -.3]; const rooms = () => W.rooms(W.room(S.start))[W.room(S.goal)], num = n => ['no rooms', 'one room', 'two rooms', 'three rooms', 'four rooms', 'five rooms', 'six rooms', 'seven rooms'][n];
  const wipe = () => { [good, bad, dots].forEach(m => m.set([])); st.clear(path); st.clear(trail); S.la.show(true); };
  const grow = async () => {
    const own = ++job; $('#runo').disabled = true; wipe(); S.place(); B = W.backward(S.goal, rng(rndSeed()), 700, 14, mode === 'reversed'); const Q = B.paths.slice(0, 260), sg = [], sb = [];
    for (let k = 1; k <= 14; k++) { for (const q of Q) if (q.length > k && dist(q[k], q[k - 1]) > .02) (W.wrong(q[k], q[k - 1]) ? sb : sg).push([P(q[k - 1], .08), P(q[k], .08)]); good.set(sg); bad.set(sb); dots.set(B.subs.filter(s => s[2] <= k).map(s => P(s, .1))); await wait(80); if (own !== job) return; }
    $('#runo').disabled = false; const n = rooms(); say('so', (n ? `Along the permitted directions, the goal is <b>${num(n)} away</b>. ` : 'The goal lies in the room of the agent. ') + (mode === 'learned' ? 'The purple states lie in rooms <b>from which</b> the goal can be reached.' : 'Many purple states lie in rooms that can only be reached <b>after</b> the goal, because the <b>red steps</b> pass a door against its direction.'));
  };
  const run = async () => {
    if (!B) return; const own = ++job, r = rng(rndSeed()), subs = B.subs; let p = S.start, done = W.at(p, S.goal, STEP / 2 + .05); const past = [p]; S.place(); S.la.show(true); st.clear(trail); $('#runo').disabled = true;
    for (let i = 0; i < 45 && !done; i++) {
      const s = W.search(p, S.goal, subs, r, 260), q = s.best[1], a = p; st.clear(path); if (dist(s.best[0], s.best[s.best.length - 1]) > .03) st.tube(s.best.filter((v, j, L) => !j || dist(v, L[j - 1]) > .02).map(v => P(v, .17)), .03, C.orange, { to: path, glow: .15 });
      if (dist(p, q) > .01) st.tube([P(p, .15), P(q, .15)], .04, C.ink, { to: trail }); p = q; past.push(p); await st.tween(190, t => S.agent.position.set(...P([a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t], .19))); if (own !== job) return; await wait(50); if (own !== job) return;
      done = W.at(p, S.goal, STEP / 2 + .05); const M = past.slice(-9); if (!done && M.length > 8 && M.every(u => dist(u, p) < .8)) break;
    }
    st.clear(path); if (done) S.la.show(false); $('#runo').disabled = false; say('so', done ? `The agent <b>reaches the goal</b> after ${past.length - 1} actions.` : 'The agent <b>does not reach the goal</b>' + (mode === 'reversed' ? ', because the subgoals lead to a door that is closed in this direction.' : '. The purple states do not extend close enough to its position.'));
  };
  S.moved = () => { job++; B = null; $('#runo').disabled = true; wipe(); }; S.dropped = grow; st.o.ready = grow; let init = true;
  choose('modeo', m => { mode = m; if (init) { init = false; return; } grow(); }, mode); $('#runo').onclick = run; $('#newo').onclick = () => { S.random(); grow(); };
  const D = [[59.0, 76.7, 94.3], [12.3, 27.3, 57.3], [8.7, 7.7, 18.7]]; choose('disto', k => bars('bo', [['Forward planning', D[k][0], C.orange], ['Subgoals, reversed actions', D[k][1], C.redF], ['Subgoals, learned direction', D[k][2], C.purple]]), '1');
}

/* ---------- two time scales ---------- */
{
  const S = mazeStage('ft'), { st, W } = S, back = st.many('tube', 4000, .011, C.purpleF, { alpha: .9 }), dots = st.many('dot', 700, .036, C.purple), low = st.many('tube', 700, .012, C.purple, { alpha: .9 }), fan = st.many('tube', 700, .01, C.orangeF, { alpha: .9 }), plan = st.group(), trail = st.group(); let job = 0, mode = 'both', B = null;
  const aim = st.add(new THREE.Mesh(new THREE.TorusGeometry(.15, .034, 10, 48), new THREE.MeshStandardMaterial({ color: C.blue, emissive: C.blue, emissiveIntensity: .2 }))); aim.rotation.x = Math.PI / 2; aim.visible = false; const al = st.label(phone ? 'next' : 'goal of the lower level', aim, 'tag sm b').by(.18, 1);
  S.start = [.3, -.3]; S.goal = [.35, 2.2]; const rooms = () => W.rooms(W.room(S.start))[W.room(S.goal)], far = () => ['in the same room', 'one room away', 'two rooms away', 'three rooms away', 'four rooms away', 'five rooms away', 'six rooms away', 'seven rooms away'][rooms()];
  const seg = (F, y) => F.flatMap(f => f.slice(1).map((q, i) => [P(f[i], y), P(q, y)]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[2] - b[2]) > .01)), wipe = () => { [back, dots, low, fan].forEach(m => m.set([])); st.clear(plan); st.clear(trail); aim.visible = false; S.la.show(true); };
  const grow = async () => {
    const own = ++job; $('#runt').disabled = true; wipe(); S.place(); B = null; const r = rng(rndSeed());
    if (mode === 'one') { B = W.backward(S.goal, r); const Q = B.paths.filter(p => p.length > 3).slice(0, 330); for (let k = 1; k <= 5; k++) { back.set(seg(Q.map(q => q.slice(0, k + 1)), .08)); dots.set(B.subs.filter(s => s[2] <= k).map(s => P(s, .1))); await wait(130); if (own !== job) return; } }
    if (mode === 'both') { const subs = coarseBack(W, S.goal, r, 700), all = new Set(); for (let s of subs) while (s && !all.has(s)) { all.add(s); s = s[4]; } B = { subs }; const A = [...all], K = Math.max(...A.map(s => s[2])); for (let k = 1; k <= K; k++) { back.set(seg(A.filter(s => s[2] <= k).map(s => s[3]), .08)); dots.set(subs.filter(s => s[2] <= k).map(s => P(s, .1))); await wait(70); if (own !== job) return; } }
    $('#runt').disabled = false; say('st', `The goal is <b>${far()}</b>. ` + (mode === 'one' ? 'With single actions, the purple states only extend over its surroundings.' : mode === 'fwd' ? 'Both levels search forward only, so that the upper level relies on the direct distance to the goal.' : 'With coarse steps, the purple states extend over <b>many rooms</b>.'));
  };
  const run = async () => {
    const own = ++job, r = rng(rndSeed()); let p = S.start, done = W.at(p, S.goal, STEP / 2 + .05); const past = [p]; S.place(); S.la.show(true); st.clear(trail); $('#runt').disabled = true; say('st', mode === 'one' ? 'The agent selects sequences that end close to the goal or to a purple state.' : 'The upper level follows the <b>blue plan</b>, and its next state is the goal of the lower level.');
    for (let i = 0; i < 70 && !done; i++) {
      let s; st.clear(plan);
      if (mode === 'one') s = W.search(p, S.goal, W.backward(S.goal, r).subs, r, 300);
      else {
        const near = dist(p, S.goal) < 1.2 && !W.hit(p, S.goal), u = near ? null : upper(W, p, S.goal, B && B.subs, r, 220), w = near ? S.goal : u.path[4], L = mode === 'both' ? W.backward(w, r, 90) : null; s = W.search(p, w, L && L.subs, r, 180);
        if (u) { const Q = u.path.filter((q, j, a) => !j || dist(q, a[j - 1]) > .02); if (Q.length > 1) st.tube(Q.map(q => P(q, .13)), .026, C.blue, { to: plan, n: 120 }); aim.position.set(...P(w, .14)); } aim.visible = !!u; al.by(.18, w[1] > p[1] ? -1 : 1).show(!!u && dist(p, w) > .9); low.set(L && u ? seg(L.paths.slice(0, 60), .11) : []);
      }
      fan.set(seg(s.fan.slice(0, 50), .1)); st.tube(s.best.filter((q, j, a) => !j || dist(q, a[j - 1]) > .02).map(q => P(q, .18)).concat(dist(s.best[0], s.best[s.best.length - 1]) > .03 ? [] : [P([p[0] + .01, p[1]], .18)]), .034, C.orange, { to: plan, glow: .15 });
      await wait(i < 2 ? 450 : 90); if (own !== job) return; const q = s.best[1], a = p; if (dist(p, q) > .01) st.tube([P(p, .15), P(q, .15)], .04, C.ink, { to: trail }); p = q; past.push(p);
      await st.tween(i < 2 ? 330 : 160, t => S.agent.position.set(...P([a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t], .19))); if (own !== job) return;
      done = W.at(p, S.goal, STEP / 2 + .05); const M = past.slice(-13); if (!done && M.length > 12 && M.every(u => dist(u, p) < .8)) break;
    }
    [low, fan].forEach(m => m.set([])); st.clear(plan); aim.visible = false; if (done) S.la.show(false); $('#runt').disabled = false;
    say('st', done ? `The agent <b>reaches the goal</b> after ${past.length - 1} actions.` : 'The agent <b>does not reach the goal</b>' + (mode === 'one' ? ', because the purple states are too far away from it.' : mode === 'fwd' ? ', because the upper level prefers states that are close to the goal in a straight line.' : ' within the permitted number of actions.'));
  };
  S.moved = () => { job++; $('#runt').disabled = true; wipe(); }; S.dropped = grow; st.o.ready = grow; let init = true;
  choose('modet', m => { mode = m; if (init) { init = false; return; } grow(); }, mode); $('#runt').onclick = run; $('#newt').onclick = () => { for (let i = 0; i < 40; i++) { S.random(); if (rooms() > 2) break; } grow(); };
  const D = [[72.5, 94.5, 78.8, 93.8, 98.2], [33.2, 74.7, 44.5, 88.7, 94.3], [7.3, 18.2, 9.0, 40.5, 51.5]]; choose('distt', k => { const d = D[k]; bars('bt', [['One scale, forward', d[0], C.orangeF], ['One scale, backward subgoals', d[1], C.purpleF], ['Two scales, forward', d[2], C.orange], ['Two scales, upper level backward', d[3], C.blue], ['Two scales, both levels backward', d[4], C.purple]]); }, '2');
}

/* ---------- stored observations in unseen mazes ---------- */
{
  const N = { same: [4, 16, 64, 256], other: [16, 64, 256] }, F = [49.7, 11.8, 3.8], K = [78.5, 30.2, 5.9], D = { same: [[[53.1, 77.4], [84.7, 87.8], [92.7, 92.4], [96.5, 99.0]], [[23.6, 30.2], [55.6, 53.8], [70.8, 70.1], [82.3, 81.3]], [[6.3, 5.2], [16.7, 11.8], [33.7, 32.6], [43.1, 43.1]]], other: [[[63.9, 74.0], [72.9, 77.4], [79.2, 77.8]], [[22.9, 29.9], [34.4, 32.6], [32.6, 32.3]], [[5.2, 4.5], [7.3, 5.2], [3.8, 3.1]]] };
  let src = 'same', d = 0; const R = $('#ns'), draw = () => { R.max = N[src].length - 1; const i = Math.min(+R.value, N[src].length - 1), x = D[src][d][i]; $('#nsv').textContent = N[src][i]; bars('bs', [['Forward planning', F[d], C.orange], ['Backward subgoals', K[d], C.purple], ['Stored observations', x[0], C.gold], ['Stored and backward', x[1], C.green]]); say('ss', src === 'same' ? `The agent has stored <b>${N[src][i]} sequences</b> from the maze in which it is tested.` : `The agent has stored <b>${N[src][i]} sequences</b> from other mazes, in which the doors have different positions.`); };
  choose('srcs', v => { src = v; draw(); }, src); choose('dists', v => { d = +v; draw(); }, '0'); R.oninput = draw;
}

/* ---------- two search trees ---------- */
{
  const S = mazeStage('f7'), { st, W } = S, ft = st.many('tube', 1200, .016, C.orangeF, { alpha: .95 }), bt = st.many('tube', 1200, .016, C.purpleF, { alpha: .95 }), bad = st.many('tube', 600, .022, C.red), fd = st.many('dot', 1200, .035, C.orange), bd = st.many('dot', 1200, .035, C.purple), path = st.group(), trail = st.group(); let job = 0, mode = 'prior', T = null; S.goal = [-1.6, 2.1];
  const edges = (L, f) => L.filter(n => n.up >= 0 && f(n)).map(n => [P(L[n.up].p, .1), P(n.p, .1)]), wipe = () => { [ft, bt, bad, fd, bd].forEach(m => m.set([])); st.clear(path); st.clear(trail); S.la.show(true); };
  const draw = t => { ft.set(edges(t.F, () => true)); bt.set(edges(t.K, n => !n.bad)); bad.set(edges(t.K, n => n.bad)); fd.set(t.F.map(n => P(n.p, .1))); bd.set(t.K.map(n => P(n.p, .1))); };
  const line = (L, r, c, y) => { const Q = L.filter((q, i) => !i || dist(q, L[i - 1]) > .02); if (Q.length > 1) st.tube(Q.map(q => P(q, y)), r, c, { to: path, glow: .15, n: 160 }); };
  const build = async () => {
    const own = ++job; T = null; $('#run7').disabled = true; wipe(); S.place(); say('s7', 'The two trees are being extended.'); let t = null, k = 0;
    for (const x of W.trees(S.start, S.goal, rng(rndSeed()), mode === 'prior')) { t = x; if (k++ < 24 || k % 6 === 0 || t.path) { draw(t); await wait(70); if (own !== job) return; } }
    T = t; $('#run7').disabled = false; if (!t.path) { say('s7', 'The two trees <b>have not met</b> within the permitted number of rounds.'); return; }
    line(t.path, .04, C.ink, .17); const w = t.path.slice(1).filter((q, i) => W.hit(t.path[i], q)).length;
    say('s7', `The trees <b>meet</b> and yield a path of ${t.path.length - 1} steps from the agent to the goal.` + (w ? ` However, the path contains <b>${w === 1 ? 'one step' : w + ' steps'} through a wall</b>, so that the agent cannot follow it.` : ''));
  };
  const run = async () => {
    if (!T) return; const own = ++job, r = rng(rndSeed()); S.place(); S.la.show(true); st.clear(trail); $('#run7').disabled = true; const L = T.path || [], subs = T.K.map(n => [...n.p, n.d]).concat(L.map((p, i) => [...p, L.length - 1 - i])); let p = S.start; const past = [p]; let done = false;
    for (let i = 0; i < 60 && !done; i++) {
      const q = W.search(p, S.goal, subs, r, 300, 6).best[1], a = p; if (dist(p, q) > .01) st.tube([P(p, .22), P(q, .22)], .045, C.orange, { to: trail, glow: .15 }); p = q; past.push(p);
      await st.tween(150, t => S.agent.position.set(...P([a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t], .19))); if (own !== job) return; await wait(30); if (own !== job) return;
      done = W.at(p, S.goal, STEP / 2 + .05); const M = past.slice(-9); if (!done && M.length > 8 && M.every(u => dist(u, p) < .8)) break;
    }
    if (done) S.la.show(false); $('#run7').disabled = false; say('s7', done ? `The agent <b>reaches the goal</b> after ${past.length - 1} actions.` : `The agent <b>does not reach the goal</b>, because ${L.slice(1).some((q, i) => W.hit(L[i], q)) ? 'the subgoals suggest a path that a wall blocks' : 'it has not found suitable actions towards the next subgoal'}.`);
  };
  S.moved = () => { job++; T = null; $('#run7').disabled = true; wipe(); }; S.dropped = build; st.o.ready = build; let init = true;
  choose('mode7', m => { mode = m; if (init) { init = false; return; } build(); }, 'prior'); $('#run7').onclick = run; $('#again7').onclick = build; $('#new7').onclick = () => { S.random(); build(); };
}

/* ---------- tree search in the maze, results ---------- */
{
  const D = [[57.0, 94.0, 97.3, 89.0, 36.3], [25.0, 58.3, 69.3, 41.3, 4.3], [5.0, 12.7, 15.0, 9.7, 0.7]];
  choose('dist8', k => { const d = D[k]; bars('b8', [['Forward planning', d[0], C.orange], ['Backward subgoals', d[1], C.purple], ['Two trees with prior', d[2], C.green], ['Two trees, random actions', d[3], C.greenF], ['Forward tree only', d[4], C.orangeF]]); }, '1');
}

/* ---------- trained model with three time scales ---------- */
{
  const walls = [[[-2, 0], [0, 0]], [[0, 0], [.55, 0]], [[1.35, 0], [2, 0]], [[0, -2], [0, -1.4]], [[0, -.6], [0, .6]], [[0, 1.4], [0, 2]]], W = new World(2, 2, walls), st = new Stage('f9', { eye: [0, 7.6, 3.6], look: [0, 0, .05], fov: 27, ratio: 1.95, narrow: 1.2, tight: .7, turn: .5, span: 5 });
  st.box(4.1, .1, 4.1, C.floor, [0, -.05, 0], { r: .02 }); const wall = (a, b, c) => { const l = dist(a, b), m = st.box(l + .1, .32, .1, c || C.wall, [(a[0] + b[0]) / 2, .16, -(a[1] + b[1]) / 2], { r: .03 }); m.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); return m; };
  wall([-2, 0], [-1.6, 0]); wall([-.8, 0], [0, 0]); wall([-1.55, 0], [-.85, 0], C.redF); walls.slice(1).forEach(w => wall(...w)); [[[-2, -2], [2, -2]], [[2, -2], [2, 2]], [[2, 2], [-2, 2]], [[-2, 2], [-2, -2]]].forEach(w => wall(...w)); st.label('closed door', [-1.2, .3, 0], 'tag sm r').by(.12, 1);
  const start = [-1.2, 1.35], goal = [-1.3, -1.2], N = 160, sim = { off: levels(W, start, goal, null, rng(35)) }, subs = levelsBack(W, goal, rng(535)); sim.on = levels(W, start, goal, subs, rng(35));
  const star = st.solid(st.star(.2, C.green, P(goal, .06)), .2); st.label('goal', star, 'tag sm g').by(.2, 1); const ag = st.solid(st.ball(.13, C.orange, P(start, .15), { glow: .15 }), .13); st.label('agent', ag, 'tag sm o').by(.14, -1);
  const ring = (r, c) => { const m = st.add(new THREE.Mesh(new THREE.TorusGeometry(r, .026, 10, 48), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .15 }))); m.rotation.x = Math.PI / 2; return m; };
  const LV = [[4, ring(.25, C.blue), 'highest level', 'b', .25], [2, ring(.17, C.gold), 'middle level', 'y', .17], [1, ring(.09, C.red), 'lowest level', 'r', .09]].map(([s, m, t, c, r]) => ({ s, m, l: st.label(t, m, 'tag sm ' + c).by(r, 1) }));
  const back = st.many('tube', 1400, .008, C.purpleF, { alpha: .9 }), dots = st.many('dot', 160, .036, C.purple), plan = st.group(), trail = st.group(), sub = st.ball(.085, C.purple, [0, 0, 0], { glow: .25 }), sl = st.label('selected subgoal', sub, 'tag sm p').by(.1, 1); st.solid(sub, .09);
  let mode = 'off', job = 0, shown = '';
  const draw = () => {
    const t = +$('#t9').value, X = sim[mode], end = X.done < 0 ? X.track.length - 1 : X.done, u = Math.min(t / 5, end), i = Math.floor(u), f = u - i, a = X.track[i], b = X.track[Math.min(end, i + 1)], p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], fin = u >= end, k = Math.min(X.plans.length - 1, Math.floor(i / 4)), B = X.plans[k];
    $('#t9v').textContent = t; ag.position.set(...P(p, .15)); const nx = LV.map(L => Math.min(end, Math.floor(i / L.s) * L.s + L.s));
    LV.forEach((L, j) => { const v = X.track[nx[j]]; L.m.position.set(...P(v, .1)); L.m.visible = !fin; L.l.show(!fin && LV.slice(0, j).every((_, q) => dist(X.track[nx[q]], v) > .3) && dist(v, p) > .22); });
    const key = mode + k + fin; if (key !== shown) { shown = key; st.clear(plan); if (!fin) { const Q = B.path.filter((q, j) => !j || dist(q, B.path[j - 1]) > .01); if (Q.length > 1) st.tube(Q.map(q => P(q, .1)), .018, C.blue, { to: plan, n: 120 }); for (let j = 4; j < B.path.length; j += 4) st.ball(.055, C.blue, P(B.path[j], .11), { to: plan }); } back.set(mode === 'on' ? subs.flatMap(s => s[3].slice(1).map((q, j) => [P(s[3][j], .06), P(q, .06)])) : []); dots.set(mode === 'on' ? subs.map(s => P(s, .07)) : []); }
    const g = mode === 'on' && !fin && B.to; sub.visible = !!g; sl.show(!!g); if (g) sub.position.set(...P(g, .13));
    st.clear(trail); const T = X.track.slice(0, i + 1).concat([p]).filter((q, j, A) => !j || dist(q, A[j - 1]) > .01); if (T.length > 1) st.tube(T.map(q => P(q, .13)), .03, C.orange, { to: trail, n: 160 }); st.dirty();
    say('s9', mode === 'off' ? (fin ? 'The agent is <b>still at the closed door</b>, because the states there are closest to the goal in a straight line.' : 'The <b>blue line</b> shows the plan of the highest level. Among its predictions, this level prefers states that are close to the goal, although a wall lies in between.') : fin && X.done > 0 ? `The agent has <b>reached the goal</b> after ${end * 5} time steps.` : g ? 'The <b>purple states</b> are predicted backward from the goal. The blue plan leads to one of them, from which the goal is known to be reachable.' : 'The <b>blue plan</b> now leads directly to the goal.');
  };
  const play = async () => { const own = ++job, X = sim[mode], end = X.done < 0 ? N : X.done * 5; for (let t = 0; t <= end; t++) { $('#t9').value = t; draw(); await wait(38); if (own !== job) return; } };
  $('#t9').oninput = () => { job++; draw(); }; $('#play9').onclick = play; let init = true; choose('mode9', m => { mode = m; if (init) { init = false; $('#t9').value = 0; draw(); } else play(); }, 'off'); const H = { room: [58.2, 57.3, 75.8, 75.5], ant3: [60.7, 63.8, 63.7, 54.5], ant5: [21.3, 21.8, 40.2, 47.7] }; choose('env9', k => { const h = H[k]; bars('b9', [['Original planner', h[0], C.blueF], ['Original, more samples', h[1], C.blue], ['With backward subgoals', h[2], C.purple], ['Subgoals without check', h[3], C.purpleF]]); }, 'room');
}

/* ---------- latent variable ---------- */
{
  // input cards, network, distribution of u, predictor and room, in one row or in two rows on phones
  const Q = phone ? { c: [[-2.35, -2.55], [-2.35, -1.25], [-2.35, .05]], n: [-.75, -1.25], h: [1.35, -.55], p: [-.7, 2.3], r: [1.5, 2.45], q: [-.75, .3], hw: 2.1 } : { c: [[-5.2, -1.45], [-5.2, 0], [-5.2, 1.45]], n: [-3.1, 0], h: [-.35, .75], p: [2.35, 0], r: [4.85, 0], q: [-3.1, -1.5], hw: 2.9 };
  const st = new Stage('f10', phone ? { eye: [0, 15.5, 5.2], look: [-.12, 0, .35], fov: 25.5, ratio: .92, narrow: .92, turn: .3, span: 7 } : { eye: [0, 14.6, 5.4], look: [.12, 0, .1], fov: 18.6, ratio: 2.55, narrow: 1.5, turn: .35, span: 8 });
  const nd = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random()), y = .12, UP = '#8dbbe0', LO = '#86cfae', hex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join(''), fmt = (v, d = 2) => v.toFixed(d).replace('-', '&minus;');
  const cards = ['previous state', 'later state', 'action'].map((t, i) => { const [x, z] = Q.c[i], b = st.box(.95, .14, .8, C.white, [x, .07, z], { r: .06 }); return { b, l: st.label(t, [x, .05, z + .42], phone ? 'sm' : '').by(.01, 1), t }; });
  const cp = st.ball(.17, UP, [Q.c[0][0], .3, Q.c[0][1]]); st.ball(.17, C.blue, [Q.c[1][0], .3, Q.c[1][1]]); st.arrow([Q.c[2][0] - .28, .25, Q.c[2][1]], [Q.c[2][0] + .3, .25, Q.c[2][1]], C.dim, { r: .035 }); const qm = st.label('?', [Q.c[0][0], .2, Q.c[0][1]], 'on ink big');
  const net = st.box(1.05, .7, 1.0, C.white, [Q.n[0], .35, Q.n[1]], { r: .14 }), nl = st.label('', [Q.n[0], .72, Q.n[1]], 'on ink'), pr = st.box(1.05, .7, 1.0, C.white, [Q.p[0], .35, Q.p[1]], { r: .14 }); st.label('predictor', [Q.p[0], .72, Q.p[1]], 'on ink');
  const n2 = st.box(1.05, .6, .72, C.goldF, [Q.q[0], .3, Q.q[1]], { r: .14 }), l2 = st.label('', [Q.q[0], .62, Q.q[1]], 'on ink'); // prior network during training
  // two distributions over u as flat bars
  const K = 41, U = 3, hx = u => Q.h[0] + u / U * Q.hw / 2, hill = st.group(), row = (c, yy) => Array.from({ length: K }, (_, i) => { const m = st.box(Q.hw / K * .82, .1, 1, c, [hx((i / (K - 1) * 2 - 1) * U), yy, Q.h[1]], { to: hill, r: .012 }); m.castShadow = false; return m; }), hp = row('#cdc5d6', .06), hq = row(C.orangeF, .17), pdf = (u, m, s) => Math.exp(-((u - m) ** 2) / 2 / s / s) / s * .399;
  st.box(Q.hw + .2, .06, .06, C.dim, [Q.h[0], .03, Q.h[1] + .04], { to: hill, r: .02 }); const sc = phone ? 1.05 : 1.3, shape = (R, m, s) => R.forEach((b, i) => { const h = Math.max(.012, pdf((i / (K - 1) * 2 - 1) * U, m, s) * sc); b.scale.z = h; b.position.z = Q.h[1] - h / 2; });
  const strip = Array.from({ length: K }, (_, i) => { const m = st.box(Q.hw / K * 1.02, .05, .17, C.white, [hx((i / (K - 1) * 2 - 1) * U), .03, Q.h[1] + .19], { to: hill, r: .004 }); m.castShadow = false; return m; });
  const pin = st.solid(st.ball(.13, C.orange, [0, .3, 0], { glow: .15 }), .13), pl = st.label('', pin, 'tag o').by(.14, 1), lq = st.label('posterior', [0, 0, 0], 'o'), lp = st.label('prior', [0, 0, 0], 'dim');
  // room
  const g = st.group([Q.r[0], 0, Q.r[1]]), later = [.8, 0], prev = [[-.6, .72], [-.6, -.72]]; st.box(2.5, .1, 2.3, C.floor, [0, .05, 0], { to: g }); for (const [w, d, a, b] of [[2.5, .1, 0, -1.1], [2.5, .1, 0, 1.1], [.1, 2.3, -1.2, 0], [.1, 2.3, 1.2, 0]]) st.box(w, .28, d, C.wall, [a, .2, b], { to: g, r: .03 });
  const at = p => [p[0], .27, -p[1]]; st.solid(st.ball(.15, C.blue, at(later), { to: g }), .15); const was = prev.map((p, i) => st.ball(.15, i ? LO : UP, at(p), { to: g, alpha: .6 })), real = st.solid(st.ball(.152, UP, at(prev[0]), { to: g }), .15); for (const p of prev) { const d = [later[0] - p[0], later[1] - p[1]]; st.arrow(at([p[0] + .18 * d[0], p[1] + .18 * d[1]]), at([p[0] + .84 * d[0], p[1] + .84 * d[1]]), C.pale, { to: g, r: .022 }); }
  const out = st.ball(.12, C.purple, at([0, 0]), { to: g, glow: .2 }), ol = st.label('', out, 'tag sm p').by(.13, 1), err = st.group(null, g), many = st.group(null, g); st.solid(out, .12);
  // arrows that appear with the steps
  const A = {}, arr = (k, a, b, c = C.dim, o = {}) => { const h = A[k] = A[k] || st.group(); return st.arrow(a, b, c, { r: .028, to: h, ...o }); }, e = (p, dx, dz = 0) => [p[0] + dx, y + .1, p[1] + dz];
  arr('prev', e(Q.c[0], .56), e(Q.n, -.56, -.3)); arr('in', e(Q.c[1], .56), e(Q.n, -.56, 0)); arr('in', e(Q.c[2], .56), e(Q.n, -.56, .3)); arr('net', e(Q.n, .56), phone ? e([hx(-3), Q.n[1]], .1) : e([hx(-3), 0], .05)); arr('n2', e(Q.q, phone ? .56 : .5, phone ? -.1 : .25), phone ? [hx(-2.4), y + .1, Q.h[1] + .42] : [hx(-2.7), y + .1, Q.h[1] - .95], C.pale); arr('out', e(Q.p, .56), e(Q.r, -1.32, Q.p[1] - Q.r[1]));
  A.dir = st.group(); const V = phone ? [[-2.95, 0], [-3.05, .9], [-2.7, 2.3], [-1.6, 2.3]] : [[-4.6, 1.5], [-3.9, 2.05], [.6, 2.05], [1.55, 1.0]]; st.tube(V.map(p => [p[0], y, p[1]]), .028, C.dim, { curve: true, to: A.dir, n: 90 }); { const a = V[3], b = phone ? e(Q.p, -.56) : e(Q.p, -.56, .35); st.arrow([a[0], y, a[1]], b, C.dim, { r: .028, to: A.dir }); }
  const par = st.label('<i>&mu;</i>, <i>&sigma;</i>', phone ? [.05, y + .1, -1.62] : [-2.17, y + .1, -.27], phone ? 'sm' : '');
  let mode = 'one', step = 0, ex = 0, u = 1, job = 0; const T = { one: 1, train: 5, plan: 4 }, prog = () => +$('#p10').value / 100, post = () => { const p = prog(); return [(ex ? -1 : 1) * Math.round(115 * p) / 100, Math.round(100 - 68 * p) / 100]; }, pri = () => { const [m, s] = post(); return Math.round(100 * Math.hypot(m, s)) / 100; }, f = v => [-.6, .72 * prog() * Math.tanh(2.6 * v)], cur = () => mode === 'train' ? post() : [0, pri()], pick = () => { const [m, s] = cur(); eps = Math.round(10 * clamp(nd(), -2.2, 2.2)) / 10; u = m + s * eps; };
  let eps = 0; const dot = [C.red, C.orange, C.orange].map(c => st.ball(.1, c, [0, .5, 0], { glow: .35 })); dot.forEach(d => { d.visible = false; });
  const along = (d, Z) => { const n = Z.length - 1; return t => { const i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i; d.position.set(...Z[i].map((v, k) => v + (Z[i + 1][k] - v) * f)); }; };
  const show = () => {
    const tr = mode === 'train', one = mode === 'one', s = step, [m, sd] = post(), ps = pri(), side = ex ? 'lower' : 'upper', pv = one ? [-.6, 0] : f(u), res = one || s >= 3, p = prog(), h = `<b>Step ${s + 1} of ${T[mode]}.</b> `;
    cp.visible = tr; qm.set(tr ? '' : '?'); real.visible = tr; real.position.set(...at(prev[ex])); hill.visible = net.visible = !one; nl.set(one ? '' : tr ? 'posterior<br>MLP' : 'prior<br>MLP'); net.material = mat(!one && (s === 1 || tr && s === 4) ? C.goldF : C.white); pr.material = mat(res ? C.goldF : C.white); cp.material = mat(ex ? LO : UP); real.material = mat(ex ? LO : UP); n2.visible = A.n2.visible = tr && s === 4; l2.set(tr && s === 4 ? 'prior<br>MLP' : ''); dot.forEach(d => { d.visible = false; });
    strip.forEach((b, i) => { const v = (i / (K - 1) * 2 - 1) * U; b.visible = !one && (tr ? s >= 3 : s >= 1); b.material = mat(hex(LO, UP, Math.round(10 * (.5 + .5 * p * Math.tanh(2.6 * v))) / 10)); });
    hq.forEach(b => { b.visible = tr && s >= 1; }); hp.forEach(b => { b.visible = !one && (tr ? s >= 4 : s >= 1); }); shape(hq, m, sd); shape(hp, 0, ps); const top = (a, b) => [hx(a), .2, Q.h[1] - pdf(0, 0, b) * sc - .16]; par.show(!one && s >= 1); lq.set('posterior'); lp.set('prior'); lq.show(tr && s >= 1).move(top(m, sd)); lp.show(!one && (tr ? s >= 4 : s >= 1)).move(tr ? [hx(-m * 1.3 || -1.5), .2, Q.h[1] - .62] : top(0, ps));
    pin.visible = !one && s >= 2; pin.position.set(hx(u), .3, Q.h[1] + .1); pl.set('<i>u</i> = ' + fmt(u, 1));
    A.prev.visible = tr && s >= 1; A.in.visible = A.net.visible = !one && s >= 1; A.dir.visible = res; A.out.visible = res; if (A.u) { st.clear(A.u); } A.u = A.u || st.group(); if (!one && s >= 3) phone ? st.arrow([hx(u), y, Q.h[1] + .75], [Q.p[0] + .1, y + .1, Q.p[1] - .56], C.orange, { r: .028, to: A.u }) : st.arrow([hx(3) + .2, y + .1, Q.h[1]], e(Q.p, -.56, .1), C.orange, { r: .028, to: A.u });
    out.visible = res; out.position.set(...at(pv).map((v, k) => k === 1 ? .48 : v)); ol.set(res ? (one ? 'average' : 'prediction') : ''); st.clear(err); if (tr && s >= 3 && dist(pv, prev[ex]) > .1) st.tube([at(pv), at(prev[ex])], .03, C.red, { to: err });
    $('#next10').disabled = one; $('#draw10').style.display = mode === 'plan' ? '' : 'none'; $('#pl10').style.display = one ? 'none' : ''; $('#next10').textContent = one || s < T[mode] - 1 ? 'Next step' : tr ? 'Next transition' : 'Start again'; st.dirty();
    const [cm, cs] = one ? [0, 1] : cur(), ms = `<i>&mu;</i> = ${fmt(cm)} and <i>&sigma;</i> = ${fmt(cs)}`, drawn = `The noise <i>&epsilon;</i> = ${fmt(eps, 1)} is drawn from a <b>standard normal distribution</b>. Scaling and shifting it results in <i>u</i> = <i>&mu;</i> + <i>&sigma;&epsilon;</i> = ${fmt(cm)} + ${fmt(cs)} &middot; ${eps < 0 ? '(' + fmt(eps, 1) + ')' : fmt(eps, 1)} = ${fmt(u)}.`;
    say('s10', one ? 'Without a latent variable, the predictor returns the <b>conditional mean</b> of the two possible positions, where the agent has never been.' : h + (tr ? [`In this transition, the agent came from the <b>${side}</b> position. The previous state is known during training.`, `The <b>posterior MLP</b> receives all three inputs and returns ${ms}. ` + (p < .35 ? 'Early in the training, these values hardly depend on the previous state.' : `Transitions from the ${side} position are therefore encoded on the ${ex ? 'left' : 'right'} side.`), drawn, 'The <b>predictor</b> receives <i>u</i> together with the later state and the action. The coloured strip shows which position it predicts for each <i>u</i>. ' + (dist(pv, prev[ex]) > .1 ? 'The red line is the error.' : 'Here, the prediction is close to the actual previous state.'), 'The gradient of the <b>prediction error</b> updates the predictor and, through <i>u</i>, the posterior MLP. The gradient of the <b>KL divergence</b> updates the posterior MLP and the prior MLP.'] : ['During planning, the previous state is <b>unknown</b>, so that the posterior cannot be computed.', `The <b>prior MLP</b> receives only the later state and the action and returns ${ms}. Its distribution covers the regions of both positions on the coloured strip.`, drawn, `The <b>predictor</b> maps this <i>u</i> to ${Math.abs(pv[1]) < .3 ? 'a point <b>between</b> the two positions, since it lies between their regions' : 'the <b>' + (pv[1] > 0 ? 'upper' : 'lower') + '</b> position'}.`])[s]);
  };
  $('#next10').onclick = () => { job++; st.clear(many); step++; if (step >= T[mode]) { step = 0; if (mode === 'train') ex = 1 - ex; } if (step === 2) pick(); show(); if (step === 2) { const own = job, [m, sd] = cur(), R = mode === 'train' ? hq : hp, L = mode === 'train' ? lq : lp, mv = t => { if (own !== job) return; const a = m * t, b = 1 + (sd - 1) * t; shape(R, a, b); pin.position.x = hx(a + b * eps); L.move([hx(a), .2, Q.h[1] - pdf(0, 0, b) * sc - .16]); }; // noise from N(0, I), then scaled and shifted
      mv(0); L.set('standard normal'); pl.set('<i>&epsilon;</i> = ' + fmt(eps, 1)); st.tween(1000, t => { if (own === job) pin.position.y = .3 + 1.5 * (1 - Math.min(1, 2 * t)); }).then(() => st.tween(900, mv)).then(() => { if (own === job) show(); }); }
    if (step === 4 && mode === 'train') { const own = job, up = p => [p[0], .85, p[1]], P = up([hx(u), Q.h[1]]), O = at(f(u)), G = [along(dot[0], [[Q.r[0] + O[0], .85, Q.r[1] + O[2]], up(Q.p), P, up(Q.n)]), along(dot[1], [P, up(Q.n)]), along(dot[2], [P, up(Q.q)])], run = (i, ms) => { if (own !== job) return; dot[i].visible = true; return st.tween(ms, t => { if (own === job) G[i](t); }).then(() => { if (own === job) dot[i].visible = false; }); }; run(0, 1700).then(() => { run(1, 900); run(2, 900); }); } if (step === 3) { const to = f(u), L = at(later); st.tween(600, t => out.position.set(L[0] + (to[0] - L[0]) * t, .48 + .4 * Math.sin(Math.PI * t), L[2] + (-to[1] - L[2]) * t)); } };
  $('#draw10').onclick = async () => { const own = ++job; st.clear(many); step = 3; let a = 0, b = 0; for (let i = 0; i < 8; i++) { pick(); show(); const q = f(u); a += q[1] > .3; b += q[1] < -.3; st.ball(.06, C.purple, at([q[0] + (Math.random() - .5) * .34, q[1] + (Math.random() - .5) * .2]).map((v, k) => k === 1 ? .42 : v), { to: many, glow: .15 }); await wait(260); if (own !== job) return; } say('s10', `Of the eight predictions, <b>${a}</b> describe the upper position and <b>${b}</b> the lower one` + (8 - a - b ? `, while ${8 - a - b === 1 ? 'one lies' : 8 - a - b + ' lie'} between them.` : '.')); };
  $('#p10').oninput = () => { job++; st.clear(many); $('#p10v').textContent = $('#p10').value + '%'; show(); }; $('#p10v').textContent = $('#p10').value + '%';
  choose('mode10', m => { job++; mode = m; step = 0; ex = 0; st.clear(many); show(); }, 'one');
}
