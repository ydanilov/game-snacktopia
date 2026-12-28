// game: what is saved, pickups, messages, quests counter
import { THREE, V, U, scene, rand, clamp, sfx, burst, puff, plain, M, icon, I } from './core.js';
import { H, ground, mesh, group, cyl, rbox, stuffGeo } from './world.js';
const KEY = 'snacktopia-v1';
export const fresh = () => ({ v: 1, mat: { cookie: 0, cheese: 0, noodle: 0, cream: 0 }, coins: 0, hearts: 5, weapon: 0, build: {}, bank: {}, deco: [], res: {}, q: {}, gold: [], hat: '', fit: '', skin: 'russet', own: { butter: 1, russet: 1 }, pet: '', boss: {}, moves: {}, intro: 0, tips: {}, done: 0, play: 0, kills: 0, snd: 1, gfx: 2, arms: {}, tool: 'pan', rides: {}, petx: {}, pethat: {}, mem: 0, raidN: 0 });
export let S = fresh();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.v === 1) S = { ...fresh(), ...o }; } catch { }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
export const wipe = () => { try { localStorage.removeItem(KEY); } catch { } noSave.v = true; location.reload(); }; export const noSave = { v: false };
export const $ = id => document.getElementById(id);
export const MATN = { cookie: 'cookies', cheese: 'cheese', noodle: 'noodles', cream: 'ice cream', coins: 'coins' };
const coinG = plain(0xffb81c, { metalness: .55, roughness: .3, emissive: 0xc06a00, emissiveIntensity: .25 }), coinG2 = plain(0xe0900c, { metalness: .5, roughness: .4 });
export const coinMesh = () => group(mesh(cyl(.26, .26, .05, 28), coinG2, 0, 0, 0, 1.571), mesh(new THREE.TorusGeometry(.235, .03, 8, 30), coinG), mesh(cyl(.13, .13, .08, 6), coinG, 0, 0, 0, 1.571));
export const heartMesh = () => mesh(rbox(.4, .26, .4, .06), plain(0xffd95a, { clearcoat: 1, roughness: .2 }));
export const ico = k => icon(k, () => k === 'coins' ? coinMesh() : k === 'heart' ? heartMesh() : group(...stuffGeo[k]().map(([g, m]) => mesh(g, m))));
export const img = (k, n = 26) => `<img src="${ico(k)}" width="${n}" height="${n}" alt="">`;
export const costHtml = c => Object.entries(c).map(([k, n]) => `<span class="${has({ [k]: n }) ? '' : 'no'}">${img(k, 24)}${n}</span>`).join('');
export const has = c => Object.entries(c).every(([k, n]) => (k === 'coins' ? S.coins : S.mat[k]) >= n);
export const pay = c => { for (const k in c) k === 'coins' ? S.coins -= c[k] : S.mat[k] -= c[k]; hud.dirty = true; };
export const hud = { dirty: true };
export function gain(k, n) { if (k === 'coins') S.coins += n; else S.mat[k] += n; hud.dirty = true; floatUp(k, n); }
const fl = {}; function floatUp(k, n) { let f = fl[k]; if (f && f.t > performance.now()) { f.n += n; f.e.lastChild.textContent = '+' + f.n; f.t = performance.now() + 1300; return; } const e = document.createElement('div'); e.className = 'gain'; e.innerHTML = img(k, 30) + '<b>+' + n + '</b>'; $('gains').append(e); f = fl[k] = { e, n, t: performance.now() + 1300 }; const iv = setInterval(() => { if (performance.now() > f.t) { clearInterval(iv); e.classList.add('out'); setTimeout(() => e.remove(), 300); if (fl[k] === f) delete fl[k]; } }, 200); }
let tt; export function toast(t, ms = 3200) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); }
let bt; export function big(t, sub = '', ms = 2600) { const e = $('big'); e.innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = t; b.textContent = sub; e.append(a, b); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(bt); bt = setTimeout(() => e.classList.remove('on'), ms); }
// key names on screen follow whatever you used last
const NM = { use: ['E', '△', 'USE'], bonk: ['click or J', '□', 'BONK'], throw: ['F or right click', 'R2', 'THROW'], jump: ['Space', '✕', 'JUMP'], roll: ['Shift', '○', 'ROLL'], fries: ['Q', 'L1', 'FRIES'], mash: ['C', 'R1', 'MASH'], jacket: ['V', 'L2', 'FOIL'], swap: ['G or 1 to 5', 'D-pad left', 'SWAP'], hot: ['R', 'D-pad right', 'HOT'], tots: ['T', 'D-pad down', 'TOTS'], build: ['B', 'D-pad up', 'BUILD'], turn: ['R', 'D-pad right', 'TURN'] };
export const key = b => NM[b][I.dev === 'pad' ? 1 : I.dev === 'touch' ? 2 : 0];
// ---------- quest counters ----------
export const evs = []; export function ev(n, k = 1) { for (const f of evs) f(n, k); }
// ---------- pickups ----------
export const loot = [];
export function drop(x, y, z, n, type = 'coins') { const each = type === 'coins' ? Math.max(1, Math.ceil(n / 8)) : 1; while (n > 0) { const k = Math.min(each, n); n -= k; if (loot.length > 90) { gain(type === 'heart' ? 'coins' : type, k); continue; } const m = type === 'heart' ? heartMesh() : coinMesh(); m.position.set(x, y + .5, z); scene.add(m); loot.push({ m, p: m.position, v: V(rand(-4, 4), rand(5, 8), rand(-4, 4)), k, type, t: 0, on: true }); } }
export function stepLoot(dt, P, heal) { for (let i = loot.length - 1; i >= 0; i--) { const l = loot[i]; l.t += dt; const d = l.p.distanceTo(P.pos); if (l.t > .5 && d < 4.2 && !P.dead) { l.p.lerp(V(P.pos.x, P.pos.y + 1, P.pos.z), 1 - Math.exp(-11 * dt)); if (d < 1.5) { if (l.type === 'heart') { heal(1); sfx.get(); } else { gain('coins', l.k); sfx.coin(); } l.on = false; scene.remove(l.m); loot.splice(i, 1); continue; } } else { l.v.y -= 20 * dt; l.p.addScaledVector(l.v, dt); const h = Math.max(ground(l.p.x, l.p.z, l.p.y), 0) + .35; if (l.p.y < h) { l.p.y = h; l.v.y *= -.45; l.v.x *= .7; l.v.z *= .7; if (Math.abs(l.v.y) < 1) l.v.set(0, 0, 0); } } l.m.rotation.z += dt * 3; l.m.rotation.y += dt * 2; if (l.t > 45) { scene.remove(l.m); loot.splice(i, 1); } } }

export { MATN as GMN };
