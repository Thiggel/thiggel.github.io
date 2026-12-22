import { Stage, C, $, bars, choose, say, wait, clamp, rndSeed, phone, THREE } from '../assets/lab.js';
import { World, maze, rng, dist, STEP } from '../assets/world.js';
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
  const W = maze(), st = new Stage(id, { eye: [0, 9.4, 6.2], look: [0, 0, .1], fov: 30, ratio: 1.75, narrow: 1.25, tight: .76, turn: .5, span: 6, ...o }), tiles = [];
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
{ const F = planner('f2', 's2'); $('#run2').onclick = () => F.run(); $('#new2').onclick = () => { F.S.random(); F.S.dropped(); }; }
{ const F = planner('f5', 's5', 'both'); let init = true; choose('mode5', m => { if (init) { init = false; return; } F.set(m); }, 'both'); $('#run5').onclick = () => F.run(); $('#new5').onclick = () => { F.S.random(); F.S.dropped(); }; $('#all5').onclick = () => F.all(); }

/* ---------- Figure 3, distance and path length ---------- */
{
  const S = mazeStage('f3'), { st, W } = S, g = st.group(), N = 61, xy = i => [-2.9 + 5.8 * (i % N) / (N - 1), -2.9 + 5.8 * Math.floor(i / N) / (N - 1)], id = p => Math.round((p[0] + 2.9) / 5.8 * (N - 1)) + N * Math.round((p[1] + 2.9) / 5.8 * (N - 1)); S.start = [.55, .55]; S.goal = [-1.45, .4]; S.place();
  const clear = (a, b) => !W.hit(a, b) && !W.out(a) && !W.out(b); const l1 = st.label('', [0, 0, 0], 'tag r'), l2 = st.label('', [0, 0, 0], 'tag b');
  const route = () => { const D = new Float64Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), a = id(S.start), b = id(S.goal), Q = [[0, a]]; D[a] = 0; const J = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; while (Q.length) { let k = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[k][0]) k = i; const [d, u] = Q[k]; Q[k] = Q[Q.length - 1]; Q.pop(); if (u === b) break; if (d > D[u]) continue; for (const [x, y] of J) { const c = u % N + x, r = Math.floor(u / N) + y; if (c < 0 || r < 0 || c >= N || r >= N) continue; const v = r * N + c, e = d + Math.hypot(x, y); if (e < D[v] && !W.hit(xy(u), xy(v))) { D[v] = e; from[v] = u; Q.push([e, v]); } } } let L = [S.goal], u = from[b]; while (u >= 0 && u !== a) { L.push(xy(u)); u = from[u]; } L.push(S.start); const O = [L[0]]; let i = 0; while (i < L.length - 1) { let j = L.length - 1; while (j > i + 1 && !(clear(L[i], L[j]) && [.07, -.07].every(e => !W.hit([L[i][0] + e, L[i][1] + e], [L[j][0] + e, L[j][1] + e])))) j--; O.push(L[j]); i = j; } return O; };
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

/* ---------- Figure 7, two search trees ---------- */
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

/* ---------- Figure 8, tree search in the maze ---------- */
{
  const D = [[57.0, 94.0, 97.3, 89.0, 36.3], [25.0, 58.3, 69.3, 41.3, 4.3], [5.0, 12.7, 15.0, 9.7, 0.7]];
  choose('dist8', k => { const d = D[k]; bars('b8', [['Forward planning', d[0], C.orange], ['Backward subgoals', d[1], C.purple], ['Two trees with prior', d[2], C.green], ['Two trees, random actions', d[3], C.greenF], ['Forward tree only', d[4], C.orangeF]]); }, '1');
}

