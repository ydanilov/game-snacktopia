// real recorded moves (Mixamo) for noodle arms and legs: the potato and the snack people
import { clamp, damp, lerp, pick, rand } from './core.js';
import { S } from './game.js';
import * as THREE from 'three'; import DATA from './moves-data.js';
const W = 34, FPS = 15, Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = {};
for (const k in DATA) { const b = atob(DATA[k][1]), a = new Int16Array(b.length / 2); for (let i = 0; i < a.length; i++) { const v = b.charCodeAt(i * 2) | b.charCodeAt(i * 2 + 1) << 8; a[i] = v > 32767 ? v - 65536 : v; } C[k] = { n: a.length / W, dur: DATA[k][0], a }; }
export const clips = C, has = k => !!C[k];
export function bakeClip(k, dur, f) { const n = Math.max(8, Math.round(dur * 20) + 1), a = new Int16Array(n * W); for (let i = 0; i < n; i++) f(i / (n - 1)).forEach((v, j) => a[i * W + j] = Math.round(v * 8000)); C[k] = { n, dur, a }; }
export const DANCES = ['chicken', 'twist', 'runman', 'macarena', 'gangnam', 'ymca', 'robot', 'moonwalk'].filter(has);
const first = (...k) => k.find(has);
function sample(k, t, loop, out) { const c = C[k], f = loop ? ((t / c.dur) % 1 + 1) % 1 * (c.n - 1) : clamp(t / c.dur, 0, 1) * (c.n - 1), i = Math.min(c.n - 2, f | 0), u = f - i, a = c.a, p = i * W; let sg = 1, d = 0; for (let j = 3; j < 7; j++) d += a[p + j] * a[p + W + j]; if (d < 0) sg = -1; for (let j = 0; j < W; j++) { const s = j > 2 && j < 7 ? sg : 1; out[j] = (a[p + j] * (1 - u) + a[p + W + j] * s * u) / 8000; }
  if (loop) { const e = (c.n - 1) - f, m = 4; if (e < m) { const w = (1 - e / m) * .999, q0 = 0; let dd = 0; for (let j = 3; j < 7; j++) dd += out[j] * a[q0 + j]; for (let j = 0; j < W; j++) { const s = j > 2 && j < 7 && dd < 0 ? -1 : 1; out[j] += (a[q0 + j] * s / 8000 - out[j]) * w; } } } return out; }
