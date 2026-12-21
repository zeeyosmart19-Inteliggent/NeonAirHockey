import * as THREE from 'three';

/* ===================================================================
   1. CONSTANTS
   =================================================================== */
const HW = 3.96, HL = 5.42, RC = 1.1;     // table half width, half length, corner radius
const GW = 1.34, PR = 0.4, RR = 0.66;    // goal half width, puck radius, mallet radius
const POST = 0.1, WIN = 7;
const IMG_W = 2560, IMG_H = 1465;         // size of the arena paintings
const CAM = { f: 1764, h: 14.41, z: 8.01, tilt: Math.PI / 3, cx: 1283.5, cy: 732.5 };  // camera recovered from the paintings
const $ = id => document.getElementById(id);
const { clamp, lerp } = THREE.MathUtils;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const css = n => '#' + n.toString(16).padStart(6, '0');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('nah-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nah-' + k, JSON.stringify(v)); } catch {} } };

const ARENAS = {
  neon: { name: 'Neon Arcade', title: ['Neon', 'Air Hockey'], boss: 'Volt', event: 'Portals open', eventSub: 'Go in one side, come out the other',
    desc: 'Twin portals open mid-table and throw the puck from one side to the other.',
    me: 0x19dcff, op: 0xff2fba, ac: 0x8a4cff, puck: 0xbfe6ff, bg: 0x05040c, panel: '9,7,24', ink: '#f2efff', tf: "'Orbitron'", uf: "'Barlow Semi Condensed'",
    digit: "900 62px Orbitron", label: "900 23px Orbitron", key: 0xc8c0ff, kL: 0x2aa8ff, kR: 0xff3aa8, env: .55, flames: [], motes: ['#19dcff', '#ff2fba', '#8a4cff'], scale: [0, 3, 5, 7, 10], root: 110, bpm: 112, mat: 'synth' },
  gothic: { name: 'Gothic Hockey', title: ['Gothic', 'Hockey'], boss: 'Mortis', event: 'Phantom puck', eventSub: 'Follow the glow',
    desc: 'The puck turns into a phantom and fades from sight. Only its glow gives it away.',
    me: 0xa866ff, op: 0xff4656, ac: 0x8a5cff, puck: 0xff4f9a, bg: 0x08070c, panel: '12,9,20', ink: '#eeeaf6', tf: "'Grenze Gotisch'", uf: "'Barlow Semi Condensed'",
    digit: "700 76px Oxanium", label: "600 25px 'Barlow Semi Condensed'", key: 0xcfd6ff, kL: 0x9a50ff, kR: 0xff3040, env: .5,
    flames: [[206, 220, 14, 28], [2363, 220, 14, 28], [681, 398, 7, 16], [654, 436, 6, 14], [724, 412, 6, 14], [565, 868, 8, 16], [539, 914, 8, 16], [618, 878, 8, 16], [1846, 410, 7, 14], [1890, 396, 7, 14], [1914, 436, 7, 14], [1953, 880, 8, 16], [2003, 870, 8, 16], [2032, 917, 8, 16]],
    motes: ['#a866ff', '#ff4656', '#6a5a90'], scale: [0, 2, 3, 7, 8], root: 73.4, bpm: 92, mat: 'glass' },
  wasteland: { name: 'Wasteland Hockey', title: ['Wasteland', 'Hockey'], boss: 'Rivet', event: 'Gears engaged', eventSub: 'Bounce off them for extra speed',
    desc: 'Two spinning gears drop onto the steel and kick the puck away faster than it came.',
    me: 0xffa726, op: 0xff5238, ac: 0xd9a520, puck: 0xff6a1a, bg: 0x0b0907, panel: '18,14,11', ink: '#f6eee4', tf: "'Barlow Condensed'", uf: "'Noto Sans'",
    digit: "400 62px 'Nixie One'", label: "600 25px 'Barlow Semi Condensed'", key: 0xffe0c0, kL: 0xffa050, kR: 0xff7a30, env: .5,
    flames: [[571, 150, 30, 60], [1998, 150, 30, 60], [553, 560, 18, 46], [2033, 555, 18, 46]], sparks: [[562, 698], [2078, 704]],
    motes: ['#ff8a2a', '#ffc060', '#7a6a5a'], scale: [0, 3, 5, 6, 7], root: 82.4, bpm: 124, mat: 'metal' },
  temple: { name: 'Temple Hockey', title: ['Temple', 'Hockey'], boss: 'Kukul', event: 'The sun disc turns', eventSub: 'It bends every shot that crosses it',
    desc: 'The sun disc wakes up and turns, bending every puck that crosses the centre.',
    me: 0x35dba0, op: 0xffbe45, ac: 0xd4a63a, puck: 0xffc030, bg: 0x080805, panel: '16,15,9', ink: '#f6ecd0', tf: "'Josefin Sans'", uf: "'Barlow Semi Condensed'",
    digit: "900 72px Nunito", label: "700 26px 'Barlow Semi Condensed'", key: 0xffeccc, kL: 0x8affc0, kR: 0xffc060, env: .55,
    flames: [[627, 84, 34, 44], [1944, 78, 34, 48], [659, 432, 16, 22], [589, 736, 16, 24], [1928, 428, 16, 22]],
    motes: ['#ffc94a', '#35dba0', '#e8ffb0'], scale: [0, 2, 5, 7, 9], root: 98, bpm: 100, mat: 'stone' }
};
const ORDER = ['neon', 'gothic', 'wasteland', 'temple'];
const LEVELS = {
  easy:   { name: 'Easy',   v: 4.6, hit: 10, err: .85, react: 4.5, bank: .05,   xp: 1 },
  normal: { name: 'Normal', v: 6.6, hit: 15, err: .6, react: 7, bank: .25,  xp: 1.5 },
  hard:   { name: 'Hard',   v: 9.5, hit: 20, err: .4, react: 11, bank: .4,  xp: 2.2 },
  legend: { name: 'Legend', v: 13, hit: 26, err: .24, react: 18, bank: .5,  xp: 3.2 }
};
const TOUR = [['neon', 'easy'], ['wasteland', 'normal'], ['temple', 'hard'], ['gothic', 'legend']];
const POWERS = {
  big:    { name: 'Giant mallet', icon: 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zm0 3.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z', col: 0x4dff9a, dur: 9 },
  shield: { name: 'Goal shield',  icon: 'M8 1l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V3z', col: 0x4ab8ff, dur: 14 },
  multi:  { name: 'Multi-puck',   icon: 'M5 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm6 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', col: 0xffd84a, dur: 0 },
  fire:   { name: 'Fireball',     icon: 'M8 1c1 3 5 4.500 5 8.500A5 5 0 0 1 8 15a5 5 0 0 1-5-5.500C3 7.500 4.500 6.500 5 5c1 .5 1.500 1.200 1.500 2C7.500 5.500 8.200 3.500 8 1z', col: 0xff6a2a, dur: 6 },
  freeze: { name: 'Freeze rival', icon: 'M7.200 1h1.600v14H7.200zM1.500 5.200l.8-1.400 12.200 7-.8 1.400zM13.700 3.800l.8 1.400-12.200 7-.8-1.400z', col: 0x9ae8ff, dur: 4.5 }
};
const TRAILS = [
  { name: 'Arena', lv: 1 }, { name: 'Ember', lv: 2, a: 0xffe08a, b: 0xff3a10 }, { name: 'Frost', lv: 3, a: 0xffffff, b: 0x30a0ff },
  { name: 'Toxic', lv: 5, a: 0xf0ff80, b: 0x20e040 }, { name: 'Rainbow', lv: 7, rainbow: 1 }, { name: 'Void', lv: 10, a: 0xff70ff, b: 0x3a10c0 }
];
const RANKS = [[1, 'Rookie'], [3, 'Contender'], [5, 'Striker'], [8, 'Sharpshooter'], [12, 'Master'], [18, 'Legend']];

/* ===================================================================
   2. SETTINGS + PROGRESS
   =================================================================== */
const set = Object.assign({ arena: 'neon', level: 'normal', rules: 'arcade', trail: 0, speed: 1, sound: true, name: '' }, store.get('set', {}));
const prog = Object.assign({ xp: 0, tour: 0, wins: 0, done: {} }, store.get('prog', {}));
if (!ARENAS[set.arena]) set.arena = 'neon';
if (!LEVELS[set.level]) set.level = 'normal';
const saveSet = () => store.set('set', set), saveProg = () => store.set('prog', prog);
const bank = Object.assign({ cr: 25000, own: [], eq: '', day: '', cel: '', celOwn: [] }, store.get('bank', {})), saveBank = () => store.set('bank', bank);
// rarity: colour + chance of each kind when a win drops a free skin (Ultra is 10x rarer than Mythic; all add up to 100)
const RAR = [['Common', '#b9c2cf', 50], ['Uncommon', '#62d66c', 26], ['Rare', '#45a6ff', 14], ['Epic', '#b96bff', 7], ['Legendary', '#ffad2b', 2.45], ['Mythic', '#ff4a78', .5], ['Ultra', '#8ffcff', .05]];
const SKINS = /*__SKINS__*/[], SKIN = Object.fromEntries(SKINS.map(k => [k.id, k]));
const xpFor = l => 60 * (l - 1) * l;                       // total XP needed to reach level l
const levelOf = xp => { let l = 1; while (xp >= xpFor(l + 1)) l++; return l; };
const rankOf = l => RANKS.filter(r => l >= r[0]).pop()[1];
let A = ARENAS[set.arena];

/* ===================================================================
   3. RENDERER, CAMERA AND THE PAINTED ARENA
   The arena paintings are drawn by a shader that knows, for every pixel,
   which point of the 3D floor it shows. That lets real 3D objects light
   the painting, cast shadows on it and send ripples through it.
   =================================================================== */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let lastMs = 0, capped = false;  // capped: fewer pixels did not help, so the browser itself limits the frame rate (e.g. Low Power Mode): stay sharp
let quality = 1, dpr = 1;       // dpr is chosen in resize(): sharp, but never more pixels than the paintings contain
renderer.toneMapping = THREE.NoToneMapping;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(2 * Math.atan(CAM.cy / CAM.f) * 180 / Math.PI, IMG_W / IMG_H, 1, 60);
camera.position.set(0, CAM.h, CAM.z);
camera.rotation.x = -CAM.tilt;
const view = { scale: 1, ox: 0, oy: 0, w: 1, h: 1, zoom: 1, zx: CAM.cx, zy: CAM.cy, shake: 0, sx: 0, sy: 0 };
function resize() {
  const w = innerWidth, h = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h))) * quality;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h);
  updateView();
}
function updateView() {
  const w = innerWidth, h = innerHeight;
  // cover the window, but never crop the table or the scoreboard
  let s = Math.min(Math.max(w / IMG_W, h / IMG_H), w / 1190, h / 1400);
  let cx = CAM.cx, cy = h / s > IMG_H ? CAM.cy : clamp(CAM.cy, h / s / 2, IMG_H - h / s / 2);
  if (h / s < IMG_H) cy = Math.max(cy, IMG_H - h / s / 2 - 4);
  document.documentElement.style.setProperty('--s', s.toFixed(3));
  s *= view.zoom;
  cx = lerp(cx, view.zx, 1 - 1 / view.zoom); cy = lerp(cy, view.zy, 1 - 1 / view.zoom);
  view.scale = s; view.w = w / s; view.h = h / s;
  view.ox = cx - view.w / 2 + view.sx; view.oy = cy - view.h / 2 + view.sy;
  camera.setViewOffset(IMG_W, IMG_H, view.ox - (CAM.cx - IMG_W / 2), view.oy, view.w, view.h);
}

const sinT = Math.sin(CAM.tilt), cosT = Math.cos(CAM.tilt);
function toImage(x, z, y = 0) {                            // 3D point -> pixel in the painting
  const dy = y - CAM.h, dz = z - CAM.z, f = -dy * sinT - dz * cosT, u = dy * cosT - dz * sinT;
  return [CAM.cx + CAM.f * x / f, CAM.cy - CAM.f * u / f];
}
function toTable(px, py, y = 0) {                          // pixel in the painting -> 3D point at height y
  const a = (px - CAM.cx) / CAM.f, b = (CAM.cy - py) / CAM.f, dy = -sinT + b * cosT, dz = -cosT - b * sinT, t = (y - CAM.h) / dy;
  return [a * t, CAM.z + dz * t];
}

const GRADE = 'vec3 grade(vec3 c){c*=1.75;float l=dot(c,vec3(.3,.6,.1));c=max(mix(vec3(l),c,1.22),0.);return c*(1.+c*.18)/(1.+c*.36);}';
const NL = 8, NW = 4, NF = 14;
const arenaU = {
  map: { value: null }, off: { value: new THREE.Vector2() }, span: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2() },
  time: { value: 0 }, bg: { value: new THREE.Color() }, dim: { value: 1 }, pulse: { value: 0 }, beat: { value: 0 },
  lp: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, lc: { value: Array.from({ length: NL }, () => new THREE.Color()) },
  wv: { value: Array.from({ length: NW }, () => new THREE.Vector4(0, 0, 9, 0)) },
  fl: { value: Array.from({ length: NF }, () => new THREE.Vector4(-999, -999, 1, 1)) },
  swirl: { value: 0 }
};
const arenaQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: arenaU, depthTest: false, depthWrite: false,
  vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader: `
  uniform sampler2D map;uniform vec2 off,span,res;uniform float time,dim,pulse,beat,swirl;uniform vec3 bg;
  uniform vec4 lp[${NL}];uniform vec3 lc[${NL}];uniform vec4 wv[${NW}];uniform vec4 fl[${NF}];
  ${GRADE}
  const vec2 IMG=vec2(${IMG_W}.,${IMG_H}.);
  float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
  vec3 tex(vec2 p){return texture2D(map,vec2(p.x,IMG.y-p.y)/IMG).rgb;}
  float lum(vec2 p){return dot(tex(p),vec3(.3,.6,.1));}
  vec2 ground(vec2 p){vec2 a=vec2(p.x-${CAM.cx},${CAM.cy}-p.y)/${CAM.f}.;vec2 d=vec2(-${sinT}+a.y*${cosT},-${cosT}-a.y*${sinT});float t=-${CAM.h}/d.x;return vec2(a.x*t,${CAM.z}+d.y*t);}
  void main(){
    vec2 p=off+vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res*span;
    vec2 g=ground(p);
    vec2 q=abs(g)-vec2(${HW - RC},${HL - RC});
    float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-${RC};
    float on=smoothstep(.03,-.03,edge);
    vec2 s=p;float ring=0.;
    for(int i=0;i<${NW};i++)if(wv[i].z<1.2){float q1=(length(g-wv[i].xy)-wv[i].z*9.)*1.8;ring+=exp(-q1*q1)*wv[i].w*exp(-wv[i].z*3.5)*on;}
    float gl=0.;
    for(int i=0;i<${NF};i++){vec2 d=(p-fl[i].xy)/fl[i].zw;float dd=dot(d,d);if(dd<5.){float m=exp(-dd*.9);float n=ns(vec2(p.x*.06+float(i)*7.,p.y*.05+time*7.))-.5,n2=ns(vec2(p.x*.11,p.y*.09+time*11.+float(i)))-.5;float up=clamp(.7-d.y,0.,1.8);s+=vec2(n*fl[i].z*.75*up,n2*fl[i].w*.5)*m;gl+=m*(ns(vec2(time*6.,float(i)*9.))-.35);}}
    if(swirl>0.){float r=length(g);if(r<1.95){float a=swirl*smoothstep(1.95,1.9,r);float c=cos(a),sn=sin(a);vec2 w=mat2(c,-sn,sn,c)*g;vec2 dz=vec2(w.x,w.y-${CAM.z});float f=${CAM.h * sinT}-dz.y*${cosT};float u=-${CAM.h * cosT}-dz.y*${sinT};s=vec2(${CAM.cx}+${CAM.f}.*dz.x/f,${CAM.cy}-${CAM.f}.*u/f);}}
    vec3 c=tex(s);
    float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
    float em=smoothstep(.18,.65,mx)*smoothstep(.35,.75,(mx-mn)/(mx+.001));       // painted things that glow
    vec3 add=vec3(0.);
    for(int i=0;i<${NL};i++){if(lp[i].w<=0.)continue;vec2 L=lp[i].xz-g;float d2=dot(L,L)+.15;if(d2<9.)add+=lc[i]*(lp[i].w*(1.-d2/9.)/(1.+d2*3.));}
    c*=1.+em*(.07*sin(time*1.7+g.y*.9)+beat*.22+pulse*1.1)+gl*.55*smoothstep(.05,.4,mx);
    c=c*dim*(1.+ring*.9)+add*(c*1.9+.012)*(.35+.65*on);
    vec2 o=max(-p,p-IMG);float out_=smoothstep(-70.,0.,max(o.x,o.y));
    if(span.x<IMG.x&&span.y<IMG.y+2.)out_=0.;
    gl_FragColor=vec4(mix(grade(c),bg,out_),1.);
    #include <colorspace_fragment>

  }`
}));
arenaQuad.frustumCulled = false; arenaQuad.renderOrder = -100;
scene.add(arenaQuad);

