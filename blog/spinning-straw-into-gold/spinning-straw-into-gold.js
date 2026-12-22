import { Stage, C, $, bars, choose, say, wait, mat, THREE } from '../assets/lab.js';
import { rng } from '../assets/world.js';
const WORDS = ['ruby', 'north', 'olive', 'teal', 'west', 'amber', 'coral', 'south', 'lilac', 'ivory', 'east', 'jade', 'navy', 'rose', 'birch', 'maple', 'cedar', 'juniper'];

/* a puzzle: facts, rules with one or two conditions, and one derivation that ends in the answer */
function puzzle(n, seed) {
  const r = rng(seed), pick = L => L[Math.floor(r() * L.length)], used = new Set(), fact = o => { for (;;) { const f = { o: o ?? Math.floor(r() * 10), w: pick(WORDS) }, k = f.o + f.w; if (!used.has(k)) { used.add(k); return f; } } };
  const F = [fact()], given = [0], rules = []; F[0].x = 0; F[0].side = 0; let cur = 0;
  for (let k = 0; k < n; k++) { const need = [cur]; if (k === 0 || r() < .6) { F.push({ ...fact(), side: -1, x: k }); given.push(F.length - 1); need.push(F.length - 1); } F.push({ ...fact(r() < .4 ? F[cur].o : undefined), x: k + 1, side: 0 }); rules.push([need, F.length - 1]); cur = F.length - 1; }
  const extra = []; for (let k = 0; k < Math.min(3, n - 1); k++) { F.push({ ...fact(), x: k * 1.5 + 1, side: 1, dead: true }); extra.push([[rules[Math.min(n - 2, Math.round(k * 1.5))][1]], F.length - 1]); }
  return { n, F, given, rules, extra, goal: cur };
}
const T = f => `object ${f.o} is ${f.w}`, S = f => `${f.w[0].toUpperCase()}(${f.o})`, up = s => s[0].toUpperCase() + s.slice(1);
const lines = (p, fo) => { const L = [], known = new Set(); for (const [need, out] of p.rules) { for (const i of need) if (p.given.includes(i) && !known.has(i)) { known.add(i); L.push({ f: i, need: [], t: fo ? `${S(p.F[i])}, given` : `${up(T(p.F[i]))}.` }); } L.push({ f: out, need, t: fo ? `${S(p.F[out])}, follows from ${need.map(i => S(p.F[i])).join(' and ')}` : `Since ${need.map(i => T(p.F[i])).join(' and ')}, ${T(p.F[out])}.` }); } return L; };