/* ---------- Figure 9, three time scales ---------- */
{
  const walls = [[[-2, 0], [0, 0]], [[0, 0], [.55, 0]], [[1.35, 0], [2, 0]], [[0, -2], [0, -1.4]], [[0, -.6], [0, .6]], [[0, 1.4], [0, 2]]], W = new World(2, 2, walls), st = new Stage('f9', { eye: [0, 7.4, 3.9], look: [0, 0, .05], fov: 27, ratio: 1.95, narrow: 1.2, tight: .7, turn: .5, span: 5 });
  st.box(4.1, .1, 4.1, C.floor, [0, -.05, 0], { r: .02 }); const wall = (a, b, c) => { const l = dist(a, b), m = st.box(l + .1, .32, .1, c || C.wall, [(a[0] + b[0]) / 2, .16, -(a[1] + b[1]) / 2], { r: .03 }); m.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); return m; };
  wall([-2, 0], [-1.35, 0]); wall([-.55, 0], [0, 0]); wall([-1.3, 0], [-.6, 0], C.redF); walls.slice(1).forEach(w => wall(...w)); [[[-2, -2], [2, -2]], [[2, -2], [2, 2]], [[2, 2], [-2, 2]], [[-2, 2], [-2, -2]]].forEach(w => wall(...w)); const cl = st.label('closed door', [-.95, .3, 0], 'tag sm r').by(.12, 1);
  const way = [[-1.45, .95], [-.7, 1.05], [0, 1], [.75, .85], [.98, 0], [.8, -.8], [0, -1], [-.75, -1.05], [-1.4, -1.15]], curve = new THREE.CatmullRomCurve3(way.map(p => new THREE.Vector3(...P(p, .1)))), N = 120, at = t => { const v = curve.getPointAt(clamp(t / N, 0, 1)); return [v.x, v.y, v.z]; };
  const goal = way[way.length - 1], star = st.solid(st.star(.2, C.green, P(goal, .06)), .2); st.label('goal', star, 'tag sm g').by(.2, 1); st.tube(Array.from({ length: 80 }, (_, i) => at(i / 79 * N)), .012, C.dim, { n: 160 });
  const ag = st.solid(st.ball(.13, C.orange, at(0), { glow: .15 }), .13); st.label('agent', ag, 'tag sm o').by(.14, -1);
  const ring = (r, c) => { const m = st.add(new THREE.Mesh(new THREE.TorusGeometry(r, .026, 10, 48), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .15 }))); m.rotation.x = Math.PI / 2; return m; };
  const LV = [[20, ring(.27, C.blue), 'highest level', 'b', .27], [10, ring(.18, C.gold), 'middle level', 'y', .18], [5, ring(.09, C.red), 'lowest level', 'r', .09]].map(([s, m, t, c, r]) => ({ s, m, l: st.label(t, m, 'tag sm ' + c).by(r, 1) })), marks = st.many('dot', 7, .05, C.blue);
  marks.set(Array.from({ length: 7 }, (_, i) => at(i * 20)));
  // backward steps of the highest level, each of which consists of four short movements
  const back = st.many('tube', 2600, .008, C.purpleF, { alpha: .9 }), dots = st.many('dot', 500, .034, C.purple), r = rng(7), E = [], Q = [];
  for (let i = 0; i < 34; i++) { let p = goal, t = 6.283 * r(), ok = true; for (let k = 0; k < 5 && ok; k++) { for (let j = 0; j < 4 && ok; j++) { t += (r() - .5) * 1.1; const q = [p[0] + .25 * Math.cos(t), p[1] + .25 * Math.sin(t)]; if (W.out(q) || W.hit(p, q)) { t += 1.6 + r() * 3; j--; if (r() < .04) ok = false; continue; } E.push([P(p, .07), P(q, .07)]); p = q; } if (ok) Q.push(P(p, .08)); } }
  let on = false; const draw = () => { const t = +$('#t9').value, nx = s => Math.min(N, Math.floor(t / s) * s + s); $('#t9v').textContent = t; ag.position.set(...at(t)); ag.position.y = .15; const p = LV.map(L => nx(L.s)); LV.forEach((L, i) => { const v = at(p[i]); L.m.position.set(v[0], .1, v[2]); L.m.visible = t < N; L.l.show(t < N && (i === 0 || p[i] !== p[i - 1])); }); back.set(on ? E : []); dots.set(on ? Q : []); st.dirty();
    say('s9', on ? 'The <b>purple states</b> are backward predictions of the highest level. They allow this level to select a state from which the goal can be reached.' : t >= N ? 'The agent has reached the goal.' : `The next states of the three levels lie at the time steps <b>${p[0]}</b>, <b>${p[1]}</b> and <b>${p[2]}</b>.`); };
  $('#t9').oninput = draw; choose('mode9', m => { on = m === 'on'; draw(); }, 'off'); bars('b9', [['Original planner', 65.5, C.blueF], ['Original, more samples', 64.8, C.blue], ['With backward subgoals', 80.3, C.purple]]);
}