// live scoreboard, drawn in painting coordinates so it sits inside the painted frame
const SB = { x: 1100, y: 118, w: 380, h: 116, k: 2 };
const sbC = document.createElement('canvas'); sbC.width = SB.w * SB.k; sbC.height = SB.h * SB.k;
const sbT = new THREE.CanvasTexture(sbC); sbT.colorSpace = THREE.SRGBColorSpace; sbT.generateMipmaps = false; sbT.minFilter = THREE.LinearFilter;
const sbM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
  uniforms: { map: { value: sbT }, off: arenaU.off, span: arenaU.span, r: { value: new THREE.Vector4(SB.x, SB.y, SB.w, SB.h) } }, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 v;uniform vec2 off,span;uniform vec4 r;void main(){v=uv;vec2 p=r.xy+vec2(uv.x,1.-uv.y)*r.zw;vec2 c=(p-off)/span*2.-1.;gl_Position=vec4(c.x,-c.y,.9,1.);}',
  fragmentShader: 'varying vec2 v;uniform sampler2D map;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(c.rgb,c.a);\n#include <colorspace_fragment>\n}'
}));
sbM.frustumCulled = false; sbM.renderOrder = -90; scene.add(sbM);
const sb = { me: 1, op: 1, dirty: true };
function drawScore() {
  const g = sbC.getContext('2d'), k = SB.k;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, sbC.width, sbC.height); g.setTransform(k, 0, 0, k, -SB.x * k, -SB.y * k);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const num = (t, x, y, col, pop) => {
    g.save(); g.translate(x, y); g.scale(1 + pop * .55, 1 + pop * .55); g.font = A.digit;
    const c = css(col); g.shadowColor = c; g.shadowBlur = (16 + pop * 40) * k;
    if (set.arena === 'wasteland') { g.lineWidth = 5; g.strokeStyle = '#ff5a12'; g.strokeText(t, 0, 2); g.shadowBlur = 5 * k; g.fillStyle = '#ffd9a0'; g.fillText(t, 0, 2); }
    else { g.fillStyle = c; g.fillText(t, 0, 4); g.shadowBlur = 4 * k; g.globalAlpha = .38; g.fillStyle = '#fff'; g.fillText(t, 0, 4); }
    g.restore();
  };
  num(G.me, 1156, 186, A.me, 1 - sb.me); num(G.op, 1416, 186, A.op, 1 - sb.op);
  if (set.arena === 'wasteland') { num(G.sets[0], 1238, 186, 0xff7a1a, 0); num(G.sets[1], 1334, 186, 0xff7a1a, 0); }
  g.font = A.label; g.fillStyle = css(new THREE.Color(A.op).lerp(new THREE.Color(0xffffff), .35).getHex()); g.shadowColor = css(A.op); g.shadowBlur = 8 * k;
  const nm = set.arena === 'wasteland' ? G.opName : G.opName.toUpperCase();
  g.fillText(nm, 1416, 142, 84);
  sbT.needsUpdate = true;
}

/* ===================================================================
   4. LIGHTS, SHADOWS, MATERIALS
   =================================================================== */
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-2, 10, -4);
const sideL = new THREE.DirectionalLight(0xffffff, 1.2), sideR = new THREE.DirectionalLight(0xffffff, 1.2); sideL.position.set(-8, 3, 1); sideR.position.set(8, 3, 1);
scene.add(key, sideL, sideR, new THREE.AmbientLight(0xffffff, 1.1));

