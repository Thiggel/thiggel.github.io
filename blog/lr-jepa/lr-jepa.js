import { Stage, C, $, bars, choose, say, wait, mat, phone } from '../assets/lab.js';
const N = ['ruby', 'north', 'olive', 'teal', 'west', 'amber', 'coral', 'south', 'lilac', 'ivory', 'east', 'jade', 'navy', 'rose', 'birch', 'maple', 'cedar', 'juniper'];
const Z = phone ? 2.15 : 1.48, X = [[-5.4, 0], [-3.6, 1.8], [-3.6, 0], [-3.6, -1.8], [-1.8, 2.3], [-1.8, .72], [-1.8, -.65], [-1.8, -2.2], [0, 1.7], [0, -.1], [0, -1.9], [1.35, 2.45], [2, .7], [1.8, -.75], [1.8, -2.2], [3.6, 1.1], [3.6, -1.3], [5.4, 0]].map(([x, y]) => [x, y * Z]);
const E = { 0: [1, 2, 3], 1: [4, 5], 2: [5, 6], 3: [7], 4: [8], 5: [8], 6: [9, 10], 7: [10], 8: [11], 9: [12, 13], 10: [14], 11: [12], 12: [15], 13: [16], 14: [16], 15: [17], 16: [17], 17: [] }, GOAL = 17;
const D = Array(18).fill(99); D[GOAL] = 0; for (let k = 0; k < 18; k++) for (const u in E) for (const v of E[u]) D[u] = Math.min(D[u], D[v] + 1);
const next = S => { const m = new Map(); for (const u of S) for (const v of E[u]) if (!S.includes(v) && !m.has(v)) m.set(v, u); return m; }, left = S => Math.min(...S.map(u => D[u])), P = (i, y = .28) => [X[i][0], y, -X[i][1]];
const VIEW = { eye: [0, 9, 9.6], look: [0, 0, .1], fov: 27.8, ratio: 1.8, narrow: 1.08, tight: 1.12, turn: innerWidth < 1000 ? .1 : .16, span: 8 };

function graph(id, o = {}) {
  const st = new Stage(id, { ...VIEW, ...o.view }), G = { st, S: [0], balls: [], edges: {}, tags: [] };
  for (const u in E) for (const v of E[u]) { const a = P(+u), b = P(v), l = Math.hypot(b[0] - a[0], b[2] - a[2]), k = .36 / l, A = a.map((x, i) => x + (b[i] - x) * k), B = b.map((x, i) => x + (a[i] - x) * k); if (!o.noEdges) G.edges[u + '-' + v] = st.arrow(A, B, C.pale, { r: .022 }); }
  X.forEach((_, i) => { G.balls[i] = st.solid(st.ball(.27, C.pale, P(i)), .27); G.tags[i] = st.label(i === GOAL ? N[i] + '<br><span class="hd">goal</span>' : i ? N[i] : N[i] + '<br><span class="hd">start</span>', G.balls[i], i === GOAL ? 'g' : '').by(.27, 1); });
  const paintEdge = (k, c) => G.edges[k]?.traverse(m => { if (m.isMesh) m.material = mat(c, { glow: .15 }); });
  G.paint = () => { const n = next(G.S); G.balls.forEach((b, i) => { b.material = mat(G.S.includes(i) ? (i === GOAL ? C.green : C.blue) : n.has(i) && !G.done ? C.gold : i === GOAL ? C.greenF : C.pale, { glow: .15 }); G.tags[i].cls(G.S.includes(i) ? (i === GOAL ? 'g' : 'b') : n.has(i) && !G.done ? 'y' : i === GOAL ? 'g' : 'dim'); }); for (const k in G.edges) { const [u, v] = k.split('-').map(Number); paintEdge(k, G.used?.includes(k) ? C.blue : G.S.includes(u) && !G.S.includes(v) && !G.done ? C.goldF : C.pale); } st.dirty(); };
  G.derive = v => { const u = next(G.S).get(v); G.used = [...(G.used || []), u + '-' + v]; G.S = [...G.S, v]; G.done = v === GOAL; G.paint(); const b = G.balls[v]; st.tween(420, t => { b.scale.setScalar(1 + .45 * Math.sin(Math.PI * t)); }); return u; }; G.reset = () => { G.S = [0]; G.used = []; G.done = false; G.paint(); }; return G;
}