/* ---------- Figure 10, latent variable ---------- */
{
  const st = new Stage('f10', { eye: [0, 6.6, 4.4], look: [0, 0, .05], fov: 27, ratio: 2.2, narrow: 1.55, tight: .88, turn: .45, span: 6 }), s = [1.5, 0], a = 1.35, prev = [[s[0] - a, 1], [s[0] - a, -1]], mean = [s[0] - a, 0];
  st.box(6.1, .1, 3.5, C.floor, [0, -.05, 0], { r: .02 }); for (const [w, d, x, z] of [[6.2, .1, 0, -1.75], [6.2, .1, 0, 1.75], [.1, 3.5, -3.05, 0], [.1, 3.5, 3.05, 0]]) st.box(w, .3, d, C.wall, [x, .15, z], { r: .03 });
  const later = st.solid(st.ball(.17, C.blue, P(s, .17), { glow: .12 }), .17); st.label('later state', P([s[0] + (phone ? .85 : .75), 0], .17), 'tag b');
  prev.forEach((p, i) => { st.solid(st.ball(.17, C.blueF, P(p, .17), { alpha: .55 }), .17); const d = [s[0] - p[0], s[1] - p[1]]; st.arrow(P([p[0] + .17 * d[0], p[1] + .17 * d[1]], .14), P([p[0] + .84 * d[0], p[1] + .84 * d[1]], .14), C.blueF, { r: .028 }); st.label('possible<span class="w"> previous position</span>', P([p[0] - (phone ? .75 : 1.25), p[1]], .17), 'b'); });
  const b = st.ball(.12, C.purple, P(mean, .2), { glow: .2 }), lb = st.label('average', b, 'tag p').by(.14, 1), g = st.group(); st.solid(b, .12); let mode = 'one'; const f = u => [mean[0] + .05 * Math.sin(3 * u), Math.tanh(3.2 * u) * (.96 + .05 * Math.abs(u) / 2)];
  const draw = () => { const u = +$('#u10').value, one = mode === 'one'; $('#u10v').textContent = u.toFixed(1); $('#u10').disabled = $('#draw10').disabled = one; $('#ul10').style.opacity = one ? .45 : 1; const p = one ? mean : f(u); b.position.set(...P(p, .26)); lb.set(one ? 'average' : 'prediction').by(.14, !one && p[1] > 0 ? 1 : -1); st.dirty();
    say('s10', one ? 'The single prediction lies <b>between</b> the two possible positions, where the agent has never been.' : Math.abs(u) < .35 ? 'Values near zero lie at the transition between the two possibilities and are rarely drawn.' : 'The value of the latent variable <b>selects one</b> of the two possible positions.'); };
  $('#u10').oninput = () => { st.clear(g); draw(); }; $('#draw10').onclick = async () => { st.clear(g); let k = 0; for (let i = 0; i < 8; i++) { const u = (Math.random() < .5 ? -1 : 1) * (.7 + .9 * Math.random()), p = f(u), q = [p[0] + (Math.random() - .5) * .42, p[1] + (Math.random() - .5) * .3]; k += u > 0; st.ball(.06, C.purple, P(q, .36), { to: g, glow: .15 }); await wait(110); } say('s10', `Of the eight predictions, <b>${k}</b> describe the upper position and <b>${8 - k}</b> the lower one.`); };
  choose('mode10', m => { mode = m; st.clear(g); draw(); }, 'one');
}