const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const rust = canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#6a625a'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 420; i++) { const x = Math.random() * w, y = Math.random() * w, r = 3 + Math.random() * 24, q = g.createRadialGradient(x, y, 0, x, y, r), c = pick(['150,74,34', '96,46,24', '60,52,46', '170,160,150', '120,60,30']); q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
});
const glowM = (c, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const torus = (r, t, m, y, seg = 72) => { const o = mesh(new THREE.TorusGeometry(r, t, 14, seg), m, 0, y); o.rotation.x = Math.PI / 2; return o; };

/* ===================================================================
   5. MALLETS + PUCK: cut straight out of the paintings
   Each piece is a picture that is placed and scaled with the table's
   perspective, so it looks exactly as it does in the original art.
   =================================================================== */
// [left, top, width, height] relative to the point where it touches the table, and that point's y in the painting
const CUT = {"gothic_me": [-83.0, -88.0, 162.5, 155.5, 1014], "gothic_op": [-63.0, -83.5, 128.5, 133.0, 406], "wasteland_me": [-80.5, -101.0, 162.5, 166.5, 1024], "wasteland_op": [-69.5, -66.5, 144.0, 112.0, 404], "temple_me": [-79.5, -82.5, 157.0, 151.5, 1020], "temple_op": [-61.0, -69.5, 124.5, 116.5, 405], "gothic_pk": [-45.5, -45.0, 93.0, 83.5, 867], "wasteland_pk": [-46.5, -55.5, 93.5, 94.5, 867], "temple_pk": [-45.5, -47.5, 90.5, 86.5, 864], "neon_me": [-79.4, -79.1, 162.0, 155.0, 1001.1], "neon_op": [-64.0, -61.5, 133.0, 113.0, 427.5], "neon_pk": [-47.0, -49.7, 100.0, 92.0, 852.7]};
const HORIZON = CAM.h * 0 + 2322, depthAt = py => py + HORIZON;     // size on screen grows linearly towards the viewer
const blobT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 6, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.8)'); q.addColorStop(.6, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const VPX = 'varying vec2 v;varying vec2 pp;uniform vec2 off,span;uniform vec4 r;uniform vec2 lean;void main(){v=uv;pp=r.xy+vec2(uv.x,1.-uv.y)*r.zw+lean*uv.y;vec2 c=(pp-off)/span*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}';
const quadG = new THREE.PlaneGeometry(1, 1);
function layer(frag, uniforms, order) { const m = new THREE.Mesh(quadG, new THREE.ShaderMaterial({ uniforms: { off: arenaU.off, span: arenaU.span, r: { value: new THREE.Vector4() }, lean: { value: new THREE.Vector2() }, a: { value: 1 }, map: { value: null }, ...uniforms }, vertexShader: VPX, fragmentShader: 'varying vec2 v;varying vec2 pp;uniform sampler2D map;uniform float a;' + frag, transparent: true, depthTest: false, depthWrite: false })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; }
class Piece {
  constructor(kind) {
    this.kind = kind; this.pk = kind === 'pk';
    this.sh = layer('void main(){if(pp.y<292.||pp.y>1372.)discard;gl_FragColor=vec4(0.,0.,0.,texture2D(map,v).a*a);}', { map: { value: blobT } }, 1);
    this.m = layer(GRADE + 'uniform vec3 tint;uniform float ice,raw,shine,time;void main(){vec4 t=texture2D(map,v);' + (this.pk ? 'if(pp.y<292.||pp.y>1372.)discard;' : '') + 'vec3 c=mix(grade(t.rgb),t.rgb*1.12,raw)*(1.+tint);float bd=(fract(v.x*.35+v.y*.3-time*.28)-.5)*13.;c+=(c*1.6+.05)*exp(-bd*bd)*shine;float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(.42,.78,1.)*(l*1.5+.22),ice);gl_FragColor=vec4(c,t.a*a);\n#include <colorspace_fragment>\n}', { tint: { value: new THREE.Color(0) }, ice: { value: 0 }, raw: { value: 0 }, shine: { value: 0 }, time: arenaU.time }, this.pk ? 6 : 8);
    if (!this.pk) { this.au = layer('uniform vec3 ac;uniform float time,k,rb;void main(){vec2 q=v*2.-1.;float d=length(q),an=atan(q.y,q.x);float ring=exp(-pow((d-.66-.035*sin(time*3.))*8.,2.));float gl=exp(-d*d*3.4)*.5;float sw=.5+.5*sin(an*3.+time*2.6);float sp=pow(.5+.5*sin(an*9.-time*5.),6.)*exp(-pow((d-.8)*9.,2.));vec3 c=rb>.5?.5+.5*cos(6.28*(an/6.28+time*.3+vec3(0.,.33,.67))):ac;float m=(ring*(.5+.5*sw)+gl+sp*.9)*k*smoothstep(1.,.78,d);gl_FragColor=vec4(c*1.15,min(1.,m));\n#include <colorspace_fragment>\n}', { ac: { value: new THREE.Color() }, time: arenaU.time, k: { value: 0 }, rb: { value: 0 } }, 1.5); this.au.material.blending = THREE.AdditiveBlending; this.ak = 0; }
  }
  show(on) { this.m.visible = this.sh.visible = on; if (this.au) this.au.visible = on && this.ak > 0; }
  put(x, z, size = 1, sx = 1, sy = 1, lean = 0, alpha = 1) {
    const c = this.skin ? this.skin.c : CUT[set.arena + '_' + this.kind], [px, py] = toImage(x, z), k = depthAt(py) / depthAt(c[4]) * size, u = this.m.material.uniforms; this.show(true);
    u.r.value.set(px + c[0] * k * sx, py + c[1] * k * sy, c[2] * k * sx, c[3] * k * sy); u.lean.value.set(lean * k, 0); u.a.value = alpha;
    const w = c[2] * k * 1.28, h = w * .8; this.sh.material.uniforms.r.value.set(px - w * .5, py - h * .5 + (this.pk ? 5 : 11) * k, w, h); this.sh.material.uniforms.a.value = alpha * .85;
    if (!this.pk) this.m.renderOrder = 8 + py / 2000;
    if (this.au && this.ak > 0) { const aw = c[2] * k * 2.5; this.au.material.uniforms.r.value.set(px - aw / 2, py - aw * .26 + 4 * k, aw, aw * .52); }
  }
}
const malletP = { me: new Piece('me'), op: new Piece('op') }, puckP = [0, 1, 2].map(() => new Piece('pk'));
const artTex = {};
// put a skin on a mallet ('' = the arena's own mallet)
async function dress(who, id) {
  const p = malletP[who], k = SKIN[id] || null; p.want = id || ''; const t = await getTex(k ? 'sk-' + k.id : set.arena + '_' + who); if (p.want !== (id || '')) return;
  p.skin = k; const u = p.m.material.uniforms; u.map.value = t; u.raw.value = k ? 1 : 0; u.shine.value = k ? [0, 0, 0, .22, .35, .5, .75][k.r] : 0;
  p.hc = k ? parseInt(k.h, 16) : 0; p.ak = k ? [0, .4, .55, .75, .95, 1.15, 1.4][k.r] : 0; if (p.au) { p.au.material.uniforms.ac.value.setHex(p.hc); p.au.material.uniforms.rb.value = k && k.r === 6 ? 1 : 0; p.au.visible = p.ak > 0 && p.m.visible; }
}

/* ---- flame ribbon behind the puck ---- */
const TN = 30;
class Ribbon {
  constructor() {
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(TN * 6); this.h = [];
    const uv = new Float32Array(TN * 4), ix = [];
    for (let i = 0; i < TN; i++) { uv.set([i / (TN - 1), -1, i / (TN - 1), 1], i * 4); if (i < TN - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.uv = uv; g.setIndex(ix);
    this.u = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, time: arenaU.time, k: { value: 0 }, rb: { value: 0 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform vec3 a,b;uniform float time,k,rb;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){float q=n(vec2(v.x*9.-time*9.,v.y*2.4+time))*.6+n(vec2(v.x*22.-time*16.,v.y*5.))*.4;float w=abs(v.y)+(q-.5)*(.35+v.x*1.3);float m=smoothstep(1.,.15,w)*pow(clamp(1.-v.x,0.,1.),1.25)*smoothstep(0.,.05,v.x+.02);
      vec3 c=mix(b,a,smoothstep(.75,.1,w)*(1.-v.x*.8));if(rb>.5)c=.55+.55*cos(6.28*(v.x*1.1-time*.7+vec3(0.,.33,.67)));gl_FragColor=vec4(c*m*k*1.1,1.);\n#include <colorspace_fragment>\n}` }));
    this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.material.depthTest = false; scene.add(this.m);
  }
  push(x, z) { const h = this.h[0]; if (h && Math.hypot(h[0] - x, h[1] - z) > 1.6) this.h.length = 0; this.h.unshift([x, z]); if (this.h.length > TN) this.h.pop(); }
  update(speed, vis) {
    const h = this.h, n = h.length; this.m.visible = vis && n > 2; if (!this.m.visible) return;
    this.u.k.value = clamp((speed - 2) / 12, 0, 1.15);
    const w0 = PR * (.75 + clamp(speed / 30, 0, .35));
    for (let i = 0; i < TN; i++) { const p = h[Math.min(i, n - 1)], q = h[Math.min(i + 1, n - 1)], r = h[Math.max(Math.min(i, n - 1) - 1, 0)]; let dx = r[0] - q[0], dz = r[1] - q[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const c = Math.min(1, i / (n - 1)), w = w0 * (1 - c * .62); this.uv[i * 4] = this.uv[i * 4 + 2] = c; this.pos.set([p[0] - dz * w, .06, p[1] + dx * w, p[0] + dz * w, .06, p[1] - dx * w], i * 6); }
    this.g.attributes.position.needsUpdate = this.g.attributes.uv.needsUpdate = true;
  }
}

/* ===================================================================
   6. PARTICLES, LIGHT FLASHES, SHOCKWAVES
   =================================================================== */
const PN = 1500, P = { i: 0, v: new Float32Array(PN * 3), life: new Float32Array(PN), max: new Float32Array(PN), grav: new Float32Array(PN), drag: new Float32Array(PN), pos: new Float32Array(PN * 3).fill(-99), col: new Float32Array(PN * 3), sz: new Float32Array(PN), s0: new Float32Array(PN) };
const pg = new THREE.BufferGeometry();
pg.setAttribute('position', new THREE.BufferAttribute(P.pos, 3)); pg.setAttribute('col', new THREE.BufferAttribute(P.col, 3)); pg.setAttribute('sz', new THREE.BufferAttribute(P.sz, 1));
const pU = { k: { value: 1 } };
const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: pU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute vec3 col;attribute float sz;uniform float k;varying vec3 c;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*k/-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.)-.018;if(a<0.)discard;gl_FragColor=vec4(c*a*1.5,1.);\n#include <colorspace_fragment>\n}' }));
pts.frustumCulled = false; pts.renderOrder = 20; pts.material.depthTest = false; scene.add(pts);
const tc = new THREE.Color();
function spark(x, y, z, vx, vy, vz, life, size, color, grav = 9, drag = 1.5) {
  const i = P.i = (P.i + 1) % PN; P.pos.set([x, y, z], i * 3); P.v.set([vx, vy, vz], i * 3); P.life[i] = P.max[i] = life; P.s0[i] = size; P.grav[i] = grav; P.drag[i] = drag; tc.set(color); P.col.set([tc.r, tc.g, tc.b], i * 3);
}
function burst(x, z, n, sp, color, nx = 0, nz = 0, size = .12) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (.25 + Math.random()); spark(x, .12, z, Math.cos(a) * s * .6 + nx * s, Math.random() * sp * .5, Math.sin(a) * s * .6 + nz * s, rand(.25, .8), size * rand(.5, 1.3), Math.random() < .35 ? 0xffffff : color); }
}
const flashes = [];
const flashAt = (x, z, color, power = 3, life = .3, y = .5) => { flashes.push({ x, y, z, c: new THREE.Color(color), p: power, t: life, l: life }); if (flashes.length > 6) flashes.shift(); };
let wi = 0; const wave = (x, z, k) => { arenaU.wv.value[wi++ % NW].set(x, z, 0, k); };
const shake = k => { view.shake = Math.min(view.shake + k, 26); };
let moteT = 0;
function updateFx(dt) {
  for (let i = 0; i < PN; i++) {
    if (P.life[i] <= 0) { P.sz[i] = 0; continue; }
    P.life[i] -= dt; const k = Math.max(0, P.life[i] / P.max[i]), j = i * 3, d = Math.exp(-P.drag[i] * dt);
    P.v[j] *= d; P.v[j + 1] = P.v[j + 1] * d - P.grav[i] * dt; P.v[j + 2] *= d;
    P.pos[j] += P.v[j] * dt; P.pos[j + 1] += P.v[j + 1] * dt; P.pos[j + 2] += P.v[j + 2] * dt;
    if (P.pos[j + 1] < .03 && P.grav[i] > 0) { P.pos[j + 1] = .03; P.v[j + 1] *= -.45; }
    P.sz[i] = P.s0[i] * Math.min(1, k * 2.5);
  }
  for (const n of ['position', 'col', 'sz']) pg.attributes[n].needsUpdate = true;
  // ambient life: motes over the table, embers from every painted flame
  if ((moteT -= dt) < 0) {
    moteT = .07;
    const [x, z] = toTable(rand(300, 2260), rand(150, 1350)); spark(x, rand(.2, 1.5), z, rand(-.25, .25), rand(.1, .5), rand(-.25, .25), rand(2, 4.5), rand(.04, .09), pick(A.motes), -.02, .2);
    if (A.flames.length) { const f = pick(A.flames), [fx, fz] = toTable(f[0], f[1], 1); spark(fx + rand(-.1, .1), 1, fz, rand(-.2, .2), rand(.9, 2), rand(-.2, .2), rand(.5, 1.3), rand(.04, .08) + f[2] * .0012, pick([0xffa040, 0xff6a20, 0xffd080]), -.8, .6); }
    if (A.sparks && Math.random() < .09) { const s = pick(A.sparks), [sx, sz] = toTable(s[0], s[1], .9), d = s[0] < 1280 ? 1 : -1; for (let i = 0; i < 22; i++) spark(sx, .9, sz, d * rand(.3, 4), rand(-.5, 3), rand(-2, 2), rand(.2, .7), rand(.04, .09), pick([0xffe0a0, 0xffa030]), 7, .8); }
  }
  for (let i = flashes.length; i--;) if ((flashes[i].t -= dt) <= 0) flashes.splice(i, 1);
  for (const w of arenaU.wv.value) w.z += dt;
  view.shake *= Math.exp(-9 * dt); view.sx = (Math.random() - .5) * view.shake * 2; view.sy = (Math.random() - .5) * view.shake * 2;
  arenaU.pulse.value *= Math.exp(-3 * dt);
}

/* ===================================================================
   7. SOUND: everything is synthesised, no audio files
   =================================================================== */
let ac = null, master, noiseB, mus;
function audioOn() { try { audioOn_(); } catch (e) { ac = null; console.warn('sound unavailable', e); } }
function audioOn_() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); const comp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = set.sound ? .8 : 0; master.connect(comp).connect(ac.destination);
  noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  mus = ac.createGain(); mus.gain.value = .2; mus.connect(master);
}
function tone(f, dur, { type = 'sine', vol = .1, to = 0, t = 0, out } = {}) {
  if (!ac) return; const n = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + dur);
  g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(vol, n + .004); g.gain.exponentialRampToValueAtTime(.0001, n + dur); o.connect(g).connect(out || master); o.start(n); o.stop(n + dur + .02);
}
function noise(dur, f, q, vol, { t = 0, type = 'bandpass', to = 0, out } = {}) {
  if (!ac) return; const n = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, n); if (to) b.frequency.exponentialRampToValueAtTime(to, n + dur); b.Q.value = q;
  g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.0001, n + dur); s.connect(b).connect(g).connect(out || master); s.start(n, Math.random() * .5); s.stop(n + dur);
}
const PART = { synth: [1, 2.01, 3], glass: [1, 2.76, 5.4], metal: [1, 1.59, 2.83, 4.2], stone: [1, 1.5] };
const sfx = {
  quiet: () => state === 'attract',
  hit(s, hard) { if (this.quiet()) return; const v = clamp(s / 22, .08, 1); noise(.045, 1500 + s * 90, .9, .5 * v); PART[A.mat].forEach((p, i) => tone((A.mat === 'stone' ? 260 : 420) * p + s * 5, .07 + (A.mat === 'metal' ? .16 : .05), { type: A.mat === 'synth' ? 'square' : 'sine', vol: .13 * v / (i + 1) })); tone(150, .09, { vol: .35 * v, to: 60 }); if (hard) { noise(.4, 900, .6, .5, { to: 120 }); tone(90, .35, { vol: .5, to: 34 }); } },
  wall(s) { if (this.quiet()) return; const v = clamp(s / 22, .05, .8); noise(.03, 2600, 1.5, .3 * v); PART[A.mat].forEach((p, i) => tone(610 * p, .06 + (A.mat === 'metal' ? .22 : A.mat === 'glass' ? .12 : .03), { type: 'triangle', vol: .1 * v / (i + 1) })); },
  goal(good) { (good ? [0, 4, 7, 12, 16] : [7, 4, 1, -5]).forEach((n, i) => { tone(330 * 2 ** (n / 12), .4, { type: 'sawtooth', vol: .09, t: i * .075 }); tone(165 * 2 ** (n / 12), .4, { type: 'square', vol: .05, t: i * .075 }); }); noise(good ? 1.3 : .6, 1000, .4, good ? .28 : .16, { to: good ? 2600 : 200 }); tone(70, .6, { vol: .6, to: 30 }); },
  tick() { tone(520, .12, { vol: .16, type: 'triangle' }); }, go() { tone(1040, .35, { vol: .18, type: 'triangle' }); noise(.3, 3000, .5, .12, { to: 600 }); },
  power() { [0, 5, 9, 14].forEach((n, i) => tone(520 * 2 ** (n / 12), .22, { vol: .11, t: i * .05, type: 'triangle' })); }, spawn() { tone(700, .25, { vol: .06, to: 1400 }); },
  event() { noise(.9, 200, 1, .35, { to: 2400 }); tone(110, .9, { type: 'sawtooth', vol: .1, to: 220 }); }, zap() { tone(1800, .18, { type: 'sawtooth', vol: .08, to: 240 }); }, ice() { [2400, 3100, 3900].forEach((f, i) => tone(f, .3, { vol: .07, t: i * .04 })); },
  win(g) { (g ? [0, 4, 7, 12, 7, 12, 16, 19] : [0, -1, -3, -8]).forEach((n, i) => { tone(262 * 2 ** (n / 12), .5, { type: 'triangle', vol: .18, t: i * .13 }); tone(131 * 2 ** (n / 12), .5, { type: 'sawtooth', vol: .05, t: i * .13 }); }); }, click() { tone(660, .05, { vol: .07, type: 'triangle' }); }
};
// a sound problem (some browsers are picky) must never stop a button or the game from working
for (const k of Object.keys(sfx)) { const f = sfx[k]; sfx[k] = function (...a) { try { return f.apply(sfx, a); } catch (e) { return false; } }; }
// small generative soundtrack: drums + bass + arpeggio in each arena's own scale and tempo
let step = 0, nextStep = 0, beatPulse = 0;
function music() { try { music_(); } catch (e) { ac = null; } }
function music_() {
  if (!ac || !set.sound || document.hidden) return; if (nextStep < ac.currentTime - .5) nextStep = ac.currentTime + .05;
  while (nextStep < ac.currentTime + .12) {
    const t = nextStep - ac.currentTime, s = step % 16, bar = step >> 4, live = state !== 'attract', hot = live && (G.rally > 8 || Math.max(G.me, G.op) === WIN - 1), n = i => A.root * 2 ** ((A.scale[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12), ch = [0, 0, 3, 2][bar % 4];
    if (live && s % 4 === 0) { tone(130, .16, { vol: .9, to: 42, t, out: mus }); setTimeout(() => { beatPulse = 1; }, t * 1000); }
    if (live && s % 8 === 4) noise(.14, 1800, .7, .5, { t, out: mus });
    if (s % 4 === 2 || (hot && s % 2)) noise(.04, 8000, 1, .28, { t, type: 'highpass', out: mus });
    if ([0, 3, 6, 10, 12].includes(s)) tone(n(ch) / 2, .22, { type: 'sawtooth', vol: live ? .34 : .18, t, out: mus });
    if (s % 2 === 0 && (bar % 2 || hot)) tone(n(ch + [0, 2, 4, 5, 4, 2, 7, 4][s / 2]) * 2, .18, { type: 'triangle', vol: .22, t, out: mus });
    if (s === 0) [0, 2, 4].forEach(i => tone(n(ch + i), 60 / A.bpm * 4, { type: 'sine', vol: .12, t, out: mus }));
    nextStep += 60 / A.bpm / 4; step++;
  }
}

/* ===================================================================
   8. GAME STATE
   =================================================================== */
let state = 'attract';   // attract | count | play | goal | replay | wait | over
let paused = false, T = 0, stT = 0, slow = 0;
const G = { me: 0, op: 0, sets: [0, 0], opName: 'CPU', mode: 'quick', rally: 0, best: 0, top: 0, hits: 0, smash: 0, saves: 0, lastHit: null, serve: 'me', final: false };
const mk = s => ({ s, x: 0, z: s * 3.6, vx: 0, vz: 0, tx: 0, tz: s * 3.6, r: RR, hit: 0, mesh: null, ai: { aim: 0, t: 0, n: Math.random() * 9, side: 1 } });
const me = mk(1), op = mk(-1);
const eff = { me: {}, op: {} };               // power-up end times, by owner
let pucks = [], orbs = [], ribbons = [new Ribbon(), new Ribbon(), new Ribbon()];
const ev = { on: false, t: 0, next: 14, a: 0 };
let orbNext = 6, orbId = 0, stall = 0;
const net = { on: false, host: false, peer: null, c: null, f: null, seq: 0, rseq: 0, last: 0, ping: 60, code: '', name: 'Friend', cfg: null, again: [false, false] };
const arcade = () => (net.on ? net.cfg?.rules : G.mode === 'tour' ? 'arcade' : set.rules) === 'arcade';
const localAuth = () => !net.on || net.host;
const has = (who, k) => (eff[who][k] || 0) > T;
const newPuck = (id, x, z, owner = 'me') => ({ id, x, z, vx: 0, vz: 0, owner, last: null, fire: 0, pc: 0, gone: false, ghost: 1, sp: 0, ex: 0, ez: 0 });

function clearBoard() { pucks = []; orbs.forEach(o => scene.remove(o.mesh)); orbs = []; eff.me = {}; eff.op = {}; ev.on = false; ev.t = 0; ev.next = T + rand(12, 18); orbNext = T + rand(5, 8); stall = 0; ribbons.forEach(r => r.h.length = 0); }
function serve(who) {
  clearBoard(); G.rally = 0; G.lastHit = null; hudNums();
  pucks = [newPuck(0, 0, who === 'me' ? 1.6 : -1.6, !net.on || who === 'me' ? 'me' : 'op')];
  state = 'count'; stT = 2.1; view.tick = 4; hist.length = 0;
}
function startMatch(mode) {
  G.mode = mode; G.me = G.op = G.best = G.top = G.hits = G.smash = G.saves = 0; G.final = false; paused = false; slow = 0;
  G.opName = net.on ? net.name : mode === 'tour' ? ARENAS[TOUR[prog.tour % 4][0]].boss : 'CPU';
  dress('op', net.on ? net.skin : mode === 'tour' ? { neon: 'tesla-coil', wasteland: 'tin-robot', temple: 'cobra-king', gothic: 'grim-reaper' }[TOUR[prog.tour % 4][0]] : '');
  $('nOp').textContent = G.opName; $('nMe').textContent = net.on ? (set.name || 'You') : 'You';
  $('bLevel').textContent = net.on ? 'Room ' + net.code : 'Level: ' + LEVELS[curLevel()].name;
  document.body.className = 'play ' + set.arena + (net.on ? ' online' : '') + (set.sound ? '' : ' muted');
  closeSheets(); sb.dirty = true; hudNums(); $('bRestart').hidden = net.on;
  if (!net.on) serve(Math.random() < .5 ? 'me' : 'op');
}
const curLevel = () => G.mode === 'tour' ? TOUR[prog.tour % 4][1] : set.level;
function attract() { dress('op', ''); state = 'attract'; paused = false; clearBoard(); G.me = G.op = 0; G.opName = 'CPU'; sb.dirty = true; pucks = [newPuck(0, 0, .8)]; pucks[0].vx = 4; pucks[0].vz = 6; document.body.className = 'menu ' + set.arena + (set.sound ? '' : ' muted'); closeSheets(); }

/* ===================================================================
   9. PHYSICS: many tiny steps per frame, so nothing passes through
   =================================================================== */
const inRound = (o, r) => {                    // keep a circle of radius r inside the rounded table; returns the wall normal if it touched
  const cx = HW - RC, cz = HL - RC, ax = Math.abs(o.x), az = Math.abs(o.z), sx = Math.sign(o.x), sz = Math.sign(o.z);
  if (ax > cx && az > cz && !(ax < GW)) { const dx = ax - cx, dz = az - cz, d = Math.hypot(dx, dz); if (d > RC - r) { const nx = dx / d, nz = dz / d; o.x = sx * (cx + nx * (RC - r)); o.z = sz * (cz + nz * (RC - r)); return [-nx * sx, -nz * sz]; } return null; }
  if (ax > HW - r) { o.x = sx * (HW - r); return [-sx, 0]; }
  return null;
};
function bounce(p, nx, nz, e) { const v = p.vx * nx + p.vz * nz; if (v < 0) { p.vx -= (1 + e) * v * nx; p.vz -= (1 + e) * v * nz; return -v; } return 0; }
function wallFx(p, nx, nz, v) {
  if (v < 1.5) return; sfx.wall(v); const x = p.x - nx * PR, z = p.z - nz * PR;
  flashAt(x, z, z > 0 ? A.me : A.op, clamp(v / 5, .5, 3.2), .28); if (v > 6) { burst(x, z, v * .9 | 0, v * .28, A.puck, nx, nz, .09); wave(x, z, clamp(v / 24, 0, .8)); } if (v > 15) shake(v * .06);
}
function stepPuck(p, dt) {
  p.x += p.vx * dt; p.z += p.vz * dt;
  const sp = Math.hypot(p.vx, p.vz), drag = Math.exp(-(sp > 14 ? .55 : .16) * dt); p.vx *= drag; p.vz *= drag; p.sp += (3 + sp) * dt * .5;
  const mouth = Math.abs(p.x) < GW, az = Math.abs(p.z), side = p.z > 0 ? 'me' : 'op';
  // goal shield
  if (mouth && az > HL - PR - .05 && has(side, 'shield')) {
    const n = -Math.sign(p.z), v = bounce(p, 0, n, 1.02);
    if (v) { p.z = -n * (HL - PR - .06); if (p.owner === 'me') { eff[side].shield = 0; G.saves += side === 'me'; send({ t: 'noshield', who: side }); } sfx.zap(); flashAt(p.x, -n * HL, POWERS.shield.col, 6, .5); burst(p.x, -n * HL, 50, 5, POWERS.shield.col, 0, n); shake(6); }
  }
  const w = inRound(p, PR); if (w) { const v = bounce(p, w[0], w[1], .94); wallFx(p, w[0], w[1], v); }
  if (!mouth && az > HL - PR && az < HL + .3) { const n = -Math.sign(p.z); p.z = -n * (HL - PR); wallFx(p, 0, n, bounce(p, 0, n, .94)); }
  if (az > HL) { const lim = GW - PR * .7; if (Math.abs(p.x) > lim) { p.x = Math.sign(p.x) * lim; p.vx *= -.5; } }
  if (az > HL - 1 && az < HL + .5) for (const px of [-GW - POST * .4, GW + POST * .4]) { const pz = Math.sign(p.z) * (HL + .04), dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz), m = PR + POST * .4; if (d < m && d > 1e-5) { const nx = dx / d, nz = dz / d; p.x = px + nx * m; p.z = pz + nz * m; wallFx(p, nx, nz, bounce(p, nx, nz, .9)); } }
  if (ev.on) arenaForces(p, dt);
  for (const m of [me, op]) hitMallet(p, m);
  const w2 = inRound(p, PR); if (w2) bounce(p, w2[0], w2[1], .6);
  if (Math.abs(p.x) >= GW && Math.abs(p.z) > HL - PR) p.z = Math.sign(p.z) * (HL - PR);
  for (const m of [me, op]) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz), k = PR + m.r - d; if (k > .002 && d > 1e-4) { m.x -= dx / d * k; m.z -= dz / d * k; } }    // puck pinned on a rail pushes the mallet back
  const max = p.fire > T ? 25 : 20, s2 = Math.hypot(p.vx, p.vz); if (s2 > max) { p.vx *= max / s2; p.vz *= max / s2; } else if (p.fire > T && s2 < 11 && s2 > .5) { p.vx *= 11 / s2; p.vz *= 11 / s2; }
}
function hitMallet(p, m) {
  const cap = Math.hypot(m.vx, m.vz); if (cap > 19) { m.vx *= 19 / cap; m.vz *= 19 / cap; }
  let dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz); const min = PR + m.r; if (d >= min) return;
  if (d < 1e-5) { dx = 0; dz = -m.s; d = 1; } const nx = dx / d, nz = dz / d; p.x = m.x + nx * min; p.z = m.z + nz * min;
  const v = (p.vx - m.vx) * nx + (p.vz - m.vz) * nz; if (v >= 0) return;
  p.vx -= 1.72 * v * nx; p.vz -= 1.72 * v * nz; const imp = -v; if (imp < .8) return;
  const who = m === me ? 'me' : 'op', mv = Math.hypot(m.vx, m.vz), smash = imp > 15 && mv > 9;
  if (G.lastHit !== who || imp > 4) { if (G.lastHit && G.lastHit !== who) { G.rally++; G.best = Math.max(G.best, G.rally); if (state === 'play' && G.rally % 10 === 0 && G.rally) toast(['Nice rally', 'Heating up', 'On fire', 'Unreal', 'Legendary'][Math.min(4, G.rally / 10 - 1)] + ': ' + G.rally + ' hits'); hudNums(); } G.lastHit = who; }
  p.last = who; m.hit = Math.min(1, imp / 14); if (who === 'me' && state === 'play') G.hits++;
  if (p.fire <= T) { const k = 1 + Math.min(G.rally, 40) * .006; p.vx *= k; p.vz *= k; }      // long rallies slowly speed up
  const cx = m.x + nx * m.r, cz = m.z + nz * m.r, col = malletP[who].hc || (who === 'me' ? A.me : A.op); sfx.hit(imp, smash);
  flashAt(cx, cz, col, clamp(imp / 4, .5, 4.5), .22); burst(cx, cz, clamp(imp * 1.3, 3, 40) | 0, imp * .32, col, nx * .7, nz * .7, .1);
  if (smash) { wave(cx, cz, 1.2); shake(4); flashAt(cx, cz, 0xffffff, 6, .16); burst(cx, cz, 60, 9, A.puck, nx, nz, .16); if (who === 'me' && state === 'play') { G.smash++; } } else if (imp > 7) wave(cx, cz, imp / 30);
}
const PORT = 2.75, GEAR = 2.35;
function arenaForces(p, dt) {
  if (set.arena === 'neon') { if (p.pc > T) return; for (const s of [-1, 1]) if (Math.hypot(p.x - s * PORT, p.z) < .46) { const ox = p.x; p.x = -s * PORT + (p.x - s * PORT) * .2; p.pc = T + .6; flashAt(ox, p.z, A.ac, 6, .4); flashAt(p.x, p.z, A.ac, 6, .4); burst(ox, p.z, 24, 4, A.me); burst(p.x, p.z, 40, 5, A.op); sfx.zap(); return; } }
  if (set.arena === 'temple') { const r = Math.hypot(p.x, p.z); if (r < 1.95 && Math.hypot(p.vx, p.vz) > .3) { const a = -2.1 * dt * Math.min(1, ev.t), c = Math.cos(a), s = Math.sin(a), vx = p.vx; p.vx = vx * c - p.vz * s; p.vz = vx * s + p.vz * c; } }
  if (set.arena === 'wasteland') for (const s of [-1, 1]) { const dx = p.x - s * GEAR, dz = p.z, d = Math.hypot(dx, dz), m = PR + .56; if (d < m && d > 1e-4) { const nx = dx / d, nz = dz / d; p.x = s * GEAR + nx * m; p.z = nz * m; const v = bounce(p, nx, nz, 1.12); p.vx += -nz * 1.5; p.vz += nx * 1.5; if (v > .5) { wallFx(p, nx, nz, v + 5); } } }
}
function moveMallet(m, speed, dt) {
  const who = m === me ? 'me' : 'op'; if (has(who, 'freeze')) speed *= .22;
  m.r = lerp(m.r, has(who, 'big') ? RR * 1.5 : RR, 1 - Math.exp(-10 * dt));
  let dx = m.tx - m.x, dz = m.tz - m.z; const d = Math.hypot(dx, dz), mx = speed * dt, ox = m.x, oz = m.z; if (d > mx) { dx *= mx / d; dz *= mx / d; }
  m.x += dx; m.z += dz; limit(m);
  const k = 1 - Math.exp(-90 * dt); m.vx += ((m.x - ox) / dt - m.vx) * k; m.vz += ((m.z - oz) / dt - m.vz) * k;
}
function limit(m) { const z = clamp(m.z * m.s, m.r, HL - m.r); m.z = z * m.s; inRound(m, m.r); }