function board(id) {
  const st = new Stage(id, { eye: [0, 7.2, 9.2], look: [0, 0, .1], fov: 25, ratio: 2.35, narrow: 1.45, tight: 1.06, turn: .4, span: 8 }), g = st.group(), B = { st };
  B.draw = p => { st.clear(g); B.p = p; const sx = Math.min(1.9, 10.4 / p.n), pos = f => [(f.x - p.n / 2) * sx + (f.side ? .35 * sx * f.side : 0), .28, f.side * (f.dead ? 1.75 : 1.7) + .15]; B.b = p.F.map((f, i) => { const b = st.ball(.29, C.pale, pos(f), { to: g }); b.lab = st.label(`<small>object ${f.o}</small><br>${f.w}`, b, '', 0); b.lab.at = st.group([pos(f)[0], 0, pos(f)[2] + (f.side < 0 ? -1.4 : .72)], g); return b; });
    B.e = []; for (const [need, out] of [...p.rules, ...p.extra]) for (const i of need) { const a = new THREE.Vector3(...pos(p.F[i])), b = new THREE.Vector3(...pos(p.F[out])), d = b.clone().sub(a).normalize(); B.e.push({ out, i, m: st.arrow(a.addScaledVector(d, .36), b.addScaledVector(d, -.36), C.pale, { to: g, r: .025 }) }); } st.label('answer', [pos(p.F[p.goal])[0], 1, 0], 'g big').at = st.group([pos(p.F[p.goal])[0], .95, -.1], g); };
  B.paint = (has, bad) => { const p = B.p; p.F.forEach((f, i) => { const on = has.has(i), c = bad?.has(i) ? C.red : on ? (i === p.goal ? C.green : p.given.includes(i) ? C.blue : C.gold) : i === p.goal ? C.greenF : C.pale; B.b[i].material = mat(c, { glow: .15 }); B.b[i].lab.cls(bad?.has(i) ? 'r' : on ? (i === p.goal ? 'g' : p.given.includes(i) ? 'b' : 'y') : 'dim'); }); B.e.forEach(e => e.m.traverse(m => { if (m.isMesh) m.material = mat(has.has(e.out) && has.has(e.i) ? C.gold : bad?.has(e.out) ? C.redF : C.pale, { glow: .15 }); })); st.dirty(); }; B.pop = i => { const b = B.b[i]; st.tween(420, t => b.scale.setScalar(1 + .5 * Math.sin(Math.PI * t))); }; return B;
}
let seed = 11;
/* ---------- Figure 1 ---------- */
{
  const B = board('f1'); let p, k = 0, fo = false;
  const show = () => { const has = new Set(p.given); p.rules.slice(0, k).forEach(r => has.add(r[1])); B.paint(has); const L = lines(p, fo), stop = k ? L.findIndex(l => l.f === p.rules[k - 1][1]) + 1 : 0; const q = p.F[p.goal]; $('#d1').innerHTML = `<b>Question.</b> Which property does object ${q.o} have?<br>` + (stop ? L.slice(0, stop).map((l, i) => fo ? `${i + 1}. ${l.t}` : l.t).join(fo ? '<br>' : ' ') : 'The derivation is still empty.') + (k === p.n ? `<br><b>Answer.</b> ${up(q.w)}` : ''); $('#d1').scrollTop = 1e4; $('#next1').disabled = k === p.n; say('s1', k === p.n ? `The answer has been derived in <b>${p.n} steps</b>. The grey facts belong to rules that are not needed.` : k ? `${k} of ${p.n} rules have been applied.` : 'Only the blue facts are known at the beginning.'); };
  const make = () => { p = puzzle(+$('#len').value, seed++); k = 0; $('#lenv').textContent = $('#len').value + ' steps'; B.draw(p); show(); }; $('#len').oninput = make; $('#new1').onclick = make; $('#next1').onclick = () => { B.pop(p.rules[k][1]); k++; show(); }; make(); choose('lang', v => { fo = v === 'fo'; show(); }, 'en');
}
/* ---------- Figure 2 ---------- */
{
  const B = board('f2'); let p, L, cut; const show = () => { const has = new Set(), bad = new Set(); let first = 0; $('#d2').innerHTML = L.map((l, i) => { let c = ''; if (cut.has(i)) c = 'cut'; else if (l.need.every(x => has.has(x))) { has.add(l.f); c = 'ok'; } else { bad.add(l.f); c = 'bad'; first ||= i + 1; } return `<button class="ln ${c}" data-i="${i}"><span class="n">${i + 1}</span><span>${l.t}</span></button>`; }).join(''); cut.forEach(i => { if (!has.has(L[i].f)) bad.delete(L[i].f); }); B.paint(has, bad); const end = has.has(p.goal);
    say('s2', first ? `The derivation is <b>rejected</b>, because line ${first} uses a fact that has not been established.` : end ? 'The derivation is <b>accepted</b>, since every line follows from the previous ones.' : 'The derivation is <b>rejected</b>, because it does not contain the answer.'); $('#d2').querySelectorAll('button').forEach(b => b.onclick = () => { const i = +b.dataset.i; cut.has(i) ? cut.delete(i) : cut.add(i); show(); $(`#d2 [data-i="${i}"]`).focus({ preventScroll: true }); }); };
  const make = () => { p = puzzle(4, seed++); L = lines(p); cut = new Set(); B.draw(p); show(); }; $('#new2').onclick = make; $('#re2').onclick = () => { cut.clear(); show(); }; make();
}
/* ---------- Figure 3, the mixture and Table 1 ---------- */
{
  const st = new Stage('f3', { eye: [0, 8.5, 9], look: [0, 0, 0], fov: 21, ratio: 2.7, narrow: 1.7, turn: .4, span: 7 }), W = 50, H = 20, n = W * H, r = rng(5), ord = Array.from({ length: n }, (_, i) => i).sort(() => r() - .5), rank = []; ord.forEach((c, k) => rank[c] = k);
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(.17, .17, .17), new THREE.MeshStandardMaterial({ roughness: .6 }), n), q = new THREE.Object3D(), a = new THREE.Color('#8fb8d8'), b = new THREE.Color(C.gold), c = new THREE.Color(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; st.scene.add(m); const y = new Float32Array(n); let share = 0;
  st.label('instruction examples', [-3.1, .1, 2.55], 'b big'); const l2 = st.label('', [3.1, .1, 2.55], 'y big');
  const put = () => { for (let i = 0; i < n; i++) { const v = y[i]; q.position.set((i % W - (W - 1) / 2) * .212, .1 + .22 * v + .5 * Math.sin(Math.PI * v), (Math.floor(i / W) - (H - 1) / 2) * .212); q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, c.copy(a).lerp(b, v)); } m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; st.dirty(); };
  const K = [0, 1, 5, 10, 25], D = [['ProofWriter, three steps', [39.3, 40.5, 50.0, 48.7, 52.0]], ['FOLIO', [51.4, 53.0, 57.8, 57.1, 55.7]], ['BIG-Bench Hard, sequences', [62.2, 66.1, 67.6, 68.9, 67.5]], ['Web of lies', [85.5, 92.7, 95.9, 97.6, 98.1]], ['GPQA, science questions', [31.8, 31.8, 33.8, 32.2, 35.9]]];
  put(); choose('share', v => { const s = +v, i = K.indexOf(s), from = y.slice(); bars('b3', D.map(d => [d[0], d[1][i], i ? C.gold : C.blue, `${d[1][i].toFixed(1)}%${i ? ` <small>${d[1][i] >= d[1][0] ? '+' : ''}${(d[1][i] - d[1][0]).toFixed(1)}</small>` : ''}`])); document.querySelectorAll('#b3 .br i').forEach((e, j) => { if (!e.querySelector('u')) { const u = document.createElement('u'); u.style.left = D[j][1][0] + '%'; e.append(u); } }); l2.set(s ? `${(s * 1000).toLocaleString('en')} derivations` : ''); say('s3', s ? `${(s * 1000).toLocaleString('en')} of 100,000 examples have been replaced with derivations.` : 'The baseline has been trained without any derivations.'); st.tween(900, t => { for (let j = 0; j < n; j++) y[j] = from[j] + ((rank[j] < s * 10 ? 1 : 0) - from[j]) * t; put(); }); share = s; }, '5');
}
/* ---------- Figure 4, web of lies ---------- */
{
  const st = new Stage('f4', { eye: [0, 3.6, 10.5], look: [0, .75, 0], fov: 23, ratio: 2.45, narrow: 1.75, turn: .35, span: 8 }), P = ['Ana', 'Ben', 'Cleo', 'Dan', 'Elif', 'Finn'], say1 = [true, false, true, false, false, true], X = i => (i - 2.5) * 1.72, body = [], lab = [], verdict = [];
  P.forEach((n, i) => { const g = st.group([X(i), 0, 0]); const b = st.cyl(.34, .85, C.green, [0, .43, 0], { to: g, top: .2 }), h = st.ball(.24, C.green, [0, 1.06, 0], { to: g }); body.push([b, h]); st.label(n, [X(i), 0, .75], 'big'); lab.push(st.label('', [X(i), 1.72 + (i % 2) * .5, 0], 'tag sm')); verdict.push(st.label('', [X(i) * .955, .45, .4], 'on w')); st.click(g, () => { say1[i] = !say1[i]; draw(i); }); if (i) st.arrow([X(i) - .4, .95, 0], [X(i - 1) + .4, .95, 0], C.dim, { r: .022, bend: .18 }); });
  const draw = async from => { let v = true; const V = P.map((_, i) => v = i ? (say1[i] ? v : !v) : say1[0]); P.forEach((n, i) => { lab[i].set(i ? `"${P[i - 1]} ${say1[i] ? 'tells<br>the truth"' : 'lies"'}` : say1[0] ? 'given<br>truthful' : 'given<br>lying'); }); for (let i = from; i < P.length; i++) { for (const m of body[i]) m.material = mat(V[i] ? C.green : C.red, { glow: .12 }); verdict[i].set(V[i] ? 'truth' : 'lie'); st.dirty(); if (st.seen) await wait(110); } say('s4', `Finn <b>${V[5] ? 'tells the truth' : 'lies'}</b>. Each statement that somebody lies reverses the value once.`); }; draw(0);
}
/* ---------- Figures 5 and 6 ---------- */
{
  const N = ['Derivations', 'Shuffled lines', 'Procedures without logic', 'Answers only', 'Further instruction examples'], V = [[11.6, 13.0, 8.5, 4.4, 2.1], [8.3, 1.6, 7.2, 3.5, 4.7], [12.7, 13.3, 5.9, 4.9, -.8]], T = ['ProofWriter, averaged over puzzles of different depth.', 'Tasks from BIG-Bench Hard in which several people exchange objects.', 'The task from Figure 4.'], K = [C.gold, C.purple, C.blue, C.dim, C.dim];
  choose('abl', v => { bars('b5', N.map((n, i) => [n, Math.max(0, V[v][i]), K[i], (V[v][i] > 0 ? '+' : '') + V[v][i].toFixed(1)]), { max: 15 }); say('s5', T[v]); }, '1'); bars('b6', [['No derivations', .3, C.blue], ['1% derivations', 93.2, C.gold], ['5% derivations', 99.3, C.gold], ['25% derivations', 100, C.gold]]);
}
