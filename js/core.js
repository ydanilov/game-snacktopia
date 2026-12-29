// core: renderer, photo textures, materials, post effects, sound, input, particles
import * as THREE from 'three';
export { THREE };
// every lit thing gets: shine that follows the photo, a rim of light at its edge, and light that shines through soft food
{ const K = THREE.ShaderChunk; K.roughnessmap_fragment += `
#if defined(STANDARD) && defined(USE_MAP) && !defined(USE_ROUGHNESSMAP)
{float pl=dot(sampledDiffuseColor.rgb,vec3(.3,.59,.11));roughnessFactor=clamp(roughnessFactor*mix(1.25,.74,smoothstep(.12,.85,pl)),.05,1.);}
#endif
`; K.lights_fragment_end += `
#if defined(STANDARD) && NUM_DIR_LIGHTS > 0
{vec3 sD=directionalLights[0].direction,sC=directionalLights[0].color*RECIPROCAL_PI;float fr=pow(1.-saturate(dot(normal,geometryViewDir)),3.2),bk=saturate(dot(geometryViewDir,-sD)*.55+.45);
reflectedLight.directDiffuse+=sC*fr*(.1+bk*bk*.55)*mix(material.diffuseColor,vec3(1.),.3)*saturate(normal.y*.3+.8)*(.06+.94*smoothstep(.004,.09,dot(material.diffuseColor,vec3(.333))));
#ifdef SSS
float wr=saturate((dot(normal,sD)+.55)/1.55),tr=pow(saturate(dot(geometryViewDir,-normalize(sD+normal*.4))),3.);reflectedLight.directDiffuse+=sC*material.diffuseColor*sqrt(material.diffuseColor+.001)*(wr*.22+tr*1.1)*float(SSS);
#endif
}
#endif
`; }
const SOFT = { cheese: .7, cheesetop: .5, leaf: 1., cream: .55, straw: .6, strawb: .5, mash: .5, bread: .3, pasta: .7, pancake: .3, fry: .5, chip: .8, popcorn: .4, bacon: .5 }, soft = (m, k) => { if (k) m.defines = { ...m.defines, SSS: k.toFixed(2) }; return m; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export function noise(x, y = 0, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const L = lerp;
  return L(L(L(h3(X, Y, Z), h3(X + 1, Y, Z), u), L(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), L(L(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), L(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}
export const fbm = (x, y = 0, z = 0) => noise(x, y, z) * .55 + noise(x * 2.1 + 9, y * 2.1, z * 2.1) * .28 + noise(x * 4.3, y * 4.3 + 5, z * 4.3) * .15;

export const TOUCH = matchMedia('(pointer:coarse)').matches || /[?&]touch/.test(location.search);
export const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(52, 1, .15, 900);
export const U = { t: { value: 0 }, snow: { value: 0 } };

// ---------- light and sky ----------
export const sun = new THREE.DirectionalLight(0xfff0d8, 3.4), hemi = new THREE.HemisphereLight(0xb4d4ff, 0xc89a62, .7);
sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 220 });
scene.add(sun, sun.target, hemi);
scene.fog = new THREE.Fog(0xdfe9ee, 90, 420);
export const skyU = { top: { value: new THREE.Color(.16, .42, .82) }, bot: { value: new THREE.Color(.83, .92, .98) }, sunD: { value: V(.4, .7, .5) }, sunC: { value: new THREE.Color(1, .9, .7) }, t: U.t, night: { value: 0 }, gold: { value: 0 }, pw: { value: 0 }, pd: { value: 0 }, tD: { value: null }, tG: { value: null }, tN: { value: null } };
export const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,bot,sunD,sunC;uniform float t,night,gold,pw,pd;uniform sampler2D tD,tG,tN;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(bot,top,pow(y,.55));
  float s=max(dot(v,normalize(sunD)),0.);c+=sunC*(pow(s,900.)*14.+pow(s,60.)*.35+pow(s,8.)*.13)*(1.-night*.7);
  if(v.y>.02){vec2 p=v.xz/(v.y+.18)*1.5+t*.006;float f=fb(p),g=fb(p+normalize(sunD.xz+.001)*.16);float m=smoothstep(.47,.72,f);
  vec3 cl=mix(vec3(1.02,1.,.97),vec3(.72,.74,.82),clamp((g-.35)*1.7,0.,1.))*(1.-night*.8);cl+=sunC*pow(s,6.)*.3;c=mix(c,cl,m*smoothstep(.02,.2,v.y)*.92);
  vec2 q=floor(v.xz/(v.y+.4)*130.);c+=step(.9965,h(q))*night*(1.-m)*1.4;}
  if(pw>0.){float el=asin(clamp(v.y,-1.,1.))/1.36;vec2 q=vec2(atan(v.z,v.x)/6.28318*2.+t*.0007,clamp(el*.96+.02,.004,.996));float ng=smoothstep(.15,.8,night);vec3 pc=mix(texture2D(tD,q).rgb*1.12,texture2D(tG,q).rgb*1.35,gold);pc=mix(pc,texture2D(tN,q).rgb*.85,ng);pc=mix(pc,mix(top,pc,.25),smoothstep(.72,1.,el));pc=mix(bot,pc,smoothstep(-.02,.09,el));pc+=sunC*(pow(s,900.)*14.+pow(s,60.)*.45+pow(s,8.)*.16)*(1.-night*.7);pc=mix(pc,pc*vec3(.5,.28,.2),pd);c=mix(c,pc,pw);}
  gl_FragColor=vec4(c,1.);}`
})); sky.frustumCulled = false; scene.add(sky);
const pm = new THREE.PMREMGenerator(renderer);
export function bakeEnv() {
  const s = new THREE.Scene(), m = sky.clone(); s.add(m);
  const g = new THREE.Mesh(new THREE.CircleGeometry(600, 24), new THREE.MeshBasicMaterial({ color: 0xb08a5a })); g.rotation.x = -Math.PI / 2; g.position.y = -14; s.add(g);
  const old = scene.environment; scene.environment = pm.fromScene(s, .015, .1, 900).texture; if (old) old.dispose();
}

// ---------- textures from real food photos ----------
const loader = new THREE.TextureLoader(), cache = {}, waits = [];
export const loadState = { n: 0, done: 0 };
export function photo(name, rx = 1, ry = rx) {
  const k = name + rx + '_' + ry; if (cache[k]) return cache[k];
  let base = cache[name];
  if (!base) {
    loadState.n++; let ok; waits.push(new Promise(r => ok = r));
    base = cache[name] = loader.load('img/' + name + '.jpg', t => { loadState.done++; for (const c of base.kids) { c.image = t.image; c.needsUpdate = true; } ok(); }, undefined, () => { loadState.done++; console.warn('no texture', name); ok(); });
    base.kids = []; set(base, 1, 1);
  }
  if (rx === 1 && ry === 1) return cache[k] = base;
  const c = base.clone(); set(c, rx, ry); base.kids.push(c); return cache[k] = c;
}
function set(t, x, y) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
export const loaded = () => Promise.all(waits);
// pictures made for the horizon
export function pic(name, wrap = 1000) { loadState.n++; let ok; waits.push(new Promise(r => ok = r)); const t = loader.load('img/' + name + '.webp', () => { loadState.done++; ok(); }, undefined, () => { loadState.done++; ok(); }); t.wrapS = wrap; t.wrapT = 1001; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
skyU.tD.value = pic('sky_day', 1002); skyU.tG.value = pic('sky_gold', 1002); skyU.tN.value = pic('sky_night', 1002);
const mcache = {};
// one material per photo: the photo is the colour, and its brightness is also used for bumps
export function mat(name, o = {}) {
  const key = name + JSON.stringify(o); if (mcache[key]) return mcache[key];
  const { rep = 1, repY = rep, bump = 1, phys, ...rest } = o, map = photo(name, rep, repY);
  const p = { map, bumpMap: map, bumpScale: bump * 2, roughness: .72, ...rest };
  return mcache[key] = soft(phys || rest.clearcoat || rest.sheen ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p), SOFT[name]);
}
export function plain(color, o = {}) { const key = 'p' + color + JSON.stringify(o); return mcache[key] ||= (o.clearcoat || o.sheen || o.transmission) ? new THREE.MeshPhysicalMaterial({ color, roughness: .5, ...o }) : new THREE.MeshStandardMaterial({ color, roughness: .5, ...o }); }
export const black = new THREE.MeshStandardMaterial({ color: 0x070605, roughness: .62, envMapIntensity: .35 });
export const M = {
  get glaze() { return plain(0xf08bb0, { clearcoat: 1, clearcoatRoughness: .12, roughness: .35 }); },
  get white() { return plain(0xfff6e8, { roughness: .45, clearcoat: .5, clearcoatRoughness: .3 }); },
  get choc() { return plain(0x3a1c0e, { clearcoat: .8, clearcoatRoughness: .25, roughness: .4 }); },
  get gold() { return plain(0xffc23a, { metalness: .85, roughness: .24, emissive: 0xff8a00, emissiveIntensity: .22 }); },
  get steel() { return plain(0xc8ccd2, { metalness: 1, roughness: .28 }); },
  get iron() { return plain(0x2b2b2e, { metalness: .8, roughness: .45 }); },
  get leaf() { return soft(plain(0x4f8a26, { roughness: .55, side: 2 }), 1); },
  get jelly() { return soft(plain(0xe2263a, { roughness: .08, clearcoat: 1, transparent: true, opacity: .82 }), 1); },
};
let foilT; export function foil() {
  if (!foilT) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(5); g.fillStyle = '#888'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) { const x = r() * 256, y = r() * 256, s = 10 + r() * 40; g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${.05 + r() * .22})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * s * 2, y + (r() - .5) * s * 2); g.lineTo(x + (r() - .5) * s * 2, y + (r() - .5) * s * 2); g.fill(); }
    foilT = new THREE.CanvasTexture(c); foilT.wrapS = foilT.wrapT = 1000;
  }
  return mcache.foil ||= new THREE.MeshStandardMaterial({ color: 0xe4e7ec, metalness: 1, roughness: .24, bumpMap: foilT, bumpScale: 7, side: 2 });
}

// ---------- post: soft macro blur, glow, film colours ----------
const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); tri.frustumCulled = false;
const ps = new THREE.Scene(); ps.add(tri); const pc = new THREE.OrthographicCamera();
const VS = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n#define vU u\n' + fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
const un = v => ({ value: v });
const pDown = pass(`uniform sampler2D a;uniform vec2 p;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(a,u+o*p).rgb,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));c*=th>0.?max(l-th,0.)/max(l,.001):1.;gl_FragColor=vec4(c,1.);}`, { a: un(null), p: un(new THREE.Vector2()), th: un(0) });
const pUp = pass(`uniform sampler2D a,b;uniform vec2 p;void main(){vec3 c=texture2D(a,u).rgb*4.;c+=(texture2D(a,u+vec2(p.x,0.)).rgb+texture2D(a,u-vec2(p.x,0.)).rgb+texture2D(a,u+vec2(0.,p.y)).rgb+texture2D(a,u-vec2(0.,p.y)).rgb)*2.;c+=texture2D(a,u+p).rgb+texture2D(a,u-p).rgb+texture2D(a,u+vec2(p.x,-p.y)).rgb+texture2D(a,u+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(texture2D(b,u).rgb+c/16.,1.);}`, { a: un(null), b: un(null), p: un(new THREE.Vector2()) });
const pDof = pass(`uniform sampler2D a;uniform vec2 p;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<22;i++){float f=float(i),r=sqrt((f+.5)/22.),g=f*2.39996;vec3 c=min(texture2D(a,u+vec2(cos(g),sin(g))*r*p).rgb,vec3(6.));float k=1.+dot(c,vec3(.3));s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`, { a: un(null), p: un(new THREE.Vector2()) });
const pAO = pass(`uniform sampler2D z;uniform float nr,fr;uniform vec2 tn;
 float D(vec2 q){float d=texture2D(z,q).r;return nr*fr/(fr-d*(fr-nr));}vec3 P(vec2 q){float d=D(q);return vec3((q*2.-1.)*tn*d,-d);}
 void main(){vec3 p=P(u);if(-p.z>90.){gl_FragColor=vec4(1.);return;}vec2 e=1./vec2(textureSize(z,0));vec3 a=P(u+vec2(e.x*1.5,0.))-p,b=p-P(u-vec2(e.x*1.5,0.)),c=P(u+vec2(0.,e.y*1.5))-p,d=p-P(u-vec2(0.,e.y*1.5));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float r=.95,o=0.,h=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00583))))*6.283;vec2 s=r/(-p.z*tn*2.);s=min(s,vec2(.12));for(int i=0;i<14;i++){float f=(float(i)+.6)/14.,g=float(i)*2.39996+h;vec3 q=P(u+vec2(cos(g),sin(g))*s*f)-p;float l=length(q);o+=max(0.,dot(n,q)/(l+.02)-.12)*smoothstep(r*1.5,r*.3,l);}
 gl_FragColor=vec4(vec3(clamp(1.-o/14.*2.1,0.,1.)),1.);}`, { z: un(null), nr: un(.15), fr: un(900), tn: un(new THREE.Vector2()) });
const pGod = pass(`uniform sampler2D z,a;uniform vec2 s;uniform float k;void main(){vec2 d=(s-u)/26.*.94;vec2 q=u+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);float w=1.;vec3 c=vec3(0.);for(int i=0;i<26;i++){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float m=step(.99999,texture2D(z,q).r);c+=min(texture2D(a,q).rgb,vec3(3.))*m*w*smoothstep(.75,.0,length(q-s));}w*=.955;q+=d;}gl_FragColor=vec4(c/26.*k,1.);}`, { z: un(null), a: un(null), s: un(new THREE.Vector2()), k: un(0) });
const pFin = pass(`uniform sampler2D a,b,g,z,ao;uniform float nr,fr,foc,dof,t,hurt,bl,sep,white,wet,fog,spd,gold,asp,sharp;uniform sampler2D gd;uniform vec3 sunD,sunC,fogC;uniform mat4 cw;uniform vec2 tn;uniform vec4 sw,hz;
 vec3 aces(vec3 x){x*=.82;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 uu=u;if(hz.w>0.){vec2 v=(uu-hz.xy)*vec2(asp,1.);float m=(1.-smoothstep(.2,1.,length(v*vec2(1.6,.8)-vec2(0.,hz.z*.35))/hz.z))*hz.w;uu+=vec2(sin(uu.y*160.+t*17.)+sin(uu.y*71.-t*11.),sin(uu.x*110.+t*13.))*.0016*m;}if(sw.w>0.){vec2 v=(uu-sw.xy)*vec2(asp,1.);float l=length(v),w=exp(-pow((l-sw.z)*16.,2.))*sw.w;uu-=v/max(l,.001)*w*.035/vec2(asp,1.);}
 vec3 c=texture2D(a,uu).rgb;if(sharp>0.){vec2 e=1./vec2(textureSize(a,0));vec3 n=texture2D(a,uu+vec2(e.x,0.)).rgb+texture2D(a,uu-vec2(e.x,0.)).rgb+texture2D(a,uu+vec2(0.,e.y)).rgb+texture2D(a,uu-vec2(0.,e.y)).rgb;vec3 d=c-n*.25;c=max(c+clamp(d*sharp,-.12,.12),0.);}
 if(spd>.01){vec2 v=uu-vec2(.5,.46);float e=smoothstep(.16,.62,length(v*vec2(1.,.9)))*spd;vec3 s=c;for(int i=1;i<9;i++)s+=min(texture2D(a,uu-v*e*.17*float(i)/8.).rgb,vec3(8.));c=mix(c,s/9.,smoothstep(0.,.12,e));}
 if(dof>0.){vec2 e=1./vec2(textureSize(ao,0));float o=0.;for(int i=0;i<9;i++)o+=texture2D(ao,uu+vec2(float(i%3)-1.,float(i/3)-1.)*e*1.3).r;c*=mix(vec3(1.),vec3(o/9.)*vec3(1.,.98,.95)+vec3(.0,.01,.03)*(1.-o/9.),.9);float d=texture2D(z,uu).r;d=nr*fr/(fr-d*(fr-nr));float k=d>foc?smoothstep(foc*1.7,foc*7.5,d)*(d>850.?.28:.8):smoothstep(foc*.45,foc*.12,d);c=mix(c,texture2D(b,uu).rgb,k*dof);
 if(fog>0.){vec3 vd=vec3((uu*2.-1.)*tn,-1.);vec3 wd=normalize((cw*vec4(vd,0.)).xyz);float sky=step(.99999,texture2D(z,uu).r),L=d*length(vd);float y0=cw[3].y,y1=y0+wd.y*L;float ym=max(min(y0,y1),0.);float hf=exp(-max((y0+y1)*.5-1.,0.)*.085);float am=(1.-exp(-L*.0075))*hf*(1.-sky);float sa=max(dot(wd,sunD),0.);vec3 fc=mix(fogC,sunC*1.5,pow(sa,5.)*.75);c=mix(c,fc,am*.3*fog);c+=sunC*pow(sa,14.)*(1.-exp(-L*.012))*.2*fog*(1.-sky*.6);}
 c+=texture2D(gd,uu).rgb*sunC;}
 c+=texture2D(g,uu).rgb*bl;c=aces(c);{float q=dot(c,vec3(.3,.6,.1));c+=mix(vec3(-.016,-.012,.004),vec3(.022,.008,-.02),smoothstep(.05,.7,q))*(1.+gold*.9);c=max(c,0.);c=mix(c,c*c*(3.-2.*c),.38);}float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.12);
 if(sep>0.){vec3 s=vec3(l*1.12,l*.93,l*.68);c=mix(c,s*1.05,sep*.8);}c=mix(c,vec3(1.,.98,.93),white);vec2 q=uu-.5;c*=1.-sep*smoothstep(.12,.55,dot(q,q)*1.9)*.8;c*=1.-dot(q,q)*.42;c=mix(c,vec3(.75,.06,.03),hurt*smoothstep(.1,.6,dot(q,q)*1.6));
 c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(c,1.);}`, { a: un(null), b: un(null), g: un(null), z: un(null), nr: un(.15), fr: un(900), foc: un(9), dof: un(1), t: un(0), hurt: un(0), bl: un(.1), ao: un(null), sep: un(0), white: un(0), wet: un(0), fog: un(0), spd: un(0), gold: un(0), asp: un(1), sharp: un(.5), gd: un(null), sunD: un(new THREE.Vector3(0, 1, 0)), sunC: un(new THREE.Color()), fogC: un(new THREE.Color()), cw: un(new THREE.Matrix4()), tn: un(new THREE.Vector2()), sw: un(new THREE.Vector4()), hz: un(new THREE.Vector4()) });
export const FX = { focus: 9, hurt: 0, q: 2, sep: 0, white: 0, fog: 0, rays: 0, spd: 0, gold: 0, sw: { p: V(), t: 9, k: 0 }, hz: { p: V(), k: 0, r: 1 } };
let RT, half, aoT, gdT, ups = [], downs = [];
let shN = 0; /* sun shadows are redrawn every second frame */
export function setQuality(q) { FX.q = q; sun.shadow.mapSize.setScalar(q > 1 ? 2048 : 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } resize(); }
export function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  const pr = Math.min(devicePixelRatio, FX.q > 1 ? 1.6 : FX.q ? 1.1 : .8); renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 66 : 52; camera.updateProjectionMatrix();
  const W = Math.max(2, w * pr | 0), H = Math.max(2, h * pr | 0); for (const r of [RT, half, aoT, gdT, ...ups, ...downs]) r?.dispose();
  const o = { type: THREE.HalfFloatType, depthBuffer: false };
  RT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: FX.q > 1 ? 4 : FX.q ? 2 : 0, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  half = new THREE.WebGLRenderTarget(W >> 1, H >> 1, o); aoT = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false }); gdT = new THREE.WebGLRenderTarget(W >> 2, H >> 2, o); ups = []; downs = [];
  for (let i = 1; i < 6; i++) { const a = Math.max(2, W >> i), b = Math.max(2, H >> i); downs.push(new THREE.WebGLRenderTarget(a, b, o)); ups.push(new THREE.WebGLRenderTarget(a, b, o)); }
}
const SP = V(), SQ = V(); let gdwas = true;
function blit(m, to) { tri.material = m; renderer.setRenderTarget(to); renderer.render(ps, pc); }
export function draw() {
  const vw = FX.view, cam = vw ? vw.camera : camera; if (!vw) sky.position.copy(camera.position); renderer.shadowMap.autoUpdate = !!vw || !(shN++ & 1); renderer.setRenderTarget(RT); renderer.render(vw ? vw.scene : scene, cam); renderer.shadowMap.autoUpdate = true;
  let src = RT, gdon; const q = FX.q > 0, f = pFin.uniforms;
  if (q) {
    downs.forEach((d, i) => { pDown.uniforms.a.value = src.texture; pDown.uniforms.p.value.set(.5 / src.width, .5 / src.height); pDown.uniforms.th.value = i ? 0 : 1.15; blit(pDown, d); src = d; });
    let a = downs[4]; for (let i = 3; i >= 0; i--) { pUp.uniforms.a.value = a.texture; pUp.uniforms.b.value = downs[i].texture; pUp.uniforms.p.value.set(1 / a.width, 1 / a.height); blit(pUp, ups[i]); a = ups[i]; }
    pDof.uniforms.a.value = RT.texture; const r = .0085; pDof.uniforms.p.value.set(r / cam.aspect, r); blit(pDof, half); const ty = Math.tan(cam.fov * Math.PI / 360); pAO.uniforms.z.value = RT.depthTexture; pAO.uniforms.tn.value.set(ty * cam.aspect, ty); blit(pAO, aoT); f.tn.value.set(ty * cam.aspect, ty); f.cw.value.copy(cam.matrixWorld); f.fog.value = vw ? 0 : FX.fog; const d = f.sunD.value.copy(skyU.sunD.value).normalize(); f.sunC.value.copy(skyU.sunC.value); if (scene.fog) f.fogC.value.copy(scene.fog.color);
    SP.copy(d).multiplyScalar(100).add(cam.position).project(cam); cam.getWorldDirection(SQ); const fr = SQ.dot(d), k = vw || fr < .05 ? 0 : FX.rays * clamp((fr - .05) * 2.5, 0, 1); gdon = k > .01; if (gdon) { const g = pGod.uniforms; g.z.value = RT.depthTexture; g.a.value = downs[1].texture; g.s.value.set(SP.x * .5 + .5, SP.y * .5 + .5); g.k.value = k; blit(pGod, gdT); } else if (gdwas) { renderer.setRenderTarget(gdT); renderer.clear(); } gdwas = gdon;
  }
  { const w = FX.sw; w.t += 1 / 60; if (w.t < .45 && !vw) { SP.copy(w.p).project(cam); f.sw.value.set(SP.x * .5 + .5, SP.y * .5 + .5, w.t * 1.9, w.k * (1 - w.t / .45) * (SP.z < 1 ? 1 : 0)); } else f.sw.value.w = 0; const z = FX.hz; if (z.k > .01 && !vw && q) { SP.copy(z.p).project(cam); const d = SQ.copy(z.p).distanceTo(cam.position); f.hz.value.set(SP.x * .5 + .5, SP.y * .5 + .5, z.r / Math.max(d, 1), SP.z < 1 ? z.k : 0); } else f.hz.value.w = 0; } f.gd.value = gdT.texture; f.asp.value = cam.aspect; f.spd.value = q && !vw ? FX.spd : 0; f.gold.value = FX.gold; f.sharp.value = q ? .55 : 0; f.a.value = RT.texture; f.b.value = half.texture; f.g.value = ups[0].texture; f.z.value = RT.depthTexture; f.dof.value = q ? 1 : 0; f.bl.value = q ? .13 : 0; f.foc.value = FX.focus; f.hurt.value = FX.hurt; f.t.value = U.t.value % 10; f.ao.value = aoT.texture; f.sep.value = FX.sep; f.white.value = FX.white; blit(pFin, null);
}
// small pictures of 3D things for menus
const iconC = {}; export function icon(key, make) {
  if (iconC[key]) return iconC[key];
  const s = new THREE.Scene(); s.environment = scene.environment; const o = make(); s.add(o); const L = new THREE.DirectionalLight(0xfff6ea, 2.1); L.position.set(3, 5, 4); s.add(L, new THREE.AmbientLight(0xffffff, .32)); s.environmentIntensity = .55;
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V()), r = b.getSize(V()).length() / 2 || 1, cam = new THREE.PerspectiveCamera(30, 1, .01, 200); cam.position.copy(c).add(V(.55, .45, 1).normalize().multiplyScalar(r * 3.75)); cam.lookAt(c);
  const N = 128, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), buf = new Uint8Array(N * N * 4), pc0 = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha();
  renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf); renderer.setRenderTarget(null); renderer.setClearColor(pc0, pa); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = ((N - 1 - y) * N + x) * 4, j = (y * N + x) * 4; const c3 = [0, 1, 2].map(k => Math.pow(buf[i + k] / 255, .4545)), lu = c3[0] * .3 + c3[1] * .59 + c3[2] * .11; for (let k = 0; k < 3; k++) { let q = lu + (c3[k] - lu) * 1.22; q = q + (q * q * (3 - 2 * q) - q) * .45; im.data[j + k] = 255 * Math.max(0, Math.min(1, q)); } im.data[j + 3] = buf[i + 3]; }
  g.putImageData(im, 0, 0); return iconC[key] = cv.toDataURL();
}

// ---------- particles ----------
const PN = 420, pg = (() => { const g = new THREE.IcosahedronGeometry(.5, 2), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 11 + y * 7) * .13 + Math.sin(z * 13 - y * 9) * .11; p.setXYZ(i, x * k, y * k, z * k); n.setXYZ(i, x * 2 + Math.cos(x * 11 + y * 7) * .3, y * 2, z * 2 + Math.cos(z * 13) * .3); } return g; })(), pmesh = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ roughness: .7 }), PN);
pmesh.frustumCulled = false; pmesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pmesh);
const P = [], dm = new THREE.Object3D(), dc = new THREE.Color(); let pi = 0;
for (let i = 0; i < PN; i++) { P.push({ l: 0, p: V(), v: V(), r: V() }); pmesh.setColorAt(i, dc.set(1, 1, 1)); }
export function burst(x, y, z, col, n = 12, sp = 5, size = .2, up = 3, life = 1) {
  const cs = Array.isArray(col) ? col : [col];
  for (let i = 0; i < n; i++) { const q = P[pi], a = rand(6.28), b = rand(sp); q.p.set(x, y, z); q.v.set(Math.cos(a) * b, up * rand(.5, 1.5), Math.sin(a) * b); q.r.set(rand(6), rand(6), 0); q.l = q.L = life * rand(.6, 1.2); q.s = size * rand(.5, 1.4); pmesh.setColorAt(pi, dc.set(pick(cs))); pi = (pi + 1) % PN; }
  pmesh.instanceColor.needsUpdate = true;
}
const sc = document.createElement('canvas'); sc.width = sc.height = 64; { const g = sc.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
export const softT = new THREE.CanvasTexture(sc);
const PF = []; for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softT, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); PF.push({ s, l: 0, v: V() }); } let pf = 0;
export function puff(x, y, z, o = {}) { const q = PF[pf++ % 90]; q.s.visible = true; q.s.position.set(x, y, z); q.s.material.color.set(o.c ?? 0xffffff); q.s.material.blending = o.add ? 2 : 1; q.a = o.a ?? .5; q.l = q.L = o.l ?? 1; q.z = o.s ?? 1; q.g = o.g ?? 1.5; q.v.set(o.vx ?? rand(-.4, .4), o.vy ?? 1, o.vz ?? rand(-.4, .4)); }
export function fxTo(s) { s ||= scene; s.add(pmesh); for (const q of PF) { s.add(q.s); q.l = 0; q.s.visible = false; } for (const q of P) q.l = 0; }
export function stepFx(dt, H) {
  for (let i = 0; i < PN; i++) { const q = P[i]; if (q.l > 0) { q.l -= dt; q.v.y -= 16 * dt; q.p.addScaledVector(q.v, dt); const g = H(q.p.x, q.p.z) + .05; if (q.p.y < g) { q.p.y = g; q.v.y *= -.35; q.v.x *= .6; q.v.z *= .6; } q.r.x += dt * 5; dm.position.copy(q.p); dm.rotation.set(q.r.x, q.r.y, 0); dm.scale.setScalar(q.l > 0 ? q.s * Math.min(1, q.l / q.L * 2.5) : 0); dm.updateMatrix(); pmesh.setMatrixAt(i, dm.matrix); q.on = 1; } else if (q.on !== 0) { q.on = 0; dm.scale.setScalar(0); dm.updateMatrix(); pmesh.setMatrixAt(i, dm.matrix); } }
  pmesh.instanceMatrix.needsUpdate = true;
  for (const q of PF) if (q.l > 0) { q.l -= dt; const k = 1 - q.l / q.L; q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(q.z * (1 + k * q.g)); q.s.material.opacity = q.a * Math.sin(Math.min(1, k * 4) * 1.57) * (1 - k); if (q.l <= 0) q.s.visible = false; }
}

// ---------- sound (all made in code) ----------
let ac, master, mus, nb; export const SND = { on: true, tune: 'village' };
export function audioOn() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ac.createGain(); master.gain.value = SND.on ? .55 : 0; const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .3; mus.connect(master);
  nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setSound(v) { SND.on = v; if (master) master.gain.value = v ? .55 : 0; }
function tone(f0, f1, d, type = 'sine', g = .3, when = 0, out = master) { if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + .05); }
function hiss(d, f, q = 1, g = .3, type = 'bandpass', f1 = f, when = 0) { if (!ac) return; const t = ac.currentTime + when, s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(a); a.connect(master); s.start(t, Math.random() * .5); s.stop(t + d + .05); }
export const sfx = {
  step: () => hiss(.05, 900 + rand(500), 1.5, .07), jump: () => tone(230, 520, .16, 'sine', .25), land: () => hiss(.09, 260, 1, .3, 'lowpass'),
  swing: () => hiss(.16, 700, 1, .2, 'bandpass', 1900), bonk: () => { tone(520, 170, .22, 'triangle', .4); hiss(.06, 1800, 1, .25); }, pan: () => { tone(840, 800, .5, 'triangle', .22); tone(1330, 1300, .35, 'sine', .14); hiss(.05, 2500, 1, .3); },
  crunch: () => { for (let i = 0; i < 4; i++) hiss(.05, 1400 + rand(1800), 2, .3, 'bandpass', 900, i * .035); }, splat: () => { hiss(.14, 500, .8, .45, 'lowpass', 180); tone(190, 70, .12, 'sine', .3); }, throw: () => hiss(.14, 500, 1.4, .2, 'bandpass', 1300),
  coin: () => { tone(1050, 1050, .07, 'sine', .15); tone(1570, 1570, .16, 'sine', .15, .06); }, get: () => { tone(620, 940, .1, 'sine', .15); }, fart: () => { tone(rand(90, 130), rand(50, 70), rand(.18, .34), 'sawtooth', .22); hiss(.22, 260, 1, .22, 'lowpass', 90); }, door: () => { tone(150, 260, .22, 'sawtooth', .05); tone(180, 230, .18, 'triangle', .1, .06); hiss(.1, 300, 1, .3, 'lowpass', 150, .22); }, gold: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, .3, 'triangle', .2, i * .09)),
  hurt: () => { tone(420, 140, .25, 'sawtooth', .16); hiss(.1, 500, 1, .25); }, build: () => { for (let i = 0; i < 5; i++) { tone(200 + i * 70, 180 + i * 70, .09, 'square', .1, i * .08); hiss(.05, 1500, 1, .2, 'bandpass', 900, i * .08); } [523, 659, 784].forEach((f, i) => tone(f, f, .4, 'triangle', .17, .45 + i * .06)); },
  boing: () => tone(160, 640, .3, 'sine', .4), poof: () => hiss(.3, 900, .6, .3, 'lowpass', 200), talk: k => tone(260 + k * 40 + rand(90), 230 + k * 40 + rand(120), .06, 'triangle', .13), foil: () => { for (let i = 0; i < 5; i++) hiss(.03, 5000 + rand(3000), 3, .14, 'bandpass', 4000, i * .025); },
  zap: () => { for (let i = 0; i < 5; i++) { tone(rand(900, 2600), rand(60, 200), .09, 'sawtooth', .12, i * .045); hiss(.08, rand(2500, 6000), 1, .22, 'bandpass', 3000, i * .045); } }, spark: () => { tone(rand(1800, 3600), 300, .03, 'square', .035); hiss(.03, 5000, 2, .08); }, up: n => { const k = [0, 2, 4, 7, 9][n % 5] + 12 * Math.min(2, Math.floor(n / 5) % 3); const f = 440 * Math.pow(2, k / 12); tone(f, f, .09, 'triangle', .16); tone(f * 2, f * 2, .12, 'sine', .07, .03); }, pop: () => { tone(rand(300, 500), rand(900, 1300), .05, 'sine', .22); hiss(.03, 2600, 2, .14); }, alarm: () => [0, 1, 2, 3].forEach(i => { tone(i % 2 ? 660 : 880, i % 2 ? 660 : 880, .13, 'square', .11, i * .14); }),
  clang: () => { tone(1900, 1850, .5, 'triangle', .2); tone(2750, 2700, .4, 'sine', .12); }, bell: () => [1, 2.01, 2.8, 4.1].forEach((m, i) => tone(520 * m, 516 * m, 1.8 / (i + 1), 'sine', .28 / (i + 1))), roar: () => { tone(130, 48, .9, 'sawtooth', .38); hiss(.8, 420, 1, .4, 'lowpass', 90); }, slam: () => { tone(110, 32, .5, 'sine', .8); hiss(.3, 320, 1, .6, 'lowpass', 70); },
  sizzle: () => hiss(.7, 5200, .7, .12, 'highpass'), freeze: () => [2100, 2600, 3200].forEach((f, i) => tone(f, f * 1.05, .3, 'sine', .1, i * .05)), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { tone(f, f, .32, 'triangle', .24, i * .13); tone(f / 2, f / 2, .32, 'sine', .2, i * .13); }), lose: () => [440, 392, 349, 262].forEach((f, i) => tone(f, f * .97, .34, 'triangle', .2, i * .22)), boom: () => { hiss(.6, 700, .7, .4, 'lowpass', 100); tone(700, 1600, .1, 'sine', .1); }, yip: () => { tone(620, 980, .08, 'triangle', .16); tone(700, 1100, .08, 'triangle', .16, .13); }, buzz: () => tone(210, 190, .2, 'sawtooth', .04),
};
function throat(f0, f1, d, v0, v1, g = .5, when = 0, type = 'sawtooth') { if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), a = ac.createGain(), vb = ac.createOscillator(), vg = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); vb.frequency.value = 22; vg.gain.value = f0 * .03; vb.connect(vg); vg.connect(o.frequency); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + .02); a.gain.setValueAtTime(g, t + d * .55); a.gain.exponentialRampToValueAtTime(.0001, t + d); [0, 1].forEach(i => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 7; b.frequency.setValueAtTime(v0[i], t); b.frequency.linearRampToValueAtTime(v1[i], t + d); o.connect(b); b.connect(a); }); a.connect(master); o.start(t); vb.start(t); o.stop(t + d + .05); vb.stop(t + d + .05); }
const VW = { a: [900, 1500], o: [520, 950], u: [380, 800], i: [340, 2500], e: [560, 2100] }; let vT = 0;
export function voice(k, force) { if (!ac) return; const n = ac.currentTime; if (n < vT && !force) return; vT = n + .28; const sq = Math.random() < .45, j = rand(.92, 1.1);
  if (sq) { const q = { hup: [900, 1500, .1], hyah: [1300, 800, .13], oof: [1100, 420, .2], wee: [900, 2100, .5], yay: [1000, 1900, .28], hmm: [700, 900, .14], ah: [1500, 600, .7], ow: [1600, 700, .22] }[k] || [900, 1300, .1]; tone(q[0] * j, q[1] * j, q[2], 'triangle', .16); tone(q[0] * j * 1.01, q[1] * j * 1.02, q[2], 'square', .025); if (k === 'yay') tone(1500 * j, 2300 * j, .2, 'triangle', .14, .2); return; }
  const f = 185 * j; ({ hup: () => throat(f, f * 1.35, .13, VW.u, VW.a), hyah: () => { hiss(.05, 2200, 1, .12); throat(f * 1.5, f * 1.1, .24, VW.i, VW.a, .6); }, oof: () => throat(f * 1.1, f * .6, .22, VW.o, VW.u, .6), wee: () => throat(f * 1.3, f * 2.4, .55, VW.u, VW.i), yay: () => throat(f * 1.4, f * 1.9, .4, VW.i, VW.e, .6), hmm: () => throat(f * .8, f * .95, .22, VW.u, VW.u, .5), ah: () => throat(f * 2, f * .8, .8, VW.a, VW.o, .6), ow: () => throat(f * 1.7, f, .28, VW.a, VW.u, .6) }[k] || (() => { }))(); }
// little plucked tunes, one per place
const N = m => 440 * Math.pow(2, (m - 69) / 12);
const TUNES = {
  room: { bpm: 84, ch: [[60, 64, 67], [65, 69, 72], [57, 60, 64], [67, 71, 74]], mel: [79, 0, 0, 76, 0, 0, 72, 74, 0, 0, 76, 0, 0, 0, 71, 0], w: 'sine' }, party: { bpm: 138, ch: [[60, 64, 67], [65, 69, 72], [62, 65, 69], [67, 71, 74]], mel: [72, 76, 79, 0, 76, 0, 79, 81, 0, 79, 76, 0, 74, 76, 72, 0], w: 'square' }, ghost: { bpm: 70, ch: [[57, 60, 64], [56, 60, 63], [57, 60, 64], [52, 56, 59]], mel: [69, 0, 0, 0, 72, 0, 68, 0, 0, 0, 69, 0, 64, 0, 0, 0], w: 'sine' },
  village: { bpm: 98, ch: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], mel: [76, 0, 74, 72, 0, 67, 69, 0, 72, 0, 74, 76, 0, 79, 0, 0], w: 'triangle' },
  beach: { bpm: 108, ch: [[62, 66, 69], [67, 71, 74], [62, 66, 69], [69, 73, 76]], mel: [78, 0, 0, 76, 74, 0, 71, 0, 74, 0, 0, 76, 78, 0, 81, 0], w: 'triangle' },
  cheese: { bpm: 92, ch: [[55, 59, 62], [60, 64, 67], [57, 60, 64], [62, 66, 69]], mel: [71, 0, 74, 0, 79, 0, 78, 76, 0, 74, 0, 71, 72, 0, 69, 0], w: 'square' },
  jungle: { bpm: 116, ch: [[57, 60, 64], [57, 60, 64], [62, 65, 69], [64, 68, 71]], mel: [69, 0, 72, 69, 0, 76, 0, 74, 72, 0, 69, 0, 71, 72, 0, 0], w: 'triangle' },
  ice: { bpm: 84, ch: [[65, 69, 72], [62, 65, 69], [58, 62, 65], [60, 64, 67]], mel: [84, 0, 0, 81, 0, 0, 79, 0, 77, 0, 0, 79, 81, 0, 0, 0], w: 'sine' },
  bay: { bpm: 112, ch: [[60, 64, 67], [65, 69, 72], [62, 65, 69], [67, 71, 74]], mel: [79, 0, 76, 0, 72, 74, 0, 76, 0, 77, 0, 76, 74, 0, 71, 0], w: 'triangle' },
  memory: { bpm: 66, ch: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], mel: [76, 0, 0, 0, 72, 0, 0, 0, 71, 0, 0, 0, 69, 0, 0, 0], w: 'sine' },
  volcano: { bpm: 124, ch: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], mel: [69, 0, 72, 0, 76, 74, 72, 0, 71, 0, 72, 74, 0, 69, 0, 0], w: 'square' },
  veg: { bpm: 118, ch: [[62, 65, 69], [60, 64, 67], [58, 62, 65], [57, 61, 64]], mel: [74, 0, 77, 0, 74, 0, 72, 69, 0, 72, 0, 74, 0, 0, 69, 0], w: 'triangle' },
  fridge: { bpm: 76, ch: [[50, 53, 57], [49, 52, 57], [46, 50, 53], [45, 49, 52]], mel: [74, 0, 0, 77, 0, 0, 76, 0, 73, 0, 0, 0, 69, 0, 0, 0], w: 'sine' },
  junk: { bpm: 136, ch: [[52, 55, 59], [48, 52, 55], [50, 54, 57], [47, 51, 54]], mel: [76, 0, 76, 79, 0, 76, 0, 74, 76, 0, 71, 0, 72, 74, 0, 0], w: 'square' },
  sky: { bpm: 138, ch: [[60, 64, 67], [67, 71, 74], [69, 72, 76], [65, 69, 72]], mel: [79, 0, 76, 79, 0, 84, 0, 83, 79, 0, 76, 0, 74, 76, 0, 0], w: 'square' },
  boss: { bpm: 148, ch: [[50, 53, 57], [50, 53, 57], [46, 50, 53], [45, 49, 52]], mel: [74, 74, 0, 77, 0, 74, 73, 0, 74, 0, 69, 0, 70, 69, 65, 0], w: 'square' },
};
let mt = 0, ms = 0; export function music(dt) {
  if (!ac || !SND.on) return; const T = TUNES[SND.tune], q = 60 / T.bpm / 2; mt -= dt; if (mt > 0) return; mt = Math.max(mt + q, 0); const s = ms++ % 64, bar = s >> 4, c = T.ch[bar], i = s % 16, b = SND.tune === 'boss';
  if (i % 4 === 0) tone(N(c[0] - 12), N(c[0] - 12), .3, 'sine', .5, 0, mus); if (i % 2 === 1) c.forEach((n, k) => tone(N(n), N(n), .16, 'triangle', .16, k * .012, mus)); if (b && i % 2 === 0) hissM(i % 8 === 4);
  const m = T.mel[(i + bar * 5 * (s > 31 ? 1 : 0)) % 16]; if (m) tone(N(m), N(m), .28, T.w, T.w === 'square' ? .1 : .3, 0, mus);
}
function hissM(sn) { hiss(sn ? .12 : .04, sn ? 1900 : 7000, .8, sn ? .12 : .05); }

// ---------- input: keyboard, mouse, controller, touch ----------
export const I = { mx: 0, my: 0, cx: 0, cy: 0, down: {}, hit: {}, dev: 'key', block: false, raw: false, ptr: null };
const KEY = { Space: 'jump', KeyJ: 'bonk', KeyF: 'throw', KeyK: 'throw', ShiftLeft: 'roll', ShiftRight: 'roll', KeyQ: 'fries', KeyC: 'mash', KeyV: 'jacket', KeyE: 'use', Enter: 'use', KeyB: 'build', KeyR: 'turn', KeyM: 'map', Escape: 'pause', KeyP: 'pause', KeyX: 'camR', KeyZ: 'camL', KeyT: 'pet', KeyG: 'swap', KeyN: 'dance', Digit1: 't0', Digit2: 't1', Digit3: 't2', Digit4: 't3', Digit5: 't4' };
const press = (b, v) => { if (v && !I.down[b]) I.hit[b] = true; I.down[b] = v; }; export const held = {};
addEventListener('keydown', e => { if (e.repeat) { if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; } I.dev = 'key'; held[e.code] = true; const k = KEY[e.code]; if (k) press(k, true); if (/Arrow|Space|Tab/.test(e.code)) e.preventDefault(); audioOn(); });
addEventListener('keyup', e => { held[e.code] = false; const k = KEY[e.code]; if (k) press(k, false); });
addEventListener('blur', () => { for (const k in held) held[k] = false; for (const k in I.down) I.down[k] = false; });
addEventListener('contextmenu', e => e.preventDefault());
let drag = null; canvas.addEventListener('pointerdown', e => { audioOn(); if (e.pointerType === 'touch') return; I.dev = 'key'; drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); press(e.button === 2 ? 'throw' : 'bonk', true); });
addEventListener('pointermove', e => { if (!I.raw || e.pointerType === 'touch') return; I.ptr = { x: e.clientX, y: e.clientY }; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) I.dev = 'key'; });
canvas.addEventListener('pointermove', e => { if (I.raw || !drag || e.pointerType === 'touch') return; I.cx += (e.clientX - drag.x) * .0052; I.cy += (e.clientY - drag.y) * .004; drag.x = e.clientX; drag.y = e.clientY; });
addEventListener('pointerup', e => { if (e.pointerType === 'touch') return; drag = null; press('bonk', false); press('throw', false); });
canvas.addEventListener('wheel', e => { I.zoom = clamp((I.zoom || 0) + Math.sign(e.deltaY) * .8, -4, 7); e.preventDefault(); }, { passive: false });
const PAD = { 0: 'jump', 1: 'roll', 2: 'bonk', 3: 'use', 4: 'fries', 5: 'mash', 6: 'jacket', 7: 'throw', 8: 'map', 9: 'pause', 12: 'build', 15: 'turn', 13: 'pet', 14: 'swap' }; let padWas = {};
const stick = { x: 0, y: 0 };
export function readInput(dt) {
  let x = (held.KeyD || held.ArrowRight ? 1 : 0) - (held.KeyA || held.ArrowLeft ? 1 : 0), y = (held.KeyW || held.ArrowUp ? 1 : 0) - (held.KeyS || held.ArrowDown ? 1 : 0);
  if (stick.x || stick.y) { x = stick.x; y = stick.y; }
  I.cx += ((I.down.camR ? 1 : 0) - (I.down.camL ? 1 : 0)) * dt * 2.4;
  for (const g of navigator.getGamepads?.() || []) if (g) {
    const dz = v => Math.abs(v) < .18 ? 0 : v; if (dz(g.axes[0]) || dz(g.axes[1])) { x = dz(g.axes[0]); y = -dz(g.axes[1]); I.dev = 'pad'; } I.cx += dz(g.axes[2] || 0) * dt * 2.8; I.cy += dz(g.axes[3] || 0) * dt * 1.8;
    for (const b in PAD) { const v = !!g.buttons[b]?.pressed; if (v !== !!padWas[b]) { press(PAD[b], v); padWas[b] = v; if (v) { I.dev = 'pad'; audioOn(); } } } break;
  }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.mx = x; I.my = y;
}
export function endInput() { I.hit = {}; I.cx = I.cy = 0; }
if (TOUCH) {
  I.dev = 'touch'; document.body.classList.add('touch'); const st = document.getElementById('stick'), kn = st.firstElementChild; let sid = null, cid = null, ox, oy, lx, ly;
  canvas.addEventListener('touchstart', e => { audioOn(); if (I.raw) { const t = e.changedTouches[0]; I.dev = 'touch'; I.ptr = { x: t.clientX, y: t.clientY }; I.tapT = true; press('bonk', true); e.preventDefault(); return; } for (const t of e.changedTouches) if (t.clientX < innerWidth * .42 && sid === null) { sid = t.identifier; ox = t.clientX; oy = t.clientY; st.style.cssText = `display:block;left:${ox - 60}px;top:${oy - 60}px`; } else if (cid === null) { cid = t.identifier; lx = t.clientX; ly = t.clientY; } e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', e => { if (I.raw) { const t = e.touches[0]; I.ptr = { x: t.clientX, y: t.clientY }; e.preventDefault(); return; } for (const t of e.changedTouches) if (t.identifier === sid) { let x = (t.clientX - ox) / 50, y = (t.clientY - oy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = -y; kn.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (t.identifier === cid) { I.cx += (t.clientX - lx) * .008; I.cy += (t.clientY - ly) * .006; lx = t.clientX; ly = t.clientY; } e.preventDefault(); }, { passive: false });
  const end = e => { if (I.raw) { if (!e.touches.length) press('bonk', false); return; } for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; stick.x = stick.y = 0; st.style.display = 'none'; } if (t.identifier === cid) cid = null; } }; canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
  for (const b of document.querySelectorAll('#tb [data-b]')) { b.addEventListener('pointerdown', e => { audioOn(); press(b.dataset.b, true); e.preventDefault(); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => press(b.dataset.b, false)); }
}