/* ===================================================================
   10. COMPUTER OPPONENT
   Works in its own frame (its goal at +z), so the same brain can play either side.
   =================================================================== */
const fold = (x, l) => { const m = 4 * l; let v = ((x + l) % m + m) % m; if (v > 2 * l) v = m - v; return v - l; };
function think(m, D, dt) {
  const s = m.s, b = m.ai, X = m.x * s, Z = m.z * s; b.t -= dt; b.n += dt;
  let q = null, top = -99; for (const p of pucks) { if (p.gone) continue; const k = p.z * s + p.vz * s * .3; if (k > top) { top = k; q = p; } }
  let tx = 0, tz = HL - 1.3, sp = D.v;
  if (q) {
    const px = q.x * s, pz = q.z * s, vx = q.vx * s, vz = q.vz * s, R = PR + m.r, lim = HW - PR, hz = HL - 1.35;
    if (b.t <= 0) { b.t = rand(.5, 1.2); b.aim = pick([-1, 1]) * GW * rand(.2, .85); b.bank = Math.random() < D.bank ? pick([-1, 1]) : 0; b.err = (Math.random() + Math.random() - 1) * D.err; }
    if (vz > 5 && !b.inc) { b.inc = true; b.miss = (Math.random() + Math.random() + Math.random() - 1.5) * 1.5 * D.err * clamp(Math.hypot(vx, vz) / 9, .6, 2.2); } else if (vz < 0) b.inc = false;      // misjudges fast shots, like a person does
    if (pz < -.15 || (vz > 5.5 && pz < hz - .6)) {           // defend: slide to where the puck will arrive
      let ix = px * .42; if (vz > .6) { const t = (hz - pz) / vz; ix = lerp(px * .42, fold(px + vx * t, lim), clamp(1.6 - t, .25, 1)); if (pz > -2) sp = D.v * 1.5; ix += b.miss || 0; }
      tx = clamp(ix, -GW - .55, GW + .55) + b.err * .5; tz = hz - (vz < 0 ? .5 : 0);
    } else if (vz < -4) { tx = px * .4; tz = hz; }
    else {                                                    // attack: get behind the puck, then drive through it
      const gx = b.bank ? b.bank * 2 * lim - b.aim : b.aim, lead = .06, cx = px + vx * lead, cz = pz + vz * lead;
      let dx = gx - cx, dz = -HL - cz; if (cz > HL - R - m.r * .9) { dx = -Math.sign(cx || 1); dz = -.25; }
      const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      const rx = X - cx, rz = Z - cz, al = rx * dx + rz * dz, la = rx * -dz + rz * dx;
      if (al < -.2 && Math.abs(la) < .3 + D.err * .3) { tx = cx + dx * 1.3 + b.err * .3; tz = cz + dz * 1.3; sp = D.hit; }
      else if (al > -R * .75 && Math.abs(la) < R + .2) { if (Math.abs(la) > .08) b.side = Math.sign(la); if (Math.abs(cx) > HW - 1.6) b.side = Math.sign(-dz * -cx) || 1; tx = cx - dz * b.side * (R + .45) - dx * .5; tz = cz + dx * b.side * (R + .45) - dz * .9; sp = D.v * 1.25; }
      else { tx = cx - dx * (R + .3); tz = cz - dz * (R + .3); sp = D.v * 1.2; }
    }
  }
  tx = clamp(tx, -HW + m.r, HW - m.r); tz = clamp(tz, m.r, HL - m.r);
  const k = 1 - Math.exp(-D.react * dt); m.tx += (tx * s - m.tx) * k; m.tz += (tz * s - m.tz) * k; return sp;
}

/* ===================================================================
   11. POWER-UPS + ARENA EVENTS
   =================================================================== */
const iconTex = {}; for (const k in POWERS) iconTex[k] = canvasTex(128, 128, g => { g.scale(8, 8); g.shadowColor = css(POWERS[k].col); g.shadowBlur = 14; g.fillStyle = '#fff'; g.translate(1.6, 1.6); g.scale(.8, .8); g.fill(new Path2D(POWERS[k].icon)); });
function addOrb(id, type, x, z) {
  const g = new THREE.Group(), c = POWERS[type].col;
  const ball = mesh(new THREE.SphereGeometry(.34, 32, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) }, t: arenaU.time }, vertexShader: 'varying vec3 n,w;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);w=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,w;uniform vec3 c;uniform float t;void main(){vec3 N=normalize(n);float f=pow(clamp(1.-dot(N,normalize(w)),0.,1.),2.2);gl_FragColor=vec4(c*(f*2.2+.18)+vec3(pow(clamp(dot(N,normalize(vec3(.3,.8,.6))),0.,1.),40.))*.7,f+.28);\n#include <colorspace_fragment>\n}' }), 0, .5);
  const ic = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex[type], transparent: true, depthWrite: false })); ic.position.y = .5; ic.scale.setScalar(.42); ic.renderOrder = 3;
  const r1 = torus(.44, .018, glowM(c, 1.8), 0), holder = new THREE.Group(); holder.position.y = .5; holder.add(r1); ball.renderOrder = 2;
  const sh = torus(.36, .02, glowM(c, 1.2), .015); g.add(ball, ic, holder, sh); g.position.set(x, 0, z); g.scale.setScalar(.01); scene.add(g);
  orbs.push({ id, type, x, z, mesh: g, ring: holder, t: 0 }); sfx.quiet() || sfx.spawn(); burst(x, z, 14, 2, c);
}
function takeOrb(o, p) {
  if (o.taken || !p.last) return; o.taken = true; const who = p.last;
  if (localAuth()) applyPower(o.id, o.type, who, true); else send({ t: 'pick', id: o.id, who });
}
function applyPower(id, type, who, tell) {
  const i = orbs.findIndex(o => o.id === id); if (i < 0) return; const o = orbs[i], W = POWERS[type]; scene.remove(o.mesh); orbs.splice(i, 1);
  if (tell) send({ t: 'fx', id, type, who });
  burst(o.x, o.z, 60, 6, W.col, 0, 0, .15); flashAt(o.x, o.z, W.col, 6, .5); wave(o.x, o.z, .9);
  if (state !== 'attract') { sfx.power(); toast((who === 'me' ? 'You' : G.opName) + ': ' + W.name); }
  if (type === 'big' || type === 'shield') eff[who][type] = T + W.dur;
  if (type === 'freeze') { eff[who === 'me' ? 'op' : 'me'].freeze = T + W.dur; sfx.quiet() || sfx.ice(); }
  if (type === 'fire') for (const p of pucks) p.fire = T + W.dur;
  if (type === 'multi') for (const s of [1, -1]) { const n = newPuck(s > 0 === localAuth() ? 1 : 2, s * .5, s * .55, !net.on || s > 0 ? 'me' : 'op'); if (pucks.some(q => q.id === n.id)) continue; n.vx = s * 3.2; n.vz = s * 5; n.last = who; pucks.push(n); }
}
function setEvent(on, tell) {
  if (ev.on === on) return; ev.on = on; ev.t = 0; if (tell) send({ t: 'ev', on }); ev.end = T + (set.arena === 'gothic' ? 6 : 9); ev.next = T + rand(16, 24);
  if (on && state !== 'attract') { banner(A.event, A.eventSub, 1.5, A.ac); sfx.event(); } arenaU.pulse.value = 1; if (on) wave(0, 0, 1.2);
}
function director() {                                   // host decides when things appear
  if (!arcade() || !localAuth()) return;
  if (T > orbNext) { orbNext = T + rand(7, 11); if (orbs.length < 2) { const keys = Object.keys(POWERS).filter(k => k !== 'multi' || pucks.length < 2), type = pick(keys), x = rand(-2.6, 2.6), z = rand(-1.6, 1.6), id = ++orbId; addOrb(id, type, x, z); send({ t: 'orb', id, type, x, z }); } }
  if (!ev.on && T > ev.next) setEvent(true, true); else if (ev.on && T > ev.end) setEvent(false, true);
}