/* ---------- Figure 1, the reader derives facts ---------- */
{
  const G = graph('f1'), { st } = G; let job = 0;
  const show = () => { const k = G.S.length - 1; $('#d1').innerHTML = `It is <b>${N[0]}</b>. ` + (G.used || []).map(e => { const [u, v] = e.split('-'); return `If ${N[u]}, then ${N[v]}. It is <b>${N[v]}</b>. `; }).join(''); const need = D[0];
    say('s1', G.done ? (k === need ? `The goal has been derived in <b>${k} steps</b>, which is a shortest solution.` : `The goal has been derived in <b>${k} steps</b>, whereas ${need} steps would have been sufficient.`) : k ? `${k} step${k > 1 ? 's have' : ' has'} been written. ` + (G.last ? 'The last step has reduced the distance to the goal.' : 'The last step was correct, although it has not reduced the distance to the goal.') : 'Select a golden fact to derive it.'); };
  const pick = v => { if (G.done || !next(G.S).has(v)) return; const a = left(G.S); G.derive(v); G.last = left(G.S) < a; show(); };
  G.balls.forEach((b, i) => st.click(b, () => { job++; pick(i); })); $('#re1').onclick = () => { job++; G.reset(); show(); };
  $('#sol1').onclick = async () => { const own = ++job; G.reset(); show(); while (!G.done) { await wait(650); if (own !== job) return; pick([...next(G.S).keys()].reduce((a, b) => D[b] < D[a] ? b : a)); } }; G.reset(); show();
}

/* ---------- Figure 2, encoder and predictor ---------- */
{
  const st = new Stage('f2', { eye: [0, 5.6, 14], look: [0, .8, 0], fov: 20, ratio: 2.7, narrow: 1.9, turn: .35, span: 8 }), vec = s => Array.from({ length: 6 }, (_, i) => { const x = Math.sin((s + 1) * 12.9898 + i * 78.233) * 43758.5453; return .22 + .85 * (x - Math.floor(x)); });
  const stack = (x, c) => { const g = st.group([x, 0, 0]); st.box(1.02, .08, .72, C.white, [0, .04, 0], { to: g }); const L = Array.from({ length: 6 }, (_, i) => st.box(.24, 1, .24, c, [(i % 3 - 1) * .3, .5, i < 3 ? -.16 : .16], { to: g, r: .04 })); return v => { L.forEach((m, i) => { m.scale.y = v[i]; m.position.y = .08 + v[i] / 2; }); st.dirty(); }; };
  st.box(1.7, 1.25, .1, C.white, [-5, .68, 0], { r: .05 }); st.label('It is ruby.', [-5, .72, .1], phone ? 'sm on ink' : 'on ink');
  const A = stack(-1.75, C.blue), B = stack(1.85, C.orange), T = stack(4.75, C.green), box = (x, t) => { st.box(.95, .95, .95, C.white, [x, .5, 0], { r: .16 }); st.label(t, phone ? [x, 0, 1.1] : [x, .56, .5], phone ? '' : 'tag'); }; box(-3.2, 'encoder'); box(.05, 'predictor');
  for (const [a, b] of [[-4.1, -3.72], [-2.7, -2.32], [-1.16, -.46], [.56, 1.28]]) st.arrow([a, .45, 0], [b, .45, 0], C.dim, { r: .03 }); st.arrow([.05, 1.95, 0], [.05, 1.05, 0], C.orange, { r: .04 }); const sl = st.label('', [.05, 2.3, 0], 'o');
  st.label('text<span class="w"> so far</span>', [-5, 1.62, 0], 'big'); st.label('state', [-1.75, 1.6, 0], 'big b'); st.label('predicted<span class="w"> state</span>', [2.05, 1.6, 0], 'big o'); st.label('actual<span class="w"> state</span>', [4.75, 1.6, 0], 'big g'); const gap = st.label('', [3.3, .55, 0], 'sm');
  let step = 2, cur = null; A(vec(0)); const go = async anim => { const p = $('#tr2').value / 100, q = 1 - (1 - p) ** 2, t = vec(step * 7 + 3), r = vec(41), e = t.map((x, i) => r[i] + (x - r[i]) * q), from = cur || e; cur = e; T(t); $('#tr2v').textContent = Math.round(p * 100) + '%'; const err = e.reduce((s, x, i) => s + Math.abs(x - t[i]), 0) / 6; gap.set(`<span class="w">difference</span><br><b>${err.toFixed(2)}</b>`); sl.set(`next step<br><b>olive</b>`.replace('olive', N[step])); say('s2', err < .03 ? 'The estimate now agrees with the state that results when the step is executed.' : p < .4 ? 'At the beginning of the training, the estimate still differs strongly from the actual state.' : 'The estimate becomes more similar to the actual state as the training proceeds.'); if (anim) st.tween(450, u => B(e.map((x, i) => from[i] + (x - from[i]) * u))); else B(e); };
  $('#tr2').oninput = () => go(); choose('step2', v => { step = +v; go(true); }, '2');
}

