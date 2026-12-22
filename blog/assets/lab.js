// Small white studio for the figures: soft light, rounded blocks, tubes and text labels that stay sharp.
import * as THREE from './three.module.min.js';
import { OrbitControls } from './OrbitControls.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
export { THREE };
export const C = { ink: '#2b2638', dim: '#8d879c', pale: '#e6e1ea', wall: '#d5cfdc', floor: '#faf8fb', white: '#ffffff', blue: '#4a86b8', blueF: '#bcd6ea', orange: '#dc7a3e', orangeF: '#f0c3a2', purple: '#7d4fb0', purpleF: '#cfb8e6', green: '#2f9a6c', greenF: '#a9dcc3', gold: '#dfa21f', goldF: '#f3d58a', red: '#c5443f', redF: '#f0b9b4' };
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const $ = (s, r = document) => r.querySelector(s);
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const mats = new Map(), geos = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o); if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .62, metalness: 0, transparent: (o.alpha ?? 1) < 1, opacity: o.alpha ?? 1, depthWrite: (o.alpha ?? 1) > .5, emissive: color, emissiveIntensity: o.glow ?? .08 });
  mats.set(k, m); return m;
}
const v3 = p => p.isVector3 ? p : new THREE.Vector3(...p);

export class Stage {
  // o.eye and o.look place the camera, o.ratio is the shape for which the view was composed, o.narrow the shape on phones
  constructor(id, o = {}) {
    this.host = document.getElementById(id); this.o = { eye: [0, 8, 10], look: [0, 0, 0], fov: 30, ratio: 1.85, narrow: 1.05, turn: .55, ...o };
    this.host.classList.add('stage'); this.labels = new Set(); this.ticks = new Set(); this.tweens = new Set(); this.picks = []; this.need = true; this.seen = false;
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(this.o.fov, 2, .1, 200); this.cam.position.set(...this.o.eye);
    s.add(new THREE.HemisphereLight('#ffffff', '#e9e2f2', 2.1));
    const k = this.sun = new THREE.DirectionalLight('#fff6ea', 2.2); const r = this.o.span ?? 9; k.position.set(this.o.look[0] - 5, 12, this.o.look[2] + 6); k.target.position.set(...this.o.look); s.add(k, k.target);
    k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 40 }); k.shadow.radius = 5; k.shadow.bias = -.0006; k.shadow.normalBias = .045;
    if (this.o.ground !== false) { const g = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: .13 })); g.rotation.x = -Math.PI / 2; g.position.y = this.o.ground ?? 0; g.receiveShadow = true; s.add(g); }
    this.lay = document.createElement('div'); this.lay.className = 'lay'; this.host.append(this.lay);
    this.io = new IntersectionObserver(e => { this.seen = e[0].isIntersecting; if (this.seen) { this.start(); this.loop(); } }, { rootMargin: '120px' }); this.io.observe(this.host);
    new ResizeObserver(() => this.size()).observe(this.host); this.size();
  }
  start() {
    if (this.gl) return;
    try { this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { this.host.insertAdjacentHTML('beforeend', '<p class="nogl">This figure needs WebGL, which this browser does not provide.</p>'); this.gl = null; this.seen = false; this.io.disconnect(); return; }
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.VSMShadowMap; this.host.prepend(this.gl.domElement);
    const c = this.ctl = new OrbitControls(this.cam, this.gl.domElement); c.target.set(...this.o.look); c.enableZoom = c.enablePan = false; c.enableDamping = true; c.dampingFactor = .12; c.rotateSpeed = .55;
    const e = v3(this.o.eye).sub(c.target), az = Math.atan2(e.x, e.z), po = Math.acos(e.y / e.length()); c.minAzimuthAngle = az - this.o.turn; c.maxAzimuthAngle = az + this.o.turn; c.minPolarAngle = Math.max(.05, po - .4); c.maxPolarAngle = Math.min(1.5, po + .3);
    c.enabled = this.o.turn > 0; c.addEventListener('change', () => this.dirty()); this.gl.domElement.style.touchAction = 'pan-y'; c.update(); this.pointer(); this.size(); this.o.ready?.();
  }
  size() {
    const w = this.host.clientWidth; if (!w) return; const small = w < 560, a = small ? this.o.narrow : this.o.ratio, h = Math.round(w / a); this.host.style.height = h + 'px'; this.host.classList.toggle('small', small); this.w = w; this.h = h;
    const f = Math.tan(this.o.fov * Math.PI / 360), base = this.o.ratio; this.cam.fov = Math.atan(f * Math.max(1, base * (small ? this.o.tight ?? 1 : 1) / a)) * 360 / Math.PI; this.cam.aspect = a; this.cam.updateProjectionMatrix(); this.gl?.setSize(w, h); this.dirty();
  }
  dirty() { this.need = true; if (this.seen) this.loop(); }
  loop() {
    if (this.raf || !this.gl) return; let last = performance.now();
    const f = now => {
      const dt = Math.min(50, now - last); last = now; this.raf = 0;
      if (!this.seen) return;
      this.ctl?.update(); for (const t of [...this.tweens]) t(now); for (const t of this.ticks) if (t(dt, now) !== false) this.need = true;
      if (this.need) { this.need = false; this.gl.render(this.scene, this.cam); this.place(); this.idle = 0; } else this.idle = (this.idle || 0) + 1;
      if (this.tweens.size || this.ticks.size || this.need || this.idle < 40) this.raf = requestAnimationFrame(f);
    }; this.raf = requestAnimationFrame(f);
  }
  tick(f) { this.ticks.add(f); this.dirty(); return () => this.ticks.delete(f); }
  tween(ms, f, e = ease) {
    if (calm || !this.seen || !this.gl || document.hidden) { f(1); this.dirty(); return Promise.resolve(); }
    return new Promise(res => { const t0 = performance.now(), run = now => { const t = clamp((now - t0) / ms, 0, 1); f(e(t)); this.need = true; if (t >= 1) { this.tweens.delete(run); clearTimeout(guard); res(); } }; const guard = setTimeout(() => { if (this.tweens.delete(run)) { f(1); this.dirty(); res(); } }, ms + 900); this.tweens.add(run); this.dirty(); });
  }
  add(m, p, to) { if (p) m.position.set(...(p.isVector3 ? p.toArray() : p)); m.castShadow = m.castShadow || m.isMesh; if (m.isMesh) m.receiveShadow = true; (to || this.scene).add(m); this.dirty(); return m; }
  group(p, to) { const g = new THREE.Group(); if (p) g.position.set(...p); (to || this.scene).add(g); return g; }
  box(w, h, d, color, p, o = {}) { const r = Math.min(o.r ?? .06, w / 2.01, h / 2.01, d / 2.01), k = [w, h, d, r].join(); if (!geos.has(k)) geos.set(k, new RoundedBoxGeometry(w, h, d, 3, r)); return this.add(new THREE.Mesh(geos.get(k), mat(color, o)), p, o.to); }
  ball(r, color, p, o = {}) { const k = 's' + r; if (!geos.has(k)) geos.set(k, new THREE.SphereGeometry(r, 32, 20)); return this.add(new THREE.Mesh(geos.get(k), mat(color, o)), p, o.to); }
  cyl(r, h, color, p, o = {}) { return this.add(new THREE.Mesh(new THREE.CylinderGeometry(o.top ?? r, r, h, 40), mat(color, o)), p, o.to); }
  star(r, color, p, o = {}) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; s[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); } const g = new THREE.ExtrudeGeometry(s, { depth: r * .35, bevelEnabled: true, bevelSize: r * .06, bevelThickness: r * .06, bevelSegments: 2 }); if (!o.up) g.rotateX(-Math.PI / 2); return this.add(new THREE.Mesh(g, mat(color, { glow: .2, ...o })), p, o.to); }
  tube(pts, r, color, o = {}) { const P = pts.map(v3), c = o.curve ? new THREE.CatmullRomCurve3(P) : new THREE.CurvePath(); if (!o.curve) for (let i = 1; i < P.length; i++) if (P[i].distanceTo(P[i - 1]) > 1e-4) c.add(new THREE.LineCurve3(P[i - 1], P[i])); return this.add(new THREE.Mesh(new THREE.TubeGeometry(c, o.n ?? 48, r, 10), mat(color, o)), null, o.to); }
  // arrow along a bent path, so that it can be read from any side
  arrow(a, b, color, o = {}) {
    const g = this.group(null, o.to), A = v3(a), B = v3(b), m = A.clone().lerp(B, .5); m.y += o.bend ?? 0; m.z += o.side ?? 0; const r = o.r ?? .035, c = new THREE.QuadraticBezierCurve3(A, m, B), t = c.getTangent(1), L = r * 7, n = c.getLength(), cut = Math.max(.05, 1 - L * .8 / n);
    const pts = Array.from({ length: 25 }, (_, i) => c.getPoint(i / 24 * cut)); const s = this.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 8), mat(color, { glow: .15, ...o })), null, g);
    const h = this.add(new THREE.Mesh(new THREE.ConeGeometry(r * 3, L, 18), mat(color, { glow: .15, ...o })), B.clone().addScaledVector(t, -L / 2), g); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t); g.shaft = s; return g;
  }
  // many thin tubes or dots drawn at once
  many(kind, n, r, color, o = {}) {
    const g = kind === 'dot' ? new THREE.SphereGeometry(r, 10, 8) : new THREE.CylinderGeometry(r, r, 1, 6, 1), m = new THREE.InstancedMesh(g, mat(color, o), n); m.count = 0; m.castShadow = !!o.shadow; m.frustumCulled = false; (o.to || this.scene).add(m); const q = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), st = this;
    m.set = L => { const k = Math.min(n, L.length); for (let i = 0; i < k; i++) { if (kind === 'dot') { q.position.set(...L[i]); q.quaternion.identity(); q.scale.setScalar(1); } else { const a = v3(L[i][0]), b = v3(L[i][1]), d = b.clone().sub(a), l = d.length() || 1e-4; q.position.copy(a).addScaledVector(d, .5); q.quaternion.setFromUnitVectors(up, d.divideScalar(l)); q.scale.set(1, l, 1); } q.updateMatrix(); m.setMatrixAt(i, q.matrix); } m.count = k; m.instanceMatrix.needsUpdate = true; st.dirty(); return m; }; return m;
  }
  // text label at a point or on an object
  label(html, at, cls = '', dy = 0) {
    const e = document.createElement('span'); e.className = 'lb ' + cls; e.innerHTML = html; this.lay.append(e); const L = { e, at, dy, on: true, set: h => { if (e.innerHTML !== h) { e.innerHTML = h; this.dirty(); } return L; }, cls: c => { e.className = 'lb ' + c; return L; }, show: b => { L.on = b; this.dirty(); return L; }, move: p => { L.at = p; this.dirty(); return L; }, off: () => { e.remove(); this.labels.delete(L); } }; this.labels.add(L); this.dirty(); return L;
  }
  place() {
    const p = new THREE.Vector3(); for (const L of this.labels) { let vis = L.on; if (L.at.isObject3D) { L.at.getWorldPosition(p); for (let o = L.at; o; o = o.parent) if (!o.visible) vis = false; } else p.set(...(L.at.isVector3 ? L.at.toArray() : L.at)); p.y += L.dy; p.project(this.cam); L.e.style.display = vis ? '' : 'none'; if (vis) L.e.style.transform = `translate(-50%,-50%) translate(${((p.x + 1) / 2 * this.w).toFixed(1)}px,${((1 - p.y) / 2 * this.h).toFixed(1)}px)`; }
  }
  clear(g) { for (const L of [...this.labels]) { for (let o = L.at; o && o.isObject3D; o = o.parent) if (o === g) { L.off(); break; } } while (g.children.length) g.remove(g.children[0]); this.dirty(); }
  // pointer handling: objects can be clicked or dragged over a horizontal plane
  click(m, f) { this.picks.push({ m, f }); return m; }
  drag(m, y, f, end) { this.picks.push({ m, y, f, end, drag: true }); return m; }
  unpick(g) { this.picks = this.picks.filter(k => { for (let o = k.m; o; o = o.parent) if (o === g) return false; return true; }); }
  ray(e) { const b = this.gl.domElement.getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); return r; }
  onPlane(e, y) { const p = new THREE.Vector3(); return this.ray(e).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null; }
  find(e) { const vis = this.picks.filter(k => { for (let o = k.m; o; o = o.parent) if (!o.visible) return false; return true; }), h = this.ray(e).intersectObjects(vis.map(k => k.m), true)[0]; if (!h) return null; return vis.find(k => { for (let o = h.object; o; o = o.parent) if (o === k.m) return true; }); }
  pointer() {
    const d = this.gl.domElement; let act = null, at = null;
    d.addEventListener('pointerdown', e => { const k = this.find(e); at = [e.clientX, e.clientY]; if (!k) return; act = k; if (k.drag) { this.ctl.enabled = false; d.setPointerCapture(e.pointerId); d.style.cursor = 'grabbing'; e.preventDefault(); } }, true);
    d.addEventListener('pointermove', e => { if (act?.drag) { const p = this.onPlane(e, act.y); if (p) { act.f(p, e); this.dirty(); } } else if (!e.buttons) d.style.cursor = (k => k ? k.drag ? 'grab' : 'pointer' : 'default')(this.find(e)); });
    const up = e => { if (act?.drag) { act.end?.(); this.ctl.enabled = this.o.turn > 0; } else if (act && at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) < 8) act.f(e); act = null; d.style.cursor = ''; };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', () => { if (act?.drag) act.end?.(); act = null; this.ctl.enabled = this.o.turn > 0; });
    d.addEventListener('touchstart', e => { if (act?.drag) e.preventDefault(); }, { passive: false });
  }
}
// horizontal bars for measured results
export function bars(id, rows, o = {}) {
  const h = typeof id === 'string' ? document.getElementById(id) : id, mx = o.max ?? 100, u = o.unit ?? '%';
  if (h.children.length !== rows.length || h.dataset.k !== rows.map(r => r[0]).join()) { h.className = 'bars'; h.dataset.k = rows.map(r => r[0]).join(); h.innerHTML = rows.map(r => `<div class="br"><span>${r[0]}</span><i><b></b></i><em></em></div>`).join(''); h.offsetWidth; }
  rows.forEach((r, i) => { const e = h.children[i], b = $('b', e); b.style.width = clamp(r[1] / mx * 100, 0, 100) + '%'; b.style.background = r[2] || C.dim; $('em', e).innerHTML = r[3] ?? (r[1] === null ? 'not measured' : r[1] + u); });
}
// group of buttons of which one is active
export function choose(id, f, first) { const h = document.getElementById(id), B = [...h.querySelectorAll('button')], set = v => { B.forEach(b => b.setAttribute('aria-pressed', b.value === v)); f(v); }; B.forEach(b => b.onclick = () => set(b.value)); if (first !== undefined) set(first); return set; }
export const say = (id, t) => { const e = document.getElementById(id); if (e.innerHTML !== t) e.innerHTML = t; };
export const rndSeed = () => Math.floor(Math.random() * 1e9);