/* ---- event props ---- */
const portalMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: arenaU.time, a: { value: new THREE.Color(0x19dcff) }, b: { value: new THREE.Color(0xff2fba) }, k: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t,k;uniform vec3 a,b;void main(){float r=length(v),g=atan(v.y,v.x);float s=sin(g*3.+9.*r-t*7.)*.5+.5;float rim=exp(-pow((r-.82)*14.,2.));float m=smoothstep(.95,.7,r);gl_FragColor=vec4((mix(a,b,s)*s*m*(.25+r)+mix(b,a,sin(g+t*3.)*.5+.5)*rim*2.6)*k*.8,1.);\n#include <colorspace_fragment>\n}' });
const portals = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), portalMat()); m.rotation.x = -Math.PI / 2; m.position.set(s * PORT, .02, 0); m.renderOrder = -60; scene.add(m); return m; });
const gears = [-1, 1].map(s => {
  const n = 11, sh = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, w = Math.PI * 2 / n; [[0, .44], [.12, .58], [.42, .58], [.54, .44]].forEach(([k, r], j) => { const x = Math.cos(a + w * k) * r, y = Math.sin(a + w * k) * r; i || j ? sh.lineTo(x, y) : sh.moveTo(x, y); }); }
  const h = new THREE.Path(); h.absarc(0, 0, .13, 0, 7); sh.holes.push(h); const geo = new THREE.ExtrudeGeometry(sh, { depth: .22, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 10 }); geo.rotateX(-Math.PI / 2);
  const g = new THREE.Group(), m = mesh(geo, new THREE.MeshStandardMaterial({ map: rust, roughness: .55, metalness: .35 }), 0, .03); g.add(m, torus(.3, .035, glowM(0xff6a1a, 1.8), .27), mesh(new THREE.CylinderGeometry(.12, .12, .34, 20), new THREE.MeshStandardMaterial({ color: 0x77706a, roughness: .4, metalness: .4 }), 0, .17)); g.position.set(s * GEAR, 0, 0); scene.add(g); return g;
});
const shields = [1, -1].map(s => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(GW * 2 + .1, .7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: arenaU.time, k: { value: 0 }, c: { value: new THREE.Color(POWERS.shield.col) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t,k;uniform vec3 c;void main(){vec2 p=v*vec2(18.,6.);p.x+=mod(floor(p.y),2.)*.5;vec2 f=abs(fract(p)-.5);float e=smoothstep(.36,.5,max(f.x,f.y));float b=smoothstep(.82,1.,v.y)+smoothstep(.12,0.,v.y);gl_FragColor=vec4(c*(e*.8+b*1.6+.22+.35*sin(v.x*20.-t*6.)*e)*k*.8,1.);\n#include <colorspace_fragment>\n}' }));
  m.position.set(0, .32, s * (HL - .04)); m.rotation.x = -.5; m.renderOrder = 5; scene.add(m); return m;
});

/* ===================================================================
   12. GOALS, REPLAY, END OF MATCH
   =================================================================== */
const hist = []; let rep = null;
function conceded(side, p) {                            // the puck went into <side>'s goal
  if (p.gone) return; p.gone = true;
  if (state === 'attract') { goalFx(side, p, 0); pucks = [newPuck(0, 0, side === 'me' ? 1.5 : -1.5)]; pucks[0].vx = rand(-3, 3); pucks[0].vz = side === 'me' ? 3 : -3; return; }
  if (net.on && !net.host) { send({ t: 'goal', id: p.id }); goalFx(side, p, 1); return; }
  award(side === 'me' ? 'op' : 'me', p);
}
function award(by, p) {                                 // host / offline only
  if (state !== 'play') return; G[by]++; const win = G[by] >= WIN, more = !win && pucks.filter(q => !q.gone).length > 0, sp = Math.hypot(p.vx, p.vz), re = !more && (win || sp > 12);
  send({ t: 'score', me: G.op, op: G.me, by: by === 'me' ? 'op' : 'me', more, win, re, id: p.id }); scored(by, p, more, win, re);
}
function goalFx(side, p, loud) {
  const s = side === 'me' ? 1 : -1, c = side === 'me' ? A.op : A.me, x = clamp(p.x, -GW, GW); burst(x, s * (HL - .2), loud ? 150 : 50, 11, c, 0, -s * .8, .15); flashAt(x, s * HL, c, 9, .9, .9); wave(x, s * HL, 1.6); arenaU.pulse.value = 1; if (loud) { shake(9); const f = $('flash'); f.style.background = `radial-gradient(circle at 50% ${s > 0 ? 90 : 18}%,${css(c)},transparent 65%)`; f.animate([{ opacity: .7 }, { opacity: 0 }], { duration: 650 }); }
}
function scored(by, p, more, win, re) {
  celebrate(by === 'me' ? bank.cel : opCel(), clamp(p.x, -GW, GW), by === 'me' ? -1 : 1);
  if (!net.on || net.host || by === 'me') goalFx(by === 'me' ? 'op' : 'me', p, 1);
  sb[by] = 0; sb.dirty = true; hudNums(); sfx.goal(by === 'me'); G.serve = by === 'me' ? 'op' : 'me';
  const sp = Math.round(Math.hypot(p.vx, p.vz) * 5), my = by === 'me', line = G.rally >= 8 ? G.rally + '-hit rally' : sp > 70 ? sp + ' km/h' : '';
  banner(my ? 'Goal!' : G.opName + ' scores', win ? '' : G[by] === WIN - 1 ? 'Match point' : line, more ? 1 : 1.35, my ? A.me : A.op);
  if (more) { pucks = pucks.filter(q => q !== p && q.id !== p.id); return; }
  G.final = win; state = 'goal'; stT = 1.35; slow = .4; rep = re ? { f: hist.slice(-105), i: 0, side: by === 'me' ? -1 : 1 } : null;
}
function afterGoal() {
  if (window.__nah?.norep) rep = null;
  if (rep && rep.f.length > 40) { state = 'replay'; $('bars').classList.add('on'); ribbons.forEach(r => r.h.length = 0); return; }
  endReplay();
}
function endReplay() {
  rep = null; $('bars').classList.remove('on'); view.zoomT = 1; clearBoard();
  if (G.final) return finish();
  if (!localAuth()) { state = 'wait'; stT = 8; return; }
  send({ t: 'serve', who: G.serve === 'me' ? 'op' : 'me' }); serve(G.serve);
}
function finish() {
  state = 'over'; const won = G.me > G.op; G.sets[won ? 0 : 1] = Math.min(9, G.sets[won ? 0 : 1] + 1); sb.dirty = true; sfx.win(won);
  const L0 = levelOf(prog.xp), d = net.on ? 2 : LEVELS[curLevel()].xp, gain = Math.round((G.me * 8 + G.smash * 2 + Math.min(G.best, 40) + (won ? 50 : 10)) * d); prog.xp += gain; if (won) prog.wins++;
  const L1 = levelOf(prog.xp); let msg = '';
  if (G.mode === 'tour') { if (won) { prog.tour++; msg = prog.tour % 4 === 0 ? 'You won the whole tour!' : 'Next up: ' + ARENAS[TOUR[prog.tour % 4][0]].boss; } else msg = G.opName + ' is still standing.'; }
  const today = new Date().toDateString(), daily = won && bank.day !== today ? 20000 : 0; if (daily) bank.day = today;
  const earn = Math.round((G.me * 500 + (won ? 5000 : 1000) + Math.min(G.smash, 20) * 100) * d / 100) * 100; bank.cr += earn + daily; let drop = null;
  if (won && Math.random() < .2) { let q = Math.random() * 100, i = 0; while (i < 6 && (q -= RAR[i][2]) > 0) i++; drop = pick(SKINS.filter(k => k.r === i)); if (bank.own.includes(drop.id)) bank.cr += Math.round(drop.p * .2); else { bank.own.push(drop.id); drop.fresh = true; } }
  saveBank(); $('eCr').innerHTML = `<b>+${fmt(earn + daily)}</b> crystals${daily ? ', first win of the day' : ''}`;
  $('eDrop').hidden = !drop; if (drop) { $('eDrop').style.setProperty('--r', RAR[drop.r][1]); $('eDrop').innerHTML = `<img alt="" src="${skinUrl(drop.id)}"><span><b>${drop.name}</b>${drop.fresh ? `Lucky drop! ${RAR[drop.r][0]} skin` : `Already yours: +${fmt(Math.round(drop.p * .2))} crystals`}</span>`; drop.fresh = false; }
  if (won && G.op === 0) msg = msg || 'A perfect shutout.';
  saveProg(); $('eT').textContent = won ? 'You win' : G.opName + ' wins'; $('eT').className = won ? 'me' : 'op';
  $('eS').innerHTML = `<span class="me">${G.me}</span> : <span class="op">${G.op}</span>`;
  $('eStats').innerHTML = [['Top speed', G.top], ['Best rally', G.best], ['Smashes', G.smash], ['Hits', G.hits]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
  $('eXpT').textContent = `+${gain} XP, level ${L1}`; const pc = x => { const l = levelOf(x); return (x - xpFor(l)) / (xpFor(l + 1) - xpFor(l)) * 100; }; const bar = $('eXpB'); bar.style.width = (L1 > L0 ? 0 : pc(prog.xp - gain)) + '%'; setTimeout(() => bar.style.width = pc(prog.xp) + '%', 350);
  if (L1 > L0) { const u = TRAILS.find(t => t.lv > L0 && t.lv <= L1); setTimeout(() => { toast(`Level ${L1}: ${rankOf(L1)}`); if (u) toast(`New puck trail unlocked: ${u.name}`); sfx.power(); }, 900); }
  $('eMsg').textContent = msg; $('bAgain').textContent = G.mode === 'tour' ? (won ? 'Next match' : 'Try again') : net.on ? 'Rematch' : 'Play again'; $('bAgain').disabled = false; net.again = [false, false];
  document.body.classList.remove('play'); $('end').classList.add('on'); refreshMenu();
  if (won) for (let i = 0; i < 6; i++) setTimeout(() => { const x = rand(-3, 3), z = rand(-4, 4), c = pick([A.me, A.op, A.ac, 0xffffff]); burst(x, z, 90, 8, c, 0, 0, .18); flashAt(x, z, c, 7, .6); wave(x, z, 1); }, i * 330);
}

/* ===================================================================
   13. MULTIPLAYER: WebRTC, straight from browser to browser
   Each player simulates the puck while it is on their own half, so your
   own hits never lag. Ownership is handed over at the centre line.
   The table is mirrored, so both players see themselves at the bottom.
   =================================================================== */
const PRE = 'neon-air-hockey-v3-', flip = w => w === 'me' ? 'op' : w === 'op' ? 'me' : w, r3 = n => Math.round(n * 1000) / 1000;
const send = m => { if (net.on && net.c?.open) net.c.send(m); };
const loadPeer = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.append(s); });
function netClose(msg) {
  const was = net.on || net.peer; const p = net.peer; net.on = false; net.peer = net.c = net.f = null; clearInterval(net.hb); if (p) p.destroy();
  if (was && msg) { attract(); tab('online'); $('jErr').textContent = msg; }
}
async function hostRoom() {
  netClose(); $('jErr').textContent = ''; tab('lobby'); $('lbH').textContent = 'Your room'; $('lbCode').textContent = '······'; $('lbMsg').textContent = 'Creating the room…'; $('lbMe').textContent = myName(); $('lbOp').textContent = 'waiting…'; $('bStart').hidden = $('bCopy').hidden = false; $('bStart').disabled = true;
  try { await loadPeer(); } catch { return netFail('Could not reach the multiplayer service. Check your internet connection.'); }
  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)), peer = net.peer = new Peer(PRE + code); net.host = true; net.code = code;
  peer.on('open', () => { $('lbCode').textContent = code; $('lbMsg').textContent = `Send this code to your friend. You will play in ${A.name} with ${set.rules} rules.`; });
  peer.on('connection', c => { if (net.peer !== peer) return; if (net.c && net.c.open && net.c.peer !== c.peer) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 600); }); return; } wire(c); });
  peer.on('error', e => { if (net.peer !== peer) return; if (e.type === 'unavailable-id') hostRoom(); else if (!net.on) netFail('The room could not be created. Please try again.'); });
  peer.on('disconnected', () => { if (net.peer === peer && !peer.destroyed) setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
}
async function joinRoom(code) {
  netClose(); $('jErr').textContent = 'Connecting…'; $('bJoin').disabled = true;
  try { await loadPeer(); } catch { return netFail('Could not reach the multiplayer service. Check your internet connection.'); }
  const peer = net.peer = new Peer(); net.host = false; net.code = code;
  const to = setTimeout(() => { if (net.peer === peer && !net.on) netFail('Could not connect. One of your networks may be blocking direct connections.'); }, 20000);
  peer.on('open', () => { wire(peer.connect(PRE + code, { label: 'main', reliable: true, serialization: 'json' })); wire(peer.connect(PRE + code, { label: 'fast', reliable: false, serialization: 'json' })); });
  peer.on('error', e => { if (net.peer !== peer || net.on) return; clearTimeout(to); netFail(e.type === 'peer-unavailable' ? 'No room with that code. Check the digits and try again.' : 'Could not connect. Please try again.'); });
}
function netFail(m) { netClose(); tab('online'); $('jErr').textContent = m; codeInput(); }
function wire(c) {
  if (c.label === 'fast') { net.f = c; c.on('data', onFast); return; } net.c = c;
  c.on('open', () => { net.on = true; net.last = performance.now(); c.send({ t: 'hi', skin: bank.eq, cel: bank.cel, name: myName(), arena: set.arena, rules: set.rules }); clearInterval(net.hb); net.hb = setInterval(() => { send({ t: 'ping', at: performance.now() }); if (performance.now() - net.last > 9000) netClose('The connection to your friend was lost.'); }, 1000); });
  c.on('data', m => { net.last = performance.now(); if (m && NET[m.t]) NET[m.t](m); });
  c.on('close', () => { if (net.c === c) netClose(net.full ? 'That room already has two players.' : 'Your friend left the game.'); net.full = false; });
}
const num = (v, a, b) => clamp(Number.isFinite(+v) ? +v : 0, a, b);
const NET = {
  skin(m) { net.cel = CEL[m.cel] ? m.cel : ''; net.skin = SKIN[m.id] ? m.id : ''; if (G.mode === 'online' && state !== 'attract') dress('op', net.skin); },
  hi(m) { net.name = String(m.name || 'Friend').slice(0, 10); net.skin = SKIN[m.skin] ? m.skin : ''; net.cel = CEL[m.cel] ? m.cel : ''; sfx.power();
    if (net.host) { net.cfg = { arena: set.arena, rules: set.rules }; $('lbOp').textContent = net.name; $('lbMsg').textContent = `${net.name} is here. Start when you are ready.`; $('bStart').disabled = false; }
    else { net.cfg = { arena: ARENAS[m.arena] ? m.arena : 'neon', rules: m.rules === 'classic' ? 'classic' : 'arcade' }; applyArena(net.cfg.arena, false); tab('lobby'); $('lbH').textContent = 'Room joined'; $('lbCode').textContent = net.code; $('lbMe').textContent = myName(); $('lbOp').textContent = net.name; $('bStart').hidden = $('bCopy').hidden = true; $('lbMsg').textContent = `${ARENAS[net.cfg.arena].name}, ${net.cfg.rules} rules. Waiting for ${net.name} to start.`; } },
  full() { net.full = true; }, ping(m) { send({ t: 'pong', at: m.at }); }, pong(m) { net.ping = lerp(net.ping, performance.now() - m.at, .3); },
  start(m) { if (net.host) return; net.again = [false, false]; startMatch('online'); serve(m.who); },
  serve(m) { if (net.host) return; if (state === 'replay' || state === 'goal') { rep = null; $('bars').classList.remove('on'); view.zoomT = 1; } serve(m.who === 'me' ? 'me' : 'op'); },
  hand(m) { let p = pucks.find(q => q.id === m.id); if (!p) { if (state !== 'play') return; p = newPuck(m.id, 0, 0); pucks.push(p); } if (p.gone) return; const ox = p.x, oz = p.z; p.x = -num(m.x, -HW, HW); p.z = -num(m.z, -HL, HL); p.vx = -num(m.vx, -30, 30); p.vz = -num(m.vz, -30, 30); p.last = flip(m.last); p.owner = 'me'; G.rally = num(m.r, 0, 9999); G.lastHit = flip(m.lh);
    const lag = Math.min(net.ping / 2000, .12), n = Math.ceil(lag * 480); for (let i = 0; i < n && !p.gone; i++) stepPuck(p, lag / n); p.ex = clamp(ox - p.x, -1.5, 1.5); p.ez = clamp(oz - p.z, -1.5, 1.5); },
  goal(m) { if (!net.host) return; const p = pucks.find(q => q.id === m.id); if (p) { p.gone = true; award('me', p); } },
  score(m) { if (net.host) return; G.me = num(m.me, 0, WIN); G.op = num(m.op, 0, WIN); const p = pucks.find(q => q.id === m.id) || newPuck(m.id, 0, m.by === 'me' ? -HL : HL); p.gone = true; scored(m.by === 'me' ? 'me' : 'op', p, !!m.more, !!m.win, !!m.re); },
  orb(m) { if (POWERS[m.type]) addOrb(m.id, m.type, -num(m.x, -3, 3), -num(m.z, -3, 3)); }, pick(m) { if (net.host) { const o = orbs.find(o => o.id === m.id); if (o) applyPower(o.id, o.type, flip(m.who), true); } },
  fx(m) { if (POWERS[m.type]) applyPower(m.id, m.type, flip(m.who), false); }, ev(m) { setEvent(!!m.on, false); }, noshield(m) { eff[flip(m.who)] && (eff[flip(m.who)].shield = 0); },
  emo(m) { bubble(String(m.e).slice(0, 4)); }, again() { net.again[1] = true; $('eMsg').textContent = net.name + ' wants a rematch'; tryAgain(); }
};
function onFast(m) {
  net.last = performance.now(); if (!m || m.s <= net.rseq) return; net.rseq = m.s; const lag = Math.min(net.ping / 2000, .12);
  op.tx = -num(m.p[0], -HW, HW); op.tz = -num(m.p[1], 0, HL);
  for (const k of m.k) { const p = pucks.find(q => q.id === k[0]); if (!p || p.owner === 'me' || p.gone) continue; const vx = -num(k[3], -30, 30), vz = -num(k[4], -30, 30), x = -num(k[1], -HW, HW) + vx * lag, z = -num(k[2], -HL - 1, HL + 1) + vz * lag, ex = p.x - x, ez = p.z - z; p.x = clamp(x, -HW + PR, HW - PR); p.z = z; p.vx = vx; p.vz = vz; p.ex = clamp(p.ex + ex, -2, 2); p.ez = clamp(p.ez + ez, -2, 2); }
}
function netTick() {
  if (!net.on || !net.f?.open || state === 'over') return;
  for (const p of pucks) if (p.owner === 'me' && p.z < -.15 && !p.gone && state === 'play') { p.owner = 'op'; send({ t: 'hand', id: p.id, x: r3(p.x), z: r3(p.z), vx: r3(p.vx), vz: r3(p.vz), last: p.last, r: G.rally, lh: G.lastHit }); }
  net.f.send({ s: ++net.seq, p: [r3(me.x), r3(me.z)], k: pucks.filter(p => p.owner === 'me' && !p.gone).map(p => [p.id, r3(p.x), r3(p.z), r3(p.vx), r3(p.vz)]) });
}
function tryAgain() { if (net.again[0] && net.again[1] && net.host) beginOnline(); }
function beginOnline() { net.again = [false, false]; const who = Math.random() < .5 ? 'me' : 'op'; net.cfg = { arena: set.arena, rules: set.rules }; startMatch('online'); send({ t: 'start', who: flip(who) }); serve(who); }
const myName = () => (set.name || 'Player').slice(0, 10);

/* ===================================================================
   14. INPUT
   =================================================================== */
const keys = {}; let keyMode = false;
function point(e) {
  const px = view.ox + e.clientX / innerWidth * view.w, py = view.oy + e.clientY / innerHeight * view.h, [x, z] = toTable(px, py, .1); keyMode = false;
  if (state === 'attract') return; const touch = e.pointerType === 'touch', k = touch ? 1 : set.speed; me.tx = clamp(x * k, -HW, HW); me.tz = clamp(touch ? z - .95 : 3 + (z - 3) * k, RR, HL);          // above a finger, exactly on a mouse
}
addEventListener('pointermove', point); addEventListener('pointerdown', e => { audioOn(); point(e); if (state === 'replay' && !net.on && !e.target.closest('button')) endReplay(); });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && e.target.id === 'iCode' && !$('bJoin').disabled) joinRoom($('iCode').value); return; } const k = e.key.toLowerCase(); keys[k] = true; audioOn(); if (k.startsWith('arrow')) e.preventDefault(); if ((k === 'p' || k === 'escape') && !e.repeat) togglePause(); if (k === ' ' && state === 'replay' && !net.on) endReplay(); });
// the whole menu also works from the keyboard, in case the mouse ever does not
addEventListener('keydown', e => {
  if (!document.body.classList.contains('menu') || e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey || $('shop').classList.contains('on')) return;
  const home = document.querySelector('#menu section:not([hidden])')?.dataset.tab === 'home', k = e.key.toLowerCase(), press = id => { e.preventDefault(); $(id).click(); };
  if (home) { const i = '1234'.indexOf(k); if (i >= 0) { e.preventDefault(); $('arenas').children[i]?.click(); } else if (k === 'enter' && e.target.tagName !== 'BUTTON') press('bPlay'); else if (k === 't') press('bTour'); else if (k === 'f') press('bOnline'); else if (k === 's') press('bShop'); else if (k === 'd') { e.preventDefault(); const l = Object.keys(LEVELS); set.level = l[(l.indexOf(set.level) + 1) % l.length]; saveSet(); refreshMenu(); } }
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const kv = [0, 0]; function aim(vx, vz, dt) { const k = 1 - Math.exp(-16 * dt); kv[0] += (vx - kv[0]) * k; kv[1] += (vz - kv[1]) * k; me.tx = clamp(me.x + kv[0] * dt, -HW, HW); me.tz = clamp(me.z + kv[1] * dt, RR, HL); }
function keyMove(dt) {
  const x = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0), z = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0); if (!x && !z) { if (keyMode) aim(0, 0, dt); return; }
  if (!keyMode) { keyMode = true; } const l = Math.hypot(x, z); aim(x / l * 15, z / l * 15, dt);
}
function togglePause() { if (state === 'attract' || state === 'over') return; if (net.on) { $('pause').classList.toggle('on'); return; } paused = !paused; $('pause').classList.toggle('on', paused); }
document.addEventListener('visibilitychange', () => { if (document.hidden && !net.on && !paused && document.body.classList.contains('play')) togglePause(); });

/* ===================================================================
   15. INTERFACE
   =================================================================== */