// one body that can play moves and slide softly from one to the next
export class Mover {
  constructor(o) { Object.assign(this, { hip: .52, legL: .75, armL: .95, sh: [.5, .02, .04], hx: .2, R: [.6, .76, .56], low: .5 }, o); this.k = null; this.t = 0; this.w = 0; this.lw = 1; this.a = new Float32Array(W); this.b = new Float32Array(W); this.f = 1; }
  play(k, o = {}) { if (!has(k)) return this.stop(); if (this.k === k && !o.again) { this.o = o; return; } this.b.set(this.a); this.f = this.w > .05 ? 0 : 1; this.k = k; this.o = o; this.t = o.at || 0; this.on = true; }
  stop() { this.on = false; this.k = null; }
  get done() { return !this.on || (!this.o.loop && this.t >= (this.o.end ?? C[this.k].dur)); }
  step(dt, prog) { const o = this.o || {}; if (this.on) { this.t = prog !== undefined ? prog : this.t + dt * (o.rate || 1); if (this.done && !o.hold) this.stop(); } this.w = damp(this.w, this.on ? 1 : 0, this.on ? o.in || 14 : 9, dt); this.lw = damp(this.lw, o.legs ?? 1, 12, dt); this.f = Math.min(1, this.f + dt * 7); if (this.w < .01 && !this.on) { this.w = 0; return false; }
    if (this.on) { const n = this.n ||= new Float32Array(W); sample(this.k, this.t, o.loop, n); if (o.mir) mirror(n); if (this.f < 1) { let d = 0; for (let j = 3; j < 7; j++) d += n[j] * this.b[j]; for (let j = 0; j < W; j++) { const s = j > 2 && j < 7 && d < 0 ? -1 : 1; this.a[j] = lerp(this.b[j] * s, n[j], this.f * this.f * (3 - 2 * this.f)); } } else this.a.set(n); } return true; }
  // body = the food, legs and arms = Limbs, wp = thing in the hand. mix of the old pose and the recorded one
  apply(B, legs, arms, wp, o = {}) { const a = this.a, w = this.w, lw = w * this.lw, oo = this.o || {}, j0 = this.hip; Q.set(a[3], a[4], a[5], a[6]).normalize(); if (oo.turn) Q.premultiply(Q2.setFromAxisAngle(UP, oo.turn));
    const go = oo.root ?? 1; if (oo.fly) T1.set(0, o.fy ?? 1.32, 0); else { T1.set(0, j0, 0).applyQuaternion(Q); T1.x += a[0] * go; T1.y += a[1]; T1.z += a[2] * go; T1.y = Math.max(this.low, T1.y); } B.position.lerp(T1, w * (.35 + .65 * this.lw)); B.quaternion.slerp(Q, w * (.6 + .4 * this.lw));
    const J = (x, y, z) => T2.set(x, y, z).applyQuaternion(B.quaternion).add(B.position); const out = (x, y, z, pad) => { T1.set(x, y, z).sub(B.position).applyQuaternion(Q2.copy(B.quaternion).invert()); const l = Math.hypot(T1.x / (this.R[0] + pad), T1.y / (this.R[1] + pad), T1.z / (this.R[2] + pad)); if (l < 1) { T1.z += .001; T1.multiplyScalar(1 / Math.max(.25, l)); } return T1.applyQuaternion(B.quaternion).add(B.position); };
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, l = legs[i], e = l.e, p = 7 + i * 6, j = J(d * this.hx, -j0, 0), x = j.x, y = j.y, z = j.z, L = this.legL; let kx = x + a[p] * L, ky = y + a[p + 1] * L, kz = z + a[p + 2] * L, fx = x + a[p + 3] * L, fy = y + a[p + 4] * L, fz = z + a[p + 5] * L; if (!oo.fly && !oo.hang) { fy = Math.max(.05, fy); ky = Math.max(.08, ky); } const mx = 2 * kx - (x + fx) / 2, my = 2 * ky - (y + fy) / 2, mz = 2 * kz - (z + fz) / 2; l.set(x, y, z, lerp(e[3], mx, lw), lerp(e[4], my, lw), lerp(e[5], mz, lw), lerp(e[6], fx, lw), lerp(e[7], fy, lw), lerp(e[8], fz, lw)); }
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, l = arms[i], e = l.e, p = 19 + i * 6, s = this.sh, j = J(d * s[0], s[1], s[2]), x = j.x, y = j.y, z = j.z, L = this.armL; let h = out(x + a[p + 3] * L, y + a[p + 4] * L, z + a[p + 5] * L, .12); const hx = lerp(e[6], h.x, w), hy = Math.max(.06, lerp(e[7], h.y, w)), hz = lerp(e[8], h.z, w); h = out(x + a[p] * L, y + a[p + 1] * L, z + a[p + 2] * L, .06); l.set(x, y, z, lerp(e[3], 2 * h.x - (x + hx) / 2, w), lerp(e[4], 2 * h.y - (y + hy) / 2, w), lerp(e[5], 2 * h.z - (z + hz) / 2, w), hx, hy, hz);
      if (i && wp) { wp.position.set(hx, hy, hz); if (oo.grip) { T2.set(a[31], a[32], a[33]).normalize(); if (oo.grip === 2) T2.set(0, .1, 1).normalize(); wp.quaternion.slerp(Q2.setFromUnitVectors(UP, T2), w); } } }
  }
}
function mirror(n) { n[0] *= -1; n[4] *= -1; n[5] *= -1; for (const p of [7, 19]) for (let j = 0; j < 6; j++) { const s = j % 3 ? 1 : -1, t = n[p + j]; n[p + j] = n[p + 6 + j] * s; n[p + 6 + j] = t * s; } n[31] *= -1; }
// ---------- what the potato plays when ----------
const H = { sw: 0, th: 0, ou: 0, fl: 0, ch: 0, idle: 0, emote: null, last: null, air: 0, side: 0 }; export { H as heroState };
const dance = () => { const o = DANCES.filter(k => k !== H.last); return H.last = pick(o.length ? o : DANCES); };
export function emote() { if (!DANCES.length) return false; H.emote = H.emote ? null : dance(); return H.emote; }
export function hero(m, P, pp, st, X, dt) {
  const f = pp.form, moving = pp.speed > .6, legs = moving ? 0 : 1; let want = null, o = {}, prog, again = false; const new1 = (k, v) => { const r = v > H[k] + .3; H[k] = v; return r; };
  const sw = new1('sw', P.swing), th = new1('th', P.thr), ou = new1('ou', P.ouch || 0); const okForm = f === 'potato' || (f === 'swing');
  if (moving || P.air || X.mode !== 'play' || sw || th || ou || P.ride || P.form !== 'potato') H.emote = null;
  if (!okForm || pp.sit || X.mode === 'carry' || X.mode === 'faint' || X.mode === 'title') { m.stop(); m.w = f === 'potato' ? m.w : 0; m.k = null; H.act = null; m.step(dt); return m.w > 0; }
  if (st.led) { want = 'hang'; o = { loop: 1, fly: 1, hang: 1 }; }
  else if (f === 'swing') { want = first('hang'); o = { loop: 1, fly: 1, hang: 1, rate: 1.6 }; }
  else if (st.rail) { want = 'skate'; o = { loop: 1, root: 0 }; }
  else if (st.run) { want = 'wallrun'; o = { loop: 1, root: 0, fly: 1, mir: st.side < 0, rate: 1.3 }; }
  else if (st.flip > 0 && P.air) { if (!H.fl) H.fk = P.jumps === 2 ? first('frontflip', 'backflip') : pick(['frontflip', 'backflip'].filter(has)) ; H.fl = 1; want = H.fk; const c = C[want]; if (c) { prog = (1 - st.flip) * c.dur; o = { fly: 1, in: 40, hold: 1 }; } }
  if (st.flip <= 0) H.fl = 0; let a = H.act;
  if (!want) { if (ou && P.ouch > .3) a = H.act = { k: pick(['stumble', 'flat', 'hit'].filter(has)), o: { rate: 1.5, root: .4, in: 22 }, top: P.air }; else if (sw) { const t = S.tool; a = H.act = { k: t === 'fork' ? 'stab' : t === 'pin' ? 'spin' : pick(['bat', 'slash'].filter(has)), o: { rate: 1.5, root: 0, grip: t === 'fork' ? 2 : 1, in: 34 }, top: 1 }; again = true; } else if (th && S.tool !== 'ketchup') { a = H.act = { k: 'throw', o: { rate: 1.6, root: 0, in: 30 }, top: 1 }; again = true; }
    if (a && has(a.k)) { if (a.on && (m.k !== a.k || m.done)) H.act = null; else { want = a.k; o = { ...a.o, legs: moving || P.air ? 0 : 1 }; a.on = 1; } } else H.act = null; } else H.act = null;
  if (!want && X.swim) { want = moving ? 'swim' : 'tread'; o = { loop: 1, root: 0, fly: moving ? 1 : 0, hang: 1 }; }
  if (!want && X.slide && has('slide')) { want = 'slide'; o = { loop: 0, hold: 1, root: 0, rate: 1 }; }
  if (!want && P.air && P.vy < -14 && has('fall')) { want = 'fall'; o = { loop: 1, fly: 1 }; }
  if (!want && P.cheer > 0 && !P.air) { if (!H.ck) H.ck = P.cheer > 1.3 ? dance() : pick(['victory', 'cheer', ...DANCES].filter(has)); want = H.ck; o = { loop: 1, root: .5, legs }; } if (P.cheer <= 0) H.ck = null;
  if (!want && H.emote) { want = H.emote; o = { loop: 1, root: .6 }; }
  if (!want && X.mode === 'talk') { if (!H.tk || m.k !== H.tk) H.tk = pick(['talk1', 'talk2'].filter(has)); want = H.tk; o = { loop: 1, root: 0 }; }
  if (!want && X.party && !moving && !P.air && X.mode === 'play' && P.still > .6) { H.pk ||= dance(); want = H.pk; o = { loop: 1, root: .6 }; } if (!X.party) H.pk = null;
  if (H.act2 && (moving || P.air || X.mode !== 'play' || X.busy || P.still < 1.5 || want)) { X.ac.release(m); H.act2 = null; }
  if (!want && X.ac && X.mode === 'play' && !moving && !P.air && !X.busy && P.still > 4) { H.at = (H.at || 0) - dt; if (!H.act2 || H.at <= 0) { H.act2 = X.ac.free(m); H.at = X.ac.ACTS[H.act2][2]; again = true; } want = X.ac.ACTS[H.act2][0]; o = { loop: 1, root: .5, in: 7, fly: 0 }; }
  X.hold?.set(H.act2 && want ? H.act2 : null);
  if (!want && !X.ac && X.mode === 'play' && !moving && !P.air && !X.busy) { if (P.still > 14) { want = 'sit'; o = { loop: 1, root: 0, in: 5 }; } else if (P.still > 4) { if (!H.ik || (m.k === H.ik && m.done) || (H.iw -= dt) < -9) { if (H.iw > 0) { } else { const l = ['bored', 'yawn', 'look', 'stretch', 'jacks'].filter(k => has(k) && k !== H.ik); H.ik = pick(l); H.iw = rand(1, 2); again = true; } } H.iw -= dt; want = H.ik; o = { root: .4, in: 6 }; } } if (P.still < 1) { H.ik = null; H.iw = 0; }
  if (want && has(want)) { if (m.k !== want || again) m.play(want, { ...o, again }); else m.o = o; } else m.stop(); return m.step(dt, prog);
}
// ---------- snack people ----------
let AC = null; export const useActs = a => AC = a;
export function snack(o, op, dt) { const m = o.mv ||= new Mover({ hip: .42, legL: .7, armL: .75, sh: [.45, -.02, 0], hx: .16, R: [.5, .62, .4], low: .55 }); let k = null, l = { loop: 1, root: .4 }; const calm = AC && !(o.v > .2 || op.carry || op.jump || op.dance || op.up || op.wave || o.pain > 0 || o.talks || o.inn || o.fire) && o.g.parent === AC.scene; o.idl = calm ? (o.idl || 0) + dt : 0; if (!calm && o.act) { AC.release(o); o.act = null; }
  if (o.v > .4 || op.carry || op.jump) k = null; else if (o.pain > 0 && has('hit')) { k = 'hit'; l = { root: .3, rate: 1.4 }; } else if (op.dance) k = o.dk ||= DANCES[Math.random() * DANCES.length | 0]; else if (op.up) k = first('cheer', 'clap'); else if (op.wave) k = first('wave'); else if (calm && o.idl > 1.2) { o.at = (o.at || 0) - dt; if (!o.act || o.at <= 0) { o.act = AC.free(o); o.at = AC.ACTS[o.act][2] * (.8 + Math.random() * .6); } k = AC.ACTS[o.act][0]; if (AC.FACE[o.act] && !o.talks) o.face.set(AC.FACE[o.act]); } else if (o.talks) k = o.tk ||= pick(['talk1', 'talk2', 'laugh'].filter(has));
  if (!op.dance) o.dk = null; if (!o.talks) o.tk = null; if (k && has(k)) { if (m.k !== k) m.play(k, { ...l, at: l.loop ? Math.random() * C[k].dur : 0 }); } else m.stop(); if (m.step(dt)) m.apply(o.b, o.legs, o.arms, null); if (o.act && !o.hold) o.hold = new AC.Hold({ g: o.g, body: o.b, arms: o.arms, sh: 1.12, top: 1.75, y0: 1.13, k: .8 }); if (o.hold) { o.hold.set(o.act || null); o.hold.step(dt, m); } }