/* ---------- Figure 3, remaining steps ---------- */
{
  const st = new Stage('f3', { ...VIEW, eye: [0, 9.8, 10.8], look: [0, .1, .45], ratio: 1.95, narrow: 1.0, tight: 1.12 }), H = .15, P = (i, y = 0) => [X[i][0], y, -X[i][1] * (phone ? 1 : 1.06)], cols = [], nums = []; let k = 0; const nm = (i, v) => `<small>${N[i]}</small> <b>${v}</b>`; const h = v => .1 + H * v, now = X.map(() => 0);
  for (const u in E) for (const v of E[u]) st.tube([P(+u, .03), P(v, .03)], .016, C.pale);
  X.forEach((_, i) => { cols[i] = st.box(.54, 1, .54, i === GOAL ? C.green : C.blue, P(i, 0), { r: .06 }); nums[i] = st.label('', [0, 0, 0], 'tag b').by(.2, -1); });
  const set = v => { v.forEach((x, i) => { cols[i].scale.y = h(x); cols[i].position.y = h(x) / 2; nums[i].move(P(i, h(x))); }); st.dirty(); };
  const go = async () => { const to = D.map(d => Math.min(d, k)), from = now.slice(), full = k >= Math.max(...D); to.forEach((v, i) => { now[i] = v; cols[i].material = mat(i === GOAL ? C.green : D[i] <= k ? C.blue : C.blueF); nums[i].set(i === GOAL ? '<b>goal</b>' : nm(i, v)).cls('tag ' + (i === GOAL ? 'g' : D[i] <= k ? 'b' : 'dim')); }); say('s3', k === 0 ? 'Before the training, every estimate is zero.' : full ? 'All estimates are now correct, so that the lowest neighbouring column always indicates the best next step.' : `After ${k} round${k > 1 ? 's' : ''}, the estimate is correct for all facts that are at most <b>${k} step${k > 1 ? 's' : ''}</b> away from the goal, which are shown in dark blue.`); $('#more3').disabled = full; await st.tween(600, t => set(to.map((v, i) => from[i] + (v - from[i]) * t))); };
  $('#more3').onclick = () => { k++; go(); }; $('#re3').onclick = () => { k = 0; go(); }; go();
}

/* ---------- Figure 4, planning ---------- */
{
  const G = graph('f4', { view: { eye: [0, 8.4, 10.4], look: [0, .2, .1] } }), { st } = G, g = st.group(); let depth = 2, best = null, tags = [];
  const seqs = () => [...next(G.S).keys()].map(v => { let S = [...G.S, v], path = [next(G.S).get(v), v]; for (let i = 1; i < depth && !S.includes(GOAL); i++) { const c = E[path[path.length - 1]].filter(x => !S.includes(x)); if (!c.length) break; const w = c.reduce((a, b) => D[b] < D[a] ? b : a); S.push(w); path.push(w); } return { v, path, left: D[path[path.length - 1]], score: D[path[path.length - 1]] + path.length - 1 }; });
  const plan = async () => { st.clear(g); tags.forEach(t => t.off()); tags = []; $('#go4').disabled = $('#rnd4').disabled = G.done; const k = G.S.length - 1; if (G.done) { say('s4', `The goal has been derived in <b>${k} steps</b>. The shortest solution has ${D[0]} steps.`); return; }
    const Q = seqs(); best = Q.reduce((a, b) => b.score < a.score || (b.score === a.score && b.left < a.left) ? b : a); const ends = new Map();
    for (const q of Q) { const b = q === best; for (let i = 1; i < q.path.length; i++) st.arrow(P(q.path[i - 1], .5), P(q.path[i], .5), b ? C.orange : C.orangeF, { to: g, bend: .7, r: b ? .042 : .026 }); const e = q.path[q.path.length - 1]; if (!ends.has(e) || b) ends.set(e, b); }
    for (const [e, b] of ends) tags.push(st.label(D[e] ? `${D[e]} left` : 'solved', G.balls[e], 'tag ' + (b ? 'o' : 'dim')).by(.36, -1));
    say('s4', `${k} step${k === 1 ? ' has' : 's have'} been written. The best imagined sequence begins with <b>${N[best.v]}</b>.`); };
  $('#go4').onclick = () => { G.derive(best.v); plan(); }; $('#rnd4').onclick = () => { const L = [...next(G.S).keys()]; G.derive(L[Math.floor(Math.random() * L.length)]); plan(); }; $('#re4').onclick = () => { G.reset(); plan(); }; G.reset(); choose('dep4', v => { depth = +v; plan(); }, '2');
}

/* ---------- Figures 5 and 6, Tables 1 and 2 ---------- */
{
  const R = [['Language model (20M)', [0, 0, 0], C.dim], ['Language model (50M)', [0, 0, 12], C.dim], ['Language model (90M)', [0, 0, 0], C.dim], ['Language model with ranking', [80, 98, 100], C.blue], ['LR-JEPA (10M)', [51, 87, 100], C.orange]], T = ['Only solutions of the shortest possible length are counted.', 'If the shortest solution has 20 steps, up to 22 steps are permitted.', 'If the shortest solution has 20 steps, up to 25 steps are permitted.'];
  choose('bud', v => { bars('b5', R.map(r => [r[0], r[1][v], r[2]])); say('s5', T[v]); }, '2');
  const Q = [['Language model, probability', [12, 9, 10, 3], C.dim], ['Language model with ranking', [100, 32, 1, 0], C.blue], ['LR-JEPA', [100, 100, 100, 100], C.orange]]; choose('dep6', v => bars('b6', Q.map(r => [r[0], r[1][v], r[2]])), '0');
}