const texts = {}; const txt = (id, v) => { if (texts[id] !== v) $(id).textContent = texts[id] = v; };
function hudNums() { txt('vMe', G.me); txt('vOp', G.op); txt('vRally', G.rally); txt('vTop', G.top); }
function banner(a, b, d, c) { const e = $('banner'); $('bt').textContent = a; $('bt').style.color = css(new THREE.Color(c).lerp(new THREE.Color(0xffffff), .25).getHex()); $('bs').textContent = b || ''; e.style.setProperty('--d', d + 's'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('toasts').append(d); setTimeout(() => d.remove(), 3400); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); }
function bubble(e) { const b = $('bubble'); b.textContent = e; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
function closeSheets() { for (const s of document.querySelectorAll('.sheet')) s.classList.remove('on'); $('banner').classList.remove('on'); $('bars').classList.remove('on'); view.zoomT = 1; rep = null; }
function tab(n) { for (const s of document.querySelectorAll('#menu section')) s.hidden = s.dataset.tab !== n; $('menu').scrollTop = 0; }
const effEls = {};
function drawEffects() {
  if (state === 'attract') { for (const k in effEls) { effEls[k].remove(); delete effEls[k]; } return; }
  for (const w of ['me', 'op']) for (const k of ['big', 'shield', 'freeze']) { const id = w + k, left = (eff[w][k] || 0) - T; if (left > 0) { let e = effEls[id]; if (!e) { e = effEls[id] = document.createElement('div'); e.innerHTML = '<span></span><i></i>'; e.firstChild.textContent = (w === 'me' ? 'You: ' : G.opName + ': ') + { big: 'giant mallet', shield: 'goal shield', freeze: 'frozen' }[k]; e.style.color = css(POWERS[k].col); $('effects').append(e); } e.lastChild.style.transform = `scaleX(${left / POWERS[k].dur})`; } else if (effEls[id]) { effEls[id].remove(); delete effEls[id]; } }
}
function seg(el, items, cur, on) { el.replaceChildren(...items.map(([v, label, o = {}]) => { const b = document.createElement('button'); b.textContent = label; if (o.t) b.style.setProperty('--t', o.t); if (o.l) { b.disabled = true; b.dataset.l = o.l; } if (o.title) { b.title = o.title; b.setAttribute('aria-label', o.title); } b.className = v === cur ? 'on' : ''; b.setAttribute('aria-pressed', v === cur); b.onclick = e => { e.preventDefault(); e.stopPropagation(); sfx.click(); on(v); refreshMenu(); }; return b; })); }
function refreshMenu() {
  $('mCr').textContent = fmt(bank.cr);
  const lv = levelOf(prog.xp); $('rkL').textContent = lv; $('rkN').textContent = `${rankOf(lv)}, ${prog.wins} ${prog.wins === 1 ? 'win' : 'wins'}`; $('rkB').style.width = (prog.xp - xpFor(lv)) / (xpFor(lv + 1) - xpFor(lv)) * 100 + '%';
  $('title').innerHTML = `<span class="me">${A.title[0]}</span><span class="op">${A.title[1]}</span>`; $('adesc').textContent = A.desc;
  for (const b of $('arenas').children) { b.classList.toggle('on', b.dataset.a === set.arena); b.setAttribute('aria-pressed', b.dataset.a === set.arena); }
  seg($('segLevel'), Object.entries(LEVELS).map(([k, l]) => [k, l.name]), set.level, v => { set.level = v; saveSet(); });
  seg($('segRules'), [['arcade', 'Arcade', { title: 'Power-ups and arena events' }], ['classic', 'Classic', { title: 'Just you and the puck' }]], set.rules, v => { set.rules = v; saveSet(); });
  seg($('segTrail'), TRAILS.map((t, i) => [i, '', { title: t.name + (lv < t.lv ? `, unlocks at level ${t.lv}` : ''), l: lv < t.lv ? 'Lv ' + t.lv : '', t: t.rainbow ? 'linear-gradient(90deg,#f44,#fd4,#4f8,#4af,#c4f)' : `linear-gradient(90deg,${css(t.b ?? A.ac)},${css(t.a ?? A.puck)})` }]), set.trail, v => { set.trail = v; saveSet(); });
  const now = prog.tour % 4; $('tourList').innerHTML = TOUR.map(([a, l], i) => `<li class="${i < now ? 'done' : i === now ? 'now' : ''}"><i style="background-image:url(${art(a + '_thumb')})"></i><div><b>${ARENAS[a].boss}</b><small>${ARENAS[a].name}</small></div><small>${i < now ? 'Beaten' : LEVELS[l].name}</small></li>`).join('');
}
const fmt = n => n.toLocaleString('en-US'), skinUrls = {};
const skinUrl = id => skinUrls[id] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob($('art-sk-' + id).textContent.trim()), c => c.charCodeAt(0))], { type: 'image/webp' }));
/* ===================================================================
   GOAL ANIMATIONS: effects you buy in the shop and play when you score.
   Every effect is a few "layers"; the same recipe drives the real 3D
   particles in the game and the small 2D preview in the shop.
   =================================================================== */
const RB = [0xff4a6a, 0xffb02b, 0xffe84a, 0x4aff7a, 0x4ad0ff, 0xb46bff, 0xff6ad5], GOLD = [0xffd23a, 0xffe98a, 0xffb02b, 0xffffff], FIRE = [0xff3a08, 0xff7a20, 0xffb02b, 0xffe98a], ICE = [0x4ad0ff, 0x9ae8ff, 0xffffff, 0x6a8cff],
  PINK = [0xff6ad5, 0xff9ad9, 0xffffff, 0xff3a8a], GRN = [0x4aff7a, 0x9affc0, 0x4affe0, 0xb46bff], PUR = [0xb46bff, 0xd89aff, 0x6a4aff, 0xffffff], SNOW = [0xffffff, 0xcfe9ff, 0x9ad0ff];
// [id, name, rarity, price, layers, extras]   p = pattern, n = particles, s = speed, c = colours, z = size, L = life, g = gravity, w = waves, d = ms between waves, at = start delay
const CELS = [
  ['c0', 'Classic Goal', 0, 0, [{ p: 'burst', n: 50, s: 7, c: [0xffffff, 0x4ad0ff, 0xff6ad5], g: 5 }]],
  ['c1', 'Confetti Pop', 0, 20000, [{ p: 'fountain', n: 110, s: 12, c: RB, z: .11, L: [1.2, 2], g: 10, sp: .7 }, { p: 'burst', n: 40, s: 6, c: RB, z: .1, g: 8 }]],
  ['c2', 'Sparkler', 0, 25000, [{ p: 'spiral', arms: 2, n: 8, w: 22, d: 38, rot: .55, s: 7, c: GOLD, z: .09, L: [.5, .9], g: 3 }]],
  ['c3', 'Bubble Pop', 0, 30000, [{ p: 'burst', n: 55, s: 4, c: ICE, z: .22, g: -2, dr: 2.2, L: [1, 1.8] }, { p: 'ring', n: 24, s: 5, c: [0xffffff], z: .15, g: -1, dr: 2, at: 150 }]],
  ['c4', 'Pixel Blast', 0, 40000, [{ p: 'ring', n: 36, w: 3, d: 130, s: 9, c: [0x4aff7a, 0xffffff, 0x4affe0], z: .14, g: 0, dr: 1.8, L: [.5, .8] }, { p: 'ring', n: 24, w: 3, d: 130, s: 5, a0: .13, c: [0xffffff], z: .1, g: 0, dr: 1.8, L: [.5, .8] }]],
  ['u1', 'Fireworks', 1, 45000, [{ p: 'burst', n: 80, w: 3, d: 280, rx: 3, h: 2.6, s: 7, c: [...GOLD, ...RB], cw: 1, z: .12, g: 3.5, L: [.9, 1.5] }]],
  ['u2', 'Heart Shower', 1, 55000, [{ p: 'heart', n: 70, w: 3, d: 230, rx: 1.8, h: 1.6, s: 6.5, c: PINK, z: .14, g: 1.5, L: [1.2, 1.8] }, { p: 'rain', n: 40, s: 2, c: PINK, z: .08, L: [1.5, 2.2], g: 0, h: 3.5 }]],
  ['u3', 'Snowfall', 1, 65000, [{ p: 'rain', n: 18, w: 10, d: 120, s: 2.4, dx: .3, c: SNOW, z: .11, L: [1.7, 2.3], g: 0, h: 3.6 }, { p: 'burst', n: 40, s: 4, c: SNOW, z: .09, g: -.5, dr: 2.2, L: [1, 1.6] }]],
  ['u4', 'Neon Rings', 1, 80000, [{ p: 'ring', n: 56, w: 5, d: 130, s: 5, ss: 1.6, c: [0x4ad0ff, 0xff6ad5], cw: 1, z: .12, g: 0, dr: .8, L: [.8, 1.1] }], { sh: 4 }],
  ['r1', 'Lightning Strike', 2, 90000, [{ p: 'fountain', n: 60, w: 5, d: 90, s: 17, sp: 1.4, c: [0xffffff, 0x9ae8ff, 0xb8c8ff], z: .1, L: [.25, .5], g: 0, dr: 0 }], { sh: 9, f: 0xdfeaff }],
  ['r2', 'Rose Petals', 2, 110000, [{ p: 'rain', n: 14, w: 9, d: 110, s: 1.6, dx: .7, c: [0xff2a5a, 0xff6a8a, 0xc41a44], z: .16, L: [2, 2.8], g: 0, h: 3.6 }, { p: 'burst', n: 45, s: 5, c: [0xff2a5a, 0xff6a8a], z: .14, g: 2, L: [1, 1.6] }]],
  ['r3', 'Star Burst', 2, 140000, [{ p: 'star', n: 100, s: 8.5, c: GOLD, z: .13, g: 0, dr: 1.2, L: [1, 1.2], h: 1.6 }, { p: 'star', n: 70, s: 5, c: [0xffffff, 0xffe98a], z: .1, g: 0, dr: 1.2, L: [1, 1.2], h: 1.6, at: 160 }, { p: 'burst', n: 50, s: 9, c: GOLD, z: .08, g: 4, at: 100 }], { sh: 5 }],
  ['r4', 'Aurora Wave', 2, 170000, [{ p: 'line', n: 16, w: 18, d: 55, s: 4.5, c: GRN, z: .22, L: [1.1, 1.7], g: -1.5, dr: 1 }], { f: 0x4aff9a }],
  ['e1', 'Meteor Shower', 3, 190000, [{ p: 'rain', n: 12, w: 10, d: 100, s: 11, dx: -6, c: FIRE, z: .17, L: [.45, .75], g: 0, dr: 0, h: 5 }, { p: 'burst', n: 70, s: 8, c: FIRE, z: .13, g: 6, at: 650 }], { sh: 10 }],
  ['e2', 'Sakura Storm', 3, 230000, [{ p: 'spiral', arms: 5, n: 10, w: 26, d: 45, rot: .38, s: 6.5, c: PINK, z: .14, g: -1, L: [1, 1.5], dr: 1.2 }, { p: 'rain', n: 60, s: 1.5, dx: .5, c: PINK, z: .12, L: [2, 2.6], g: 0, h: 3.6, at: 300 }]],
  ['e3', 'Electro Storm', 3, 270000, [{ p: 'burst', n: 34, w: 9, d: 85, rx: 3.6, h: 1.4, s: 5.5, c: [0xffffff, 0x9ae8ff, 0x4ad0ff], z: .09, L: [.2, .4], g: 0, dr: 1 }, { p: 'ring', n: 50, w: 3, d: 150, s: 12, c: ICE, z: .1, g: 0, dr: 1.6, L: [.4, .6] }], { sh: 11, f: 0x9ae8ff }],
  ['e4', 'Cyber Glitch', 3, 320000, [{ p: 'line', n: 26, w: 7, d: 70, s: 9, c: [0xff2ad4, 0x4affe0, 0xffffff, 0xb8ff2a], z: .12, L: [.3, .5], g: 0, dr: 0 }, { p: 'ring', n: 44, w: 3, d: 110, s: 12, c: [0xff2ad4, 0x4affe0], cw: 1, z: .11, g: 0, dr: 1.5, L: [.4, .6], at: 100 }], { sh: 9, f: 0xff2ad4 }],
  ['l1', 'Phoenix Rising', 4, 350000, [{ p: 'fountain', n: 150, s: 15, sp: .32, c: FIRE, z: .18, g: 3, L: [1.3, 2.2] }, { p: 'fountain', n: 80, s: 11, a0: 2.45, sp: .25, c: FIRE, z: .15, g: 2.5, L: [1, 1.6], at: 120 }, { p: 'fountain', n: 80, s: 11, a0: .69, sp: .25, c: FIRE, z: .15, g: 2.5, L: [1, 1.6], at: 120 }], { sh: 12, f: 0xff7a20 }],
  ['l2', 'Dragon Fire', 4, 450000, [{ p: 'spiral', arms: 4, n: 14, w: 24, d: 34, rot: .5, s: 11, c: FIRE, z: .18, g: -2, L: [.7, 1.2], dr: 1.3 }, { p: 'ring', n: 60, s: 13, c: FIRE, z: .15, g: 0, dr: 1.6, L: [.5, .8], at: 500 }], { sh: 14, f: 0xff4a10 }],
  ['l3', 'Golden Jackpot', 4, 550000, [{ p: 'rain', n: 14, w: 16, d: 70, s: 5, c: GOLD, z: .18, g: 6, L: [1.3, 2], h: 3.6 }, { p: 'fountain', n: 130, s: 13, sp: .6, c: GOLD, z: .13, g: 9, L: [1.3, 2] }], { sh: 8, f: 0xffd23a }],
  ['m1', 'Supernova', 5, 600000, [{ p: 'ring', n: 64, w: 4, d: 110, s: 6, ss: 1.5, c: [0xffffff, 0xffd23a, 0xff7a20], z: .15, g: 0, dr: .9, L: [.8, 1.1] }, { p: 'burst', n: 180, s: 15, c: [0xffffff, ...GOLD], z: .14, g: 0, dr: 1.4, L: [.8, 1.4], at: 200 }], { sh: 18, f: 0xffffff }],
  ['m2', 'Black Hole', 5, 750000, [{ p: 'implode', n: 130, r: 4.6, s: 6.6, c: PUR, z: .12, g: 0, dr: 0, L: [.7, .7], h: 1.8 }, { p: 'burst', n: 220, s: 16, c: [...PUR, 0xff6ad5], z: .14, g: 1, dr: 1.2, L: [.9, 1.5], at: 720, h: 1.8 }], { sh: 20, f: 0xb46bff, snap: 1 }],
  ['m3', 'Galaxy Spiral', 5, 900000, [{ p: 'spiral', arms: 6, n: 12, w: 30, d: 30, rot: .3, s: 10, c: [0x4ad0ff, 0xb46bff, 0xff6ad5, 0xffffff], z: .12, g: 0, dr: .9, L: [1, 1.5], h: 1.4 }, { p: 'ring', n: 70, w: 2, d: 300, s: 9, c: [0xffffff], z: .08, g: 0, dr: 1, L: [.8, 1.2], h: 1.4, at: 400 }], { sh: 14, f: 0xb46bff }],
  ['x1', 'Rainbow Cataclysm', 6, 920000, [{ p: 'ring', n: 84, w: 5, d: 110, s: 5, ss: 1.5, c: RB, cm: 1, z: .14, g: 0, dr: .9, L: [.9, 1.2], h: 1.4 }, { p: 'star', n: 100, s: 9, c: RB, cm: 1, z: .13, g: 0, dr: 1.2, L: [1, 1.3], h: 1.6, at: 300 }, { p: 'heart', n: 80, s: 6, c: RB, cm: 1, z: .13, g: 1, dr: 1.2, L: [1.2, 1.7], h: 1.4, at: 650 }, { p: 'rain', n: 16, w: 12, d: 90, s: 3, c: RB, z: .15, g: 0, L: [1.8, 2.4], h: 3.8, at: 700 }, { p: 'fountain', n: 160, s: 14, sp: .5, c: RB, z: .12, g: 8, L: [1.4, 2.2], at: 900 }], { sh: 22, f: 0xffffff, snap: .8 }],
  ['x2', 'Big Bang', 6, 1000000, [{ p: 'implode', n: 160, r: 5.4, s: 7.7, c: RB, z: .12, g: 0, dr: 0, L: [.7, .7], h: 1.8 }, { p: 'burst', n: 300, s: 18, c: [0xffffff, 0xffe98a, 0xffffff], z: .15, g: 0, dr: 1.3, L: [.9, 1.5], at: 720, h: 1.8 }, { p: 'ring', n: 90, w: 3, d: 140, s: 7, ss: 1.4, c: RB, cm: 1, z: .13, g: 0, dr: .9, L: [.9, 1.2], at: 760, h: 1.8 }, { p: 'star', n: 100, s: 9, c: GOLD, z: .12, g: 0, dr: 1.2, L: [1, 1.3], at: 1050, h: 1.8 }, { p: 'rain', n: 16, w: 12, d: 90, s: 3.5, c: GOLD, z: .15, g: 2, L: [1.6, 2.2], h: 3.8, at: 1250 }], { sh: 26, f: 0xffffff, snap: 1 }]
].map(([id, name, r, p, def, fx]) => ({ id, name, r, p, def, fx: fx || {} }));
const CEL = Object.fromEntries(CELS.map(k => [k.id, k]));
// one wave of one layer; put(lateral, height, vLateral, vUp, life, size, colour, gravity, drag) is the 3D or 2D particle maker
function celSpawn(l, w, put) {
  const n = l.n || 60, cs = l.c || RB, [l0, l1] = l.L || [.6, 1.2], g = l.g ?? 6, dr = l.dr ?? 1.4, z = l.z || .13, s = (l.s || 9) * (l.ss ? 1 + w * (l.ss - 1) / Math.max(1, (l.w || 1) - 1) : 1);
  const ox = l.rx ? rand(-l.rx, l.rx) : 0, oy = l.h || 0, base = (l.a0 || 0) + (l.rot || 0) * w, wc = l.cw ? pick(cs) : 0;
  for (let i = 0; i < n; i++) {
    const f = i / n, col = wc || (l.cm ? cs[f * cs.length | 0] : pick(cs)); let u = ox, v = oy, vu = 0, vv = 0, a, k;
    switch (l.p) {
      case 'burst': a = rand(0, 6.283); k = s * rand(.25, 1); vu = Math.cos(a) * k; vv = Math.sin(a) * k; break;
      case 'ring': a = f * 6.283 + base; vu = Math.cos(a) * s; vv = Math.sin(a) * s * .8; break;
      case 'fountain': a = (l.a0 || 1.5708) + rand(-1, 1) * (l.sp || .55); k = s * rand(.55, 1); vu = Math.cos(a) * k; vv = Math.sin(a) * k; break;
      case 'spiral': a = (i % (l.arms || 3)) / (l.arms || 3) * 6.283 + base; k = s * (.3 + .7 * f); vu = Math.cos(a) * k; vv = Math.sin(a) * k * .8; break;
      case 'rain': u = ox + rand(-4.6, 4.6); v = oy + rand(0, 1.6); vu = (l.dx || 0) + rand(-.3, .3); vv = -s * rand(.6, 1); break;
      case 'line': u = ox + rand(-4, 4); v = oy + rand(0, .4); vv = s * rand(.5, 1.2); vu = l.dx || 0; break;
      case 'star': { const t = f * 10, j = t | 0, q = t - j, A = j * Math.PI / 5 + 1.5708, B = (j + 1) * Math.PI / 5 + 1.5708, ra = j % 2 ? .42 : 1, rb = (j + 1) % 2 ? .42 : 1; vu = (Math.cos(A) * ra * (1 - q) + Math.cos(B) * rb * q) * s; vv = (Math.sin(A) * ra * (1 - q) + Math.sin(B) * rb * q) * s; break; }
      case 'heart': { const t = f * 6.283; vu = 16 * Math.sin(t) ** 3 / 16 * s; vv = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 * s + s * .12; break; }
      case 'implode': a = f * 6.283 + rand(-.05, .05); k = l.r || 4; u = ox + Math.cos(a) * k; v = oy + Math.sin(a) * k * .6; vu = -Math.cos(a) * s; vv = -Math.sin(a) * s * .6; break;
    }
    put(u, v, vu, vv, rand(l0, l1), z * rand(.8, 1.2), col, g, dr);
  }
}
const celPlan = def => def.flatMap(l => Array.from({ length: l.w || 1 }, (_, w) => [(l.at || 0) + w * (l.d || 0), l, w])).sort((a, b) => a[0] - b[0]);
// play it for real, at the goal the puck went into (s = +1 near goal, -1 far goal)
function celebrate(id, gx, s) {
  const k = CEL[id]; if (!k || !k.def.length || !k.r && id === 'c0') return;
  const gz = s * (HL - .3), put = (u, v, vu, vv, L, z, c, g, dr) => spark(gx + u, .12 + Math.max(0, v), gz - s * rand(0, .7), vu, vv * 1.15, -s * rand(.3, 3.6), L, z * 1.1, c, g, dr), f = k.fx, col = f.f ?? RAR[k.r][1];
  for (const [t, l, w] of celPlan(k.def)) t ? setTimeout(() => celSpawn(l, w, put), t) : celSpawn(l, w, put);
  if (f.sh) shake(f.sh); if (k.r > 1) { flashAt(gx, gz, col, 4 + k.r, .7, 1.4); wave(gx, gz, .6 + k.r * .15); }
}
const celBot = { neon: 'e3', wasteland: 'c4', temple: 'l3', gothic: 'm2' }, opCel = () => net.on ? net.cel : G.mode === 'tour' ? celBot[TOUR[prog.tour % 4][0]] : '';
// the flat 2D version that the shop shows
const glows = {};
const glow = c => glows[c] ??= (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 48; const g = cv.getContext('2d'), q = g.createRadialGradient(24, 24, 0, 24, 24, 24), h = '#' + c.toString(16).padStart(6, '0'); q.addColorStop(0, '#fff'); q.addColorStop(.25, h); q.addColorStop(1, h + '00'); g.fillStyle = q; g.fillRect(0, 0, 48, 48); return cv; })();
function celStep(s, dt) {
  while (s.q.length && s.q[0][0] <= s.t * 1000) { const [, l, w] = s.q.shift(); celSpawn(l, w, (u, v, vu, vv, L, z, c, g, dr) => s.ps.push({ u, v, vu, vv, L, m: L, z, c, g, dr })); }
  for (const p of s.ps) { p.L -= dt; const d = Math.exp(-p.dr * dt); p.vu *= d; p.vv = p.vv * d - p.g * dt; p.u += p.vu * dt; p.v += p.vv * dt; if (p.v < 0 && p.g > 0) { p.v = 0; p.vv *= -.45; } }
  s.ps = s.ps.filter(p => p.L > 0);
}
function celDraw(ctx, W, H, ps, big) {
  ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter'; const sc = H / (big ? 11 : 8.2);
  for (const p of ps) { const k = p.L / p.m, r = p.z * sc * 2.2 * Math.min(1, k * 2.5) + .5; ctx.globalAlpha = Math.min(1, k * 3); ctx.drawImage(glow(p.c), W / 2 + p.u * sc - r, H * .9 - p.v * sc - r, r * 2, r * 2); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function celSnap(k, cv) { const s = { t: 0, ps: [], q: celPlan(k.def) }, T = k.fx.snap || .55; for (let t = 0; t < T; t += 1 / 60) { s.t = t; celStep(s, 1 / 60); } celDraw(cv.getContext('2d'), cv.width, cv.height, s.ps); }
const pv = { s: null, raf: 0, last: 0 };
function celStop() { cancelAnimationFrame(pv.raf); pv.raf = 0; }
function celPreview(id) {
  const k = CEL[id], cv = $('shCan'), ctx = cv.getContext('2d'); celStop(); if (!k) return;
  const run = () => { pv.s = { t: 0, ps: [], q: celPlan(k.def) }; }; run(); pv.last = performance.now();
  const loop = now => { pv.raf = requestAnimationFrame(loop); if (!$('shop').classList.contains('on')) return celStop(); const dt = Math.min(.05, (now - pv.last) / 1000); pv.last = now; pv.s.t += dt; celStep(pv.s, dt); celDraw(ctx, cv.width, cv.height, pv.s.ps, 1); if (pv.s.t > 3.3) run(); };
  pv.raf = requestAnimationFrame(loop);
}

/* ---- shop ---- */
const shop = { f: 'all', sel: '', cards: {}, mode: 'm', snapped: false };
const mine = id => !id || id === 'c0' || bank.own.includes(id) || bank.celOwn.includes(id), item = id => SKIN[id] || CEL[id], eqId = id => CEL[id] ? (bank.cel || 'c0') === id : bank.eq === id;
function equip(id) { if (CEL[id]) { bank.cel = id === 'c0' ? '' : id; saveBank(); send({ t: 'skin', id: bank.eq, cel: bank.cel }); } else { bank.eq = id; saveBank(); dress('me', id); send({ t: 'skin', id, cel: bank.cel }); } }
function buildShop() {
  const g = $('shGrid'), card = (m, id, name, r, p) => { const b = document.createElement('button'); b.className = 'card r' + r; b.dataset.m = m; b.style.setProperty('--r', RAR[r][1]); b.innerHTML = `${m === 'a' ? '<canvas width="300" height="190"></canvas>' : id ? `<img alt="" loading="lazy" decoding="async">` : '<img alt="" class="dflt">'}<b></b><em></em>`; b.children[1].textContent = name; if (id && m === 'm') lazy.observe(b); b.dataset.id = id; b.onclick = () => { sfx.click(); shop.sel = id; drawShop(); }; b.ondblclick = () => mine(id) && (equip(id), drawShop()); g.append(b); shop.cards[id] = b; };
  const lazy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.firstChild.src = skinUrl(e.target.dataset.id); lazy.unobserve(e.target); } }, { root: g, rootMargin: '300px' });
  card('m', '', 'Arena mallet', 0, 0); for (const k of SKINS) card('m', k.id, k.name, k.r, k.p); for (const k of CELS) card('a', k.id, k.name, k.r, k.p);
  $('shOdds').innerHTML = RAR.map(([n, c, o]) => `<li style="--r:${c}"><b>${n}</b>${o}%</li>`).join('');
}
function openShop() { audioOn(); sfx.click(); if (!shop.cards['']) buildShop(); shop.sel = shop.mode === 'a' ? bank.cel || 'c0' : bank.eq; $('shop').classList.add('on'); drawShop(); shop.cards[shop.sel].scrollIntoView({ block: 'center' }); }
function closeShop() { sfx.click(); celStop(); $('shop').classList.remove('on'); refreshMenu(); }
function drawShop() {
  $('shCr').textContent = fmt(bank.cr); const an = shop.mode === 'a', mk = (n, v) => { const b = document.createElement('button'); b.textContent = n; b.className = v === shop.mode ? 'on' : ''; b.setAttribute('aria-pressed', v === shop.mode); b.onclick = () => { if (v === shop.mode) return; sfx.click(); shop.mode = v; shop.f = 'all'; shop.sel = v === 'a' ? bank.cel || 'c0' : bank.eq; $('shGrid').scrollTop = 0; drawShop(); shop.cards[shop.sel].scrollIntoView({ block: 'center' }); }; return b; };
  $('shMode').replaceChildren(mk('Mallets', 'm'), mk('Animations', 'a'));
  if (an && !shop.snapped) { shop.snapped = true; for (const k of CELS) celSnap(k, shop.cards[k.id].firstChild); }
  $('shTabs').replaceChildren(...[['all', 'All', ''], ['own', 'Owned', ''], ...RAR.map(([n, c], i) => [i, n, c])].map(([v, n, c]) => { const b = document.createElement('button'); b.textContent = n; if (c) b.style.setProperty('--r', c); b.className = v === shop.f ? 'on' : ''; b.setAttribute('aria-pressed', v === shop.f); b.onclick = () => { sfx.click(); shop.f = v; $('shGrid').scrollTop = 0; drawShop(); }; return b; }));
  shop.cards[''].firstChild.src = art(set.arena + '_me');
  for (const [id, b] of Object.entries(shop.cards)) { const k = item(id); b.hidden = b.dataset.m !== shop.mode || !(shop.f === 'all' || (shop.f === 'own' ? mine(id) : k && k.r === shop.f)); b.classList.toggle('sel', id === shop.sel); b.classList.toggle('mine', mine(id)); b.lastChild.textContent = eqId(id) || (!id && !bank.eq) ? 'Equipped' : mine(id) ? 'Owned' : fmt(k.p); b.lastChild.className = mine(id) ? '' : 'cr'; }
  const k = item(shop.sel), R = k ? RAR[k.r] : null, own = mine(shop.sel), eq = shop.sel === '' ? !bank.eq : eqId(shop.sel), short = k ? k.p - bank.cr : 0, v = $('shView'), b = $('shBuy');
  v.className = (k ? 'r' + k.r : '') + (an ? ' anim' : ''); v.style.setProperty('--r', R ? R[1] : 'var(--me)');
  if (an) { if (pv.id !== shop.sel || !pv.raf) { pv.id = shop.sel; celPreview(shop.sel); } } else { celStop(); pv.id = ''; $('shImg').src = k ? skinUrl(k.id) : art(set.arena + '_me'); }
  $('shName').textContent = k ? k.name : 'Arena mallet'; $('shRar').textContent = an ? (R[0] + ' goal animation') : R ? R[0] : 'Changes with each arena';
  b.disabled = eq || (!own && short > 0); b.className = 'go' + (own ? '' : ' cr'); b.textContent = eq ? 'Equipped' : own ? 'Equip' : fmt(k.p);
  $('shNote').textContent = !own && short > 0 ? `You need ${fmt(short)} more crystals` : !own ? 'Buy and equip' : an ? 'Plays when you score' : '';
}
$('shBuy').onclick = () => {
  const id = shop.sel, k = item(id), an = !!CEL[id];
  if (k && !mine(id)) { if (bank.cr < k.p) return; bank.cr -= k.p; (an ? bank.celOwn : bank.own).push(id); sfx.win(true); if (an) { pv.id = ''; } else { const i = $('shImg'); i.classList.remove('pop'); void i.offsetWidth; i.classList.add('pop'); } toast(`${k.name} is yours`); } else sfx.power();
  equip(id); drawShop();
};
$('shClose').onclick = closeShop; addEventListener('keydown', e => { if (e.key === 'Escape' && $('shop').classList.contains('on')) { e.stopImmediatePropagation(); closeShop(); } }, true);
const art = n => 'data:image/webp;base64,' + $('art-' + n).textContent.trim();
async function getTex(n) { if (artTex[n]) return artTex[n]; const im = new Image(); im.src = art(n); await im.decode(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; renderer.initTexture(t); return artTex[n] = t; }
let arenaJob = 0;
async function applyArena(id, save = true) {
  const job = ++arenaJob, map = await getTex(id); await Promise.all(['me', 'op', 'pk'].map(k => getTex(id + '_' + k))); if (job !== arenaJob) return;
  set.arena = id; A = ARENAS[id]; if (save) saveSet();
  arenaU.map.value = map; arenaU.bg.value.set(A.bg);
  arenaU.fl.value.forEach((v, i) => { const f = A.flames[i]; f ? v.set(...f) : v.set(-9999, -9999, 1, 1); });
  key.color.set(A.key); sideL.color.set(A.kL); sideR.color.set(A.kR); 
  dress('me', bank.eq); dress('op', malletP.op.want); for (const q of puckP) q.m.material.uniforms.map.value = artTex[id + '_pk'];
  const r = document.documentElement.style; for (const [k, v] of [['me', css(A.me)], ['op', css(A.op)], ['ac', css(A.ac)], ['ink', A.ink], ['panel', A.panel], ['bg', css(A.bg)], ['tf', A.tf], ['uf', A.uf]]) r.setProperty('--' + k, v);
  if (id !== 'neon') r.setProperty('--pill', `url(${art(id + '_pill')})`);
  P.life.fill(0); for (const k of ORDER) document.body.classList.toggle(k, k === id); document.title = A.title.join(' '); refreshMenu();
  if (state === 'attract') { clearBoard(); pucks = [newPuck(0, 0, .8)]; pucks[0].vx = 4; pucks[0].vz = 6; }
  await Promise.all([A.digit, A.label].map(f => document.fonts.load(f, '0123456789').catch(() => {}))); sb.dirty = true; wave(0, 0, 1); arenaU.pulse.value = 1;
}
for (const k of ORDER) { const b = document.createElement('button'); b.dataset.a = k; b.style.backgroundImage = `url(${art(k + '_thumb')})`; b.innerHTML = `<span>${ARENAS[k].name}</span>`; b.onclick = () => { audioOn(); sfx.click(); applyArena(k); }; $('arenas').append(b); }
const codeInput = () => { const i = $('iCode'); i.value = i.value.replace(/\D/g, '').slice(0, 6); $('bJoin').disabled = i.value.length !== 6; };
$('iCode').oninput = () => { codeInput(); $('jErr').textContent = ''; }; $('iName').value = set.name; $('iName').oninput = e => { set.name = e.target.value.trim(); saveSet(); };
// Buttons must always work. If anything (an invisible layer, a busy browser, a finger that slid a little) swallows the click,
// find the button under the pointer ourselves and press it.
let pressed = null, clicked = 0;
const buttonAt = (x, y) => { for (const el of document.elementsFromPoint(x, y)) { if (el.closest('input,select,textarea,a,summary,label')) return null; const b = el.closest('button'); if (b && !b.disabled) return b; } return null; };
document.addEventListener('pointerdown', e => { pressed = buttonAt(e.clientX, e.clientY); }, true);
let clickedEl = null; document.addEventListener('click', e => { clicked = performance.now(); clickedEl = e.target; }, true);
document.addEventListener('pointerup', e => { const b = pressed, t = performance.now(), x = e.clientX, y = e.clientY; pressed = null; if (!b) return; setTimeout(() => { if ((clicked < t || !b.contains(clickedEl)) && b.isConnected && !b.disabled && buttonAt(x, y) === b) b.click(); }, 60); }, true);
const speedSeg = () => seg($('segSpeed'), [[1, 'Normal'], [1.3, 'Fast'], [1.6, 'Faster']], set.speed, v => { set.speed = v; saveSet(); speedSeg(); }); speedSeg();
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => { sfx.click(); tab(b.dataset.go); };
$('bPlay').onclick = () => startMatch('quick'); $('bTour').onclick = () => tab('tour'); $('bOnline').onclick = () => { tab('online'); codeInput(); };
const tourStart = async () => { await applyArena(TOUR[prog.tour % 4][0], false); startMatch('tour'); }; $('bTourGo').onclick = tourStart;
$('bHost').onclick = hostRoom; $('bJoin').onclick = () => joinRoom($('iCode').value); $('bLeave').onclick = () => { netClose(); tab('online'); codeInput(); }; $('bStart').onclick = () => { if (net.on) beginOnline(); };
$('bCopy').onclick = async () => { const link = /^https?:$/.test(location.protocol) ? location.origin + location.pathname + '?room=' + net.code : net.code; try { await navigator.clipboard.writeText(link); toast(link === net.code ? 'Code copied' : 'Invite link copied'); } catch { toast('Your code is ' + net.code); } };
$('bEndShop').onclick = () => openShop(); $('bShop').onclick = () => openShop();
$('bPause').onclick = togglePause; $('bResume').onclick = () => togglePause(); $('bRestart').onclick = () => startMatch(G.mode);
const quit = () => { const o = net.on; netClose(); attract(); tab(o ? 'online' : 'home'); refreshMenu(); codeInput(); }; $('bQuit').onclick = $('bEndMenu').onclick = quit;
$('bAgain').onclick = () => { if (net.on) { net.again[0] = true; $('bAgain').disabled = true; $('eMsg').textContent = `Waiting for ${net.name}…`; send({ t: 'again' }); tryAgain(); } else if (G.mode === 'tour') tourStart(); else startMatch(G.mode); };
$('bSound').onclick = () => { audioOn(); set.sound = !set.sound; saveSet(); document.body.classList.toggle('muted', !set.sound); if (master) master.gain.value = set.sound ? .8 : 0; };
$('bLevel').onclick = () => { if (net.on || G.mode === 'tour') return; const k = Object.keys(LEVELS); set.level = k[(k.indexOf(set.level) + 1) % k.length]; saveSet(); $('bLevel').textContent = 'Level: ' + LEVELS[set.level].name; refreshMenu(); };
for (const b of $('emotes').children) b.onclick = () => { bubble(b.textContent); send({ t: 'emo', e: b.textContent }); };

/* ===================================================================
   16. MAIN LOOP
   =================================================================== */
function update(dt) {
  T += dt; const live = state === 'play' || state === 'attract', D = LEVELS[curLevel()];
  const reach = m => clamp(Math.hypot(m.tx - m.x, m.tz - m.z) / dt, 0, 75);       // arrive exactly by the end of this frame, at the real speed of your hand
  let sMe = reach(me), sOp = Math.min(42, reach(op) * .6);
  if (state === 'attract') { sMe = think(me, LEVELS.hard, dt); sOp = think(op, LEVELS.hard, dt); } else { keyMove(dt); sMe = reach(me); if (!net.on) sOp = think(op, D, dt); }
  if (state === 'count') { stT -= dt; const n = Math.ceil(stT / .7); if (n !== view.tick && n > 0) { view.tick = n; banner(String(n), '', .68, 0xffffff); sfx.tick(); } if (stT <= 0) { state = 'play'; banner('Go!', '', .6, A.me); sfx.go(); wave(pucks[0].x, pucks[0].z, .8); } }
  else if (state === 'goal' && (stT -= dt) <= 0) return afterGoal();
  else if (state === 'wait' && (stT -= dt) <= 0 && net.on) netClose('The connection to your friend was lost.');
  const n = Math.max(1, Math.ceil(dt * 480)), h = dt / n;
  for (let i = 0; i < n; i++) {
    moveMallet(me, sMe, h); moveMallet(op, sOp, h);
    if (live) for (const p of pucks) if (!p.gone) stepPuck(p, h);
    if (state === 'count') for (const p of pucks) for (const m of [me, op]) { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 1, k = PR + m.r + .02 - d; if (k > 0) { m.x += dx / d * k; m.z += dz / d * k; } }
    if (state === 'goal') for (const p of pucks) if (p.gone) { p.x += p.vx * h * .5; p.z += p.vz * h * .5; p.vx *= .995; p.vz *= .995; }
  }
  if (live) {
    for (const p of [...pucks]) {
      if (p.gone) continue; const mine = p.owner === 'me';
      if (mine && Math.abs(p.z) > HL + PR * .9) { if (!net.on || p.z > 0) conceded(p.z > 0 ? 'me' : 'op', p); }
      const sp = Math.hypot(p.vx, p.vz), k = Math.round(sp * 5); if (k > G.top && state === 'play') { G.top = k; hudNums(); }
      if (mine) for (const o of orbs) if (Math.hypot(o.x - p.x, o.z - p.z) < PR + .36) takeOrb(o, p);
    }
    const s = pucks.filter(p => p.owner === 'me' && !p.gone && Math.hypot(p.vx, p.vz) < .3); stall = s.length && G.lastHit ? stall + dt : 0;
    if (stall > 3.5) { stall = 0; for (const p of s) { p.vx = -Math.sign(p.x || 1) * 2; p.vz = -Math.sign(p.z || 1) * 2.5; } }        // free a puck nobody can reach
    if (state === 'attract' && Math.random() < dt * .02) { pucks[0].vx += rand(-3, 3); }
    director();
  }
  if (state === 'play' || state === 'goal') { hist.push([me.x, me.z, op.x, op.z, me.r, op.r, ...pucks.slice(0, 3).flatMap(p => [p.x, p.z])]); if (hist.length > 200) hist.shift(); }
  if (ev.on) ev.t += dt;
}
let last = performance.now(), slowF = 0, frames = 0, acc = 0;
const sm = { me: [0, 0], op: [0, 0] };
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min((now - last) / 1000, .05); const real = dt; acc += now - last; last = now;
  if (++frames === 90) { const ms = acc / 90; if (!document.hidden && state !== 'count' && !capped) { if (lastMs && ms > lastMs * .93) { quality = 1; capped = true; resize(); } else if (ms > 19.5 && quality > .6) { lastMs = ms; quality *= .85; resize(); } else lastMs = 0; } frames = 0; acc = 0; }        // lower the resolution on slow machines
  music(); beatPulse *= Math.exp(-7 * real); arenaU.beat.value = beatPulse;
  if (paused) dt = 0; if (slow > 0 && state === 'goal') { slow -= real; dt *= .35; }
  let V = null;
  if (state === 'replay' && rep && !paused) {                                           // slow-motion replay of the last second and a half
    rep.i += real * 60 * .62; const i = Math.min(rep.i | 0, rep.f.length - 1); V = rep.f[i]; view.zoomT = 1.45; const [ix, iy] = toImage(V[6] * .7, clamp(V[7], -4.4, 4)); view.zx += (ix - view.zx) * .08; view.zy += (iy - view.zy) * .08; T += real; if (rep.i >= rep.f.length - 1) endReplay();
  } else if (dt > 0) update(dt);
  netTick(); arenaU.time.value += dt || real * .3; updateFx(dt || 0); sync(dt, real, V);
  view.zoom += ((view.zoomT || 1) - view.zoom) * (1 - Math.exp(-6 * real)); if (view.zoom < 1.002 && (view.zoomT || 1) === 1) { view.zx = CAM.cx; view.zy = CAM.cy; }
  updateView(); arenaU.off.value.set(view.ox, view.oy); arenaU.span.value.set(view.w, view.h); renderer.getDrawingBufferSize(arenaU.res.value); pU.k.value = CAM.f * view.scale * dpr;
  renderer.render(scene, camera);
}
function sync(dt, real, V) {
  // mallets
  [[me, 0], [op, 2]].forEach(([m, o], i) => {
    const x = V ? V[o] : m.x, z = V ? V[o + 1] : m.z, w = i ? 'op' : 'me', q = malletP[w], u = q.m.material.uniforms; m.hit *= Math.exp(-11 * real); m.px = x; m.pz = z;
    const s = sm[w]; s[0] += (clamp(m.vx, -20, 20) - s[0]) * (1 - Math.exp(-16 * real)); const R = (V ? V[4 + i] : m.r) / RR, fr = has(w, 'freeze') && !V;
    q.put(x, z, R, 1 + m.hit * .05, 1 - m.hit * .05, s[0] * -.35); u.tint.value.set(i ? A.op : A.me).multiplyScalar(m.hit * .9); u.ice.value += ((fr ? .72 : 0) - u.ice.value) * .15;
    if (q.au) q.au.material.uniforms.k.value = q.ak * (1 + m.hit * 1.8);
    if (q.skin && q.skin.r > 1 && Math.random() < real * [0, 0, 4, 8, 13, 18, 26][q.skin.r]) { const a = Math.random() * 6.28, k = .62 * R, hot = q.skin.r > 3; spark(x + Math.cos(a) * k, .15, z + Math.sin(a) * k, Math.cos(a) * .4 - Math.sin(a) * (hot ? 1.5 : .3) - m.vx * .04, hot ? 1.5 : .9, Math.sin(a) * .4 + Math.cos(a) * (hot ? 1.5 : .3) - m.vz * .04, rand(.4, 1), q.skin.r > 3 ? .09 : .07, q.skin.r === 6 ? new THREE.Color().setHSL(Math.random(), 1, .6).getHex() : q.skin.r === 5 && Math.random() < .4 ? 0xffffff : q.hc); }
  });
  // pucks
  const li = arenaU.lp.value, lc = arenaU.lc.value; let L = 0; const light = (x, y, z, w, c) => { if (L < NL) { li[L].set(x, y, z, w); lc[L++].copy(c); } };
  puckP.forEach((m, i) => {
    const p = pucks[i], rb = ribbons[i]; let x, z, vis; if (V) { vis = V.length > 6 + i * 2; x = V[6 + i * 2]; z = V[7 + i * 2]; } else if (p) { p.ex *= Math.exp(-11 * real); p.ez *= Math.exp(-11 * real); vis = Math.abs(p.z) < HL + 1.3; x = p.x + p.ex; z = p.z + p.ez; }
    m.show(!!vis); if (!vis) { rb.h.length = 0; rb.m.visible = false; return; }
    const sp = p ? Math.hypot(p.vx, p.vz) : 12, gT = ev.on && set.arena === 'gothic' && !V && Math.abs(z) < HL - .6 ? .05 + .25 * Math.max(0, Math.sin(ev.t * 5)) ** 8 : 1; if (p) p.ghost = lerp(p.ghost, gT, 1 - Math.exp(-6 * real)); const gh = p && !V ? p.ghost : 1, fire = p && p.fire > T;
    const px = m.x || 0, pz = m.z || 0, vsp = V ? Math.min(24, Math.hypot(x - px, z - pz) / Math.max(real, .004)) : sp;
    m.x = x; m.z = z; m.put(x, z, 1, 1, 1, 0, gh); m.m.material.uniforms.tint.value.set(fire ? 0xff5a10 : A.puck).multiplyScalar(fire ? .8 : .1);
    if (dt > 0 || V) rb.push(x, z); const t = TRAILS[set.trail] || TRAILS[0]; rb.u.rb.value = t.rainbow && !fire ? 1 : 0; rb.u.a.value.set(fire ? 0xffe6a0 : t.a ?? (set.arena === 'neon' ? 0xeafaff : set.arena === 'gothic' ? 0xffa0e0 : 0xffe0a0)); rb.u.b.value.set(fire ? 0xff3a08 : t.b ?? (set.arena === 'neon' ? (p?.last === 'op' ? A.op : A.me) : set.arena === 'gothic' ? 0x8a2cff : set.arena === 'wasteland' ? 0xff5a10 : 0xffa010));
    rb.update(fire ? Math.max(vsp, 14) : vsp, true); if (gh < .9) rb.u.k.value *= .22;
    light(x, .42, z, (1 + clamp(vsp / 14, 0, 1.5)) * (fire ? 2 : 1) * lerp(.35, 1, gh) * (set.arena === 'temple' ? .8 : 1.1), tc.set(fire ? 0xff7a20 : A.puck));
    if (vsp > 7 && dt > 0 && Math.random() < vsp * .035) spark(x + rand(-.2, .2), .1, z + rand(-.2, .2), rand(-.8, .8) + (p?.vx || 0) * .12, rand(.2, 1.6), rand(-.8, .8) + (p?.vz || 0) * .12, rand(.3, .8), rand(.05, .11), fire ? 0xff8a30 : t.b ?? A.puck, set.arena === 'wasteland' ? 5 : 1, 1);
  });
  for (const o of orbs) { o.t += dt; const s = Math.min(1, o.t * 3), b = 1 + Math.sin(s * Math.PI) * .3; o.mesh.scale.setScalar(Math.max(.01, s * b)); o.mesh.children[0].position.y = o.mesh.children[1].position.y = o.ring.position.y = .5 + Math.sin(o.t * 2.4) * .07; o.ring.rotation.set(o.t * 1.3, o.t * 2, 0); light(o.x, .5, o.z, 1.2, tc.set(POWERS[o.type].col)); }
  for (const f of flashes) { const k = f.t / f.l; light(f.x, f.y, f.z, f.p * k * k, f.c); }
  while (L < NL) li[L++].w = 0;
  // arena events
  const on = k => { const t = ev.on && set.arena === k ? 1 : 0; return t; }, ease = (o, t) => lerp(o, t, 1 - Math.exp(-7 * real));
  for (const p of portals) { const k = p.material.uniforms.k; k.value = ease(k.value, on('neon')); p.visible = k.value > .01; p.scale.setScalar(.3 + k.value * .7); }
  gears.forEach((g, i) => { const k = ease(g.userData.k || 0, on('wasteland')); g.userData.k = k; g.visible = k > .02; g.scale.setScalar(Math.max(.01, k)); g.rotation.y += (i ? 1 : -1) * real * 4; });
  if (set.arena === 'temple') { ev.a = on('temple') ? ev.a + dt * 1.15 * Math.min(1, ev.t) : ev.a; if (!ev.on && ev.a) { const full = Math.PI * 2, r = ev.a % full; ev.a = r < .02 || r > full - .02 ? 0 : r + (full - r) * (1 - Math.exp(-2.5 * real)); } } else ev.a = 0; arenaU.swirl.value = ev.a;
  arenaU.dim.value = ease(arenaU.dim.value, on('gothic') ? .8 : 1);
  shields.forEach((s, i) => { const k = s.material.uniforms.k; k.value = ease(k.value, has(i ? 'op' : 'me', 'shield') ? 1 : 0); s.visible = k.value > .01; });
  // scoreboard digits pop when they change
  for (const k of ['me', 'op']) if (sb[k] === 0) { sb[k] = .01; sb.dirty = true; } else if (sb[k] < 1) { sb[k] += real * 1.6; if (sb[k] >= 1) { sb[k] = 1; sb.dirty = true; } } if (sb.dirty) { sb.dirty = false; drawScore(); } drawEffects();
}

addEventListener('resize', resize); resize();
if (new URLSearchParams(location.search).has('debug')) window.__nah = { CELS, celebrate, shop, drawShop, bank, SKINS, malletP, dress, equip, openShop, finish, G, scene, renderer, camera,  me, op, net, ev, eff, view, set, prog, LEVELS, think, get pucks() { return pucks; }, get orbs() { return orbs; }, get state() { return state; }, set state(v) { state = v; }, update, setEvent, addOrb, applyPower, startMatch, serve, applyArena, toImage, setPaused(v) { paused = v; } };
applyArena(set.arena, false).then(() => { attract(); refreshMenu(); $('load').classList.add('off'); requestAnimationFrame(frame); const rest = ORDER.filter(k => k !== set.arena); const next = () => { const k = rest.shift(); if (k) getTex(k).then(() => setTimeout(next, 400)); }; setTimeout(next, 900); const r = new URLSearchParams(location.search).get('room'); if (/^\d{6}$/.test(r || '')) { tab('online'); $('iCode').value = r; codeInput(); } })
  .catch(e => { console.error(e); $('load').innerHTML = '<p>The game could not start. It needs a browser with WebGL 2 and hardware acceleration turned on.</p>'; });

// show any error on screen, so a problem can be reported instead of silently breaking the game
{ let n = 0; const show = m => { if (n++ > 2) return; const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;padding:10px 14px;border-radius:10px;background:#300;color:#fff;font:13px/1.35 monospace;pointer-events:none;white-space:pre-wrap'; d.textContent = 'Error: ' + m; document.body.append(d); setTimeout(() => d.remove(), 20000); };
  addEventListener('error', e => show(e.message + ' (' + (e.lineno || '?') + ')')); addEventListener('unhandledrejection', e => show(String(e.reason?.message || e.reason))); }
