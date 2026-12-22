// ───────────── GEOGRAFIA ─────────────
const FLO = { x: -78, z: -8, r: 44 }, LAG = { x: 74, z: 30, r: 36 }, CAMPO = { x: -58, z: 70, w: 21, d: 13.5 }, ARV = { x: -62, z: -104, y: 7.5 }, GELO = -.2, LIMITE = 138;
const BURACOS = [[62, 18, 2.8], [84, 40, 3], [70, 48, 2.4], [92, 22, 2.6], [58, 36, 2.3], [77, 27, 2.2]];
const estrada = new T.CatmullRomCurve3([[2, -46], [36, -52], [70, -42], [101, -56], [98, -86], [68, -110], [38, -92], [10, -110], [-14, -92], [-32, -96], [-47, -101]].map(p => new T.Vector3(p[0], 0, p[1])), false, 'catmullrom', .5);
const RAMPAS = [.2, .47, .78].map(t => { const p = estrada.getPointAt(t), d = estrada.getTangentAt(t); return { t, x: p.x, z: p.z, yaw: Math.atan2(d.x, d.z) }; });

// rampas soltas pelo mundo, para saltar: x, z, direção
const MORRO = { x: 30, z: 97 };
RAMPAS.push(...[[30, 78, 0], [-20, 88, 1.2], [52, -16, 2.6], [-36, -50, -2.7], [100, -14, 2.9], [52, 72, -1.4]].map(([x, z, yaw]) => ({ x, z, yaw, solta: 1 })));
function relevo(x, z) {
  const r = Math.hypot(x, z), dl = Math.hypot(x - LAG.x, z - LAG.z), df = Math.hypot(x - CAMPO.x, z - CAMPO.z);
  const plano = ss(36, 60, r) * ss(LAG.r + 1, LAG.r + 18, dl) * ss(26, 42, df);
  const ond = Math.sin(x * .052 + 1.3) * Math.cos(z * .047 - .6) + .5 * Math.sin(x * .021 - z * .083);
  let h = plano * (1.1 + 1.5 * ond + ss(-44, -78, z) * (5.5 + 4.2 * Math.sin(x * .055 + .5) * Math.cos(z * .05)));
  const da = Math.hypot(x - ARV.x, z - ARV.z);
  h += ss(18, 40, da) * ss(132, 172, r) * (24 + 9 * Math.sin(Math.atan2(x, z) * 9));
  h += 7.5 * Math.exp(-((x - MORRO.x) ** 2 + (z - MORRO.z - 6) ** 2) / 210);
  h = lerp(ARV.y, h, ss(17, 40, da));
  h -= 1.3 * (1 - ss(LAG.r - 4, LAG.r + 1, dl));
  return h;
}
// Rampa: sobe devagar, desce rápido e tem laterais suaves, para ninguém ficar preso nela
function rampaEm(r, x, z) {
  const dx = x - r.x, dz = z - r.z; if (dx * dx + dz * dz > 95) return -99;
  const s = Math.sin(r.yaw), c = Math.cos(r.yaw), a = dx * s + dz * c, b = Math.abs(dx * c - dz * s);
  if (a < -6 || a > 6.5 || b > 5.4) return -99;
  const k = (a < 3 ? (a + 6) / 9 : 1 - (a - 3) / 3.5) * (1 - ss(3.4, 5.4, b));
  return relevo(x, z) + k * 2.7;
}
function chaoEm(x, z) {
  if (Math.hypot(x - LAG.x, z - LAG.z) < LAG.r - 1.6) return GELO;
  let h = Math.max(relevo(x, z), Math.hypot(x - LAG.x, z - LAG.z) < LAG.r + 2 ? GELO : -99);
  for (const r of RAMPAS) h = Math.max(h, rampaEm(r, x, z));
  return h;
}
const naPraca = (x, z) => Math.hypot(x, z) < 19 || Math.hypot(x - ARV.x, z - ARV.z) < 15.5;
const SOLIDOS = []; // círculos que bloqueiam passagem
const solido = (x, z, r, mole) => { const s = { x, z, r, mole }; SOLIDOS.push(s); return s; };

// ───────────── DIA E NOITE ─────────────
const HORAS = [ // t, topo, horizonte, sol, força sol, ambiente céu, ambiente chão, força amb, noite
  [0, '#4fa8f5', '#ffe3bd', '#ffd9a0', 2.3, '#cfe6ff', '#e6cfc0', 1.35, 0],
  [.12, '#2f97f2', '#bfeaff', '#fff1d6', 2.75, '#cfe8ff', '#dfe4f2', 1.35, 0],
  [.42, '#2f8df0', '#c6ecff', '#fff0d0', 2.75, '#cfe8ff', '#dfe4f2', 1.35, 0],
  [.53, '#5a5fd0', '#ffa56e', '#ff9d58', 2.3, '#d3b8f0', '#f0b7a0', 1.2, .35],
  [.6, '#1b1c5e', '#b0529c', '#b98cff', 1.1, '#8b86e0', '#6d5aa8', 1.15, .9],
  [.68, '#0a1140', '#2c3f94', '#9db8ff', 1.25, '#7f95ea', '#4d5fae', 1.15, 1],
  [.88, '#0a1140', '#33479c', '#9db8ff', 1.25, '#7f95ea', '#4d5fae', 1.15, 1],
  [.95, '#3a5ec0', '#ffb59a', '#ffbf94', 1.6, '#b9bdf2', '#d3a7b8', 1.2, .4],
  [1, '#4fa8f5', '#ffe3bd', '#ffd9a0', 2.3, '#cfe6ff', '#e6cfc0', 1.35, 0]
].map(h => h.map((v, i) => typeof v === 'string' ? C(v) : v));

function criaMundo(cena) {
  const M = { luzes: [], chamines: [], portais: [] }, rnd = semente(77);
  // céu
  const uC = { topo: { value: C('#3f9fe8') }, hor: { value: C('#cfeeff') }, sol: { value: C('#fff') }, dirSol: { value: new T.Vector3(0, 1, 0) }, noite: { value: 0 }, t: { value: 0 } };
  const ceu = new T.Mesh(new T.SphereGeometry(420, 40, 24), new T.ShaderMaterial({
    uniforms: uC, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 topo,hor,sol,dirSol;uniform float noite,t;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,45.16)))*43758.5);}
      float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(vec3(i,1.)),h(vec3(i+vec2(1,0),1.)),f.x),mix(h(vec3(i+vec2(0,1),1.)),h(vec3(i+vec2(1,1),1.)),f.x),f.y);}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,topo,pow(smoothstep(0.,.62,y),.7));
      float s=max(dot(n,dirSol),0.);c+=sol*(pow(s,9.)*.22+pow(s,420.)*1.4+smoothstep(.9988,.9993,s))*(1.-noite*.55);
      vec2 q=n.xz/(n.y+.18);float nu=smoothstep(.5,.85,nz(q*1.6+t*.012)*.65+nz(q*4.+t*.02)*.35)*smoothstep(.02,.22,n.y);
      c=mix(c,mix(vec3(1.),hor,.25)*mix(1.,.28,noite),nu*mix(.75,.25,noite));
      vec3 g=floor(n*130.);float e=step(.9965,h(g))*smoothstep(.55,.0,length(fract(n*130.)-.5));c+=e*noite*(.6+.4*sin(t*2.+h(g+1.)*40.))*smoothstep(.05,.3,n.y)*1.6;
      float w=sin(n.x*5.+t*.12+sin(n.z*4.+t*.09)*1.4)*.09+.34;float a=smoothstep(.13,0.,abs(n.y-w))*(.5+.5*sin(n.x*34.+n.z*22.+t*.5));
      c+=noite*a*smoothstep(-.1,.5,-n.z)*mix(vec3(.06,.75,.42),vec3(.4,.2,.9),smoothstep(-.05,.12,n.y-w))*.6;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }));
  cena.add(ceu);
  cena.fog = new T.Fog('#cfeeff', 85, 420);
  const hemi = new T.HemisphereLight('#fff', '#fff', 1); cena.add(hemi);
  const sol = new T.DirectionalLight('#fff', 2.6); sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536);
  Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 190 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .06;
  cena.add(sol, sol.target);

  // terreno
  const tg = new T.PlaneGeometry(420, 420, 230, 230).rotateX(-PI / 2), tp = tg.attributes.position, tc = [];
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), y = relevo(x, z); tp.setY(i, y);
    const curv = (relevo(x + 4, z) + relevo(x - 4, z) + relevo(x, z + 4) + relevo(x, z - 4)) / 4 - y;
    const c = mixC(C('#f7fbff'), C('#a9c8f2'), clamp(curv * 1.1 + .1 + .05 * Math.sin(x * .4) * Math.sin(z * .37), 0, .8)); tc.push(c.r, c.g, c.b);
  }
  tg.setAttribute('color', new T.Float32BufferAttribute(tc, 3)); tg.computeVertexNormals();
  const chao = new T.Mesh(tg, MAT.neve); chao.receiveShadow = true; cena.add(chao);
  // montanhas ao fundo
  cena.add(cordilheira());

  // caminhos
  function fita(curva, larg, cor, borda, n, mat, alt = .1) {
    const pos = [], col = [], idx = [], K = 8, a = C(cor), b = C(borda);
    for (let i = 0; i <= n; i++) {
      const p = curva.getPointAt(i / n), d = curva.getTangentAt(i / n), l = Math.hypot(d.x, d.z), nx = d.z / l, nz = -d.x / l;
      for (let j = 0; j <= K; j++) {
        const u = j / K * 2 - 1, w = larg / 2 * (1 + .05 * Math.sin(i * .9 + j)), x = p.x + nx * u * w, z = p.z + nz * u * w, e = Math.abs(u);
        pos.push(x, relevo(x, z) + alt - (e > .98 ? .16 : 0), z); const c = mixC(a, b, e > .8 ? 1 : .1 * Math.sin(i * 1.7 + j * 2.3) + .1); col.push(c.r, c.g, c.b);
        if (i < n && j < K) { const q = i * (K + 1) + j; idx.push(q, q + K + 1, q + 1, q + 1, q + K + 1, q + K + 2); }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(4) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    const m = new T.Mesh(g, mat); m.receiveShadow = true; cena.add(m);
  }
  const cv = pts => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], 0, p[1])));
  const CAM = [cv([[0, 14], [3, 34], [-2, 48], [0, 62]]), cv([[-14, 0], [-30, -5], [-44, -2], [-62, -8], [-80, -8], [-94, 4]]), cv([[13, 5], [28, 8], [36, 15], [43, 18]]), cv([[0, -14], [-3, -30], [2, -46]]), cv([[-10, 12], [-24, 30], [-34, 46], [-42, 58]])];
  // trilha larga dentro da floresta: passa perto de todos os presentes e cabe o carrinho
  CAM.push(cv([[-46, -3], [-57, -9], [-63, -18], [-67, -25], [-80, -24], [-96, -23], [-106, -9], [-101, 7], [-90, 19], [-78, 23], [-65, 17], [-56, 7], [-46, -1]])); M.CAM = CAM;
  for (const c of CAM) fita(c, 4.6, '#a78468', '#e9f0fb', 60, MAT.trilha);
  fita(estrada, 10, '#4d525e', '#eef4ff', 340, MAT.asfalto, .12);
  // faixas da estrada
  const fx = []; for (let i = 0; i < 74; i++) { const t = i / 74, p = estrada.getPointAt(t), d = estrada.getTangentAt(t); fx.push(P(rbox(.24, .03, 1.8, .012), '#d9c27a', p.x, relevo(p.x, p.z) + .15, p.z, { ry: Math.atan2(d.x, d.z), rx: -(relevo(p.x + d.x, p.z + d.z) - relevo(p.x - d.x, p.z - d.z)) / 2 })); }
  cena.add(malha(fx, matFosco, false));
  // praça
  const pisoT = (cx, y, cz, R) => { const m = new T.Mesh(new T.CircleGeometry(R, 72).rotateX(-PI / 2), new T.MeshStandardMaterial({ roughness: .86, envMapIntensity: .35, map: texto2d(1024, 1024, c => {
    c.fillStyle = '#6d6a6c'; c.fillRect(0, 0, 1024, 1024); const r = semente(5);
    for (let k = 1; k < 20; k++) { const D = k * 27, n = Math.round(D * .2) + 4; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * .3; c.save(); c.translate(512 + Math.cos(a) * D, 512 + Math.sin(a) * D); c.rotate(a); const v = 118 + r() * 52; c.fillStyle = `rgb(${v + 10},${v + 2},${v - 6})`; c.beginPath(); c.roundRect(-12, -TAU * D / n / 2 + 1.5, 24, TAU * D / n - 3, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-10, -TAU * D / n / 2 + 3, 20, 3); c.restore(); } }
    for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = 512 * Math.sqrt(r()), q = ss(150, 500, d); c.fillStyle = `rgba(240,246,255,${.05 + q * .3})`; c.beginPath(); c.ellipse(512 + Math.cos(a) * d, 512 + Math.sin(a) * d, 6 + r() * 34, 4 + r() * 18, r() * 3, 0, TAU); c.fill(); }
  }) })); m.position.set(cx, y + .13, cz); m.receiveShadow = true; cena.add(m); };
  pisoT(0, 0, 0, 19); pisoT(ARV.x, ARV.y, ARV.z, 15.5);

  // lago
  const gelo = new T.Mesh(new T.CircleGeometry(LAG.r, 72).rotateX(-PI / 2), new T.MeshStandardMaterial({ roughness: .16, metalness: .05, envMapIntensity: .75, map: texto2d(1024, 1024, c => {
    const g = c.createRadialGradient(512, 512, 40, 512, 512, 512); g.addColorStop(0, '#62c3ee'); g.addColorStop(.7, '#8fdcf6'); g.addColorStop(1, '#e8fbff'); c.fillStyle = g; c.fillRect(0, 0, 1024, 1024); const r = semente(9);
    c.strokeStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 40; i++) { c.lineWidth = 1 + r() * 3; let x = r() * 1024, y = r() * 1024, a = r() * 6; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { a += (r() - .5) * 1.3; x += Math.cos(a) * 45; y += Math.sin(a) * 45; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(r() * 1024, r() * 1024, 30 + r() * 80, 12 + r() * 26, r() * 3, 0, TAU); c.fill(); }
  }) })); gelo.position.set(LAG.x, GELO, LAG.z); gelo.receiveShadow = true; cena.add(gelo);
  const bp = []; for (const [x, z, r] of BURACOS) { bp.push(P(cil(r * .93, r * .93, .02, 28), '#0f5fa3', x, GELO + .03, z), P(cil(r * .66, r * .66, .02, 28), '#0a4a8a', x, GELO + .045, z)); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; bp.push(P(rbox(1.5, .3, .7, .13), i % 2 ? '#ffffff' : '#d5f3ff', x + Math.cos(a) * r, GELO + .06, z + Math.sin(a) * r, { ry: -a + PI / 2, rz: .05 })); } }
  cena.add(malha(bp, matBrilho));

  // ── pinheiros ── (ficam pontilhados quando tampam a visão do personagem)
  M.vis = VIS;
  const arv = [[], [], []];
  const naVia = (x, z, m) => { for (const c of CAM) for (let i = 0; i <= 70; i++) { const p = c.getPointAt(i / 70); if (Math.hypot(p.x - x, p.z - z) < m) return true; } for (let i = 0; i < 130; i++) { const p = estrada.getPointAt(i / 130); if (Math.hypot(p.x - x, p.z - z) < m + 3.6) return true; } return false; };
  const livre = (x, z, m) => RAMPAS.every(r => { const dx = x - r.x, dz = z - r.z, a = dx * Math.sin(r.yaw) + dz * Math.cos(r.yaw), b = Math.abs(dx * Math.cos(r.yaw) - dz * Math.sin(r.yaw)); return a < -30 || a > 34 || b > 7.5; }) && Math.hypot(x - MORRO.x, z - MORRO.z) > 20 && !(x > 14 && x < 48 && z > 56 && z < 100) && !naVia(x, z, m) && SOLIDOS.every(s => Math.hypot(s.x - x, s.z - z) > (s.mole ? 5.6 : s.r + 3));
  const CLAREIRAS = [[-82, -13, 3], [-94, 6, 8], [-70, -30, 6], [-60, 14, 5], [-100, -22, 6]];
  let tent = 0, n = 0;
  while (n < 72 && tent++ < 6000) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * FLO.r, x = FLO.x + Math.cos(a) * d, z = FLO.z + Math.sin(a) * d; if (!livre(x, z, 5.2) || CLAREIRAS.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2])) continue; const s = .95 + rnd() * .95; arv[n % 3].push([x, z, s, solido(x, z, .3 * s, 1)]); n++; }
  tent = 0; n = 0;
  while (n < 185 && tent++ < 9000) { const a = rnd() * TAU, d = 42 + Math.sqrt(rnd()) * 118, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - LAG.x, z - LAG.z) < LAG.r + 5 || Math.hypot(x - FLO.x, z - FLO.z) < FLO.r || Math.hypot(x - CAMPO.x, z - CAMPO.z) < 30 || (Math.abs(x) < 15 && z > 0 && z < 88) || Math.hypot(x - ARV.x, z - ARV.z) < 21 || (Math.abs(x - ARV.x) < 14 && z > ARV.z && z < ARV.z + 46) || !livre(x, z, 5)) continue; const s = .9 + rnd() * 1.1; arv[n % 3].push([x, z, s, solido(x, z, .3 * s, 1)]); n++; }
  const D = new T.Object3D();
  // separados por quadrante, para o jogo só desenhar os que estão à vista
  M.moitas = [];
  arv.forEach((l, v) => { const g2 = pinheiroGeo(11 + v * 7, [{ passo: .72, min: 3, max: 5 }, { alt: 7.4, raio: 1.9, passo: .8, min: 3, max: 5 }, { alt: 5.4, raio: 2.3, passo: .66, min: 3, max: 5 }][v]), g = pinheiroGeo(11 + v * 7, [{ passo: .44, min: 4, max: 7 }, { alt: 7.4, raio: 1.9, passo: .48, min: 4, max: 7 }, { alt: 5.4, raio: 2.3, passo: .4, min: 4, max: 7 }][v]), gS = junta([0, 1, 2].map(i => { const h = [6.2, 7.4, 5.4][v], R = [2.1, 1.9, 2.3][v]; return P(new T.ConeGeometry(R * (.92 - i * .27), h * .42, 9), '#000', 0, .9 + h * (.2 + i * .26), 0, { ry: i }); })), q = {}; for (const a of l) (q[Math.floor(a[0] / 34) + ',' + Math.floor(a[1] / 34)] ||= []).push(a); for (const k in q) { const im = new T.InstancedMesh(g, matGalho, q[k].length); q[k].forEach(([x, z, e], i) => { D.position.set(x, relevo(x, z) - .15, z); D.scale.set(e, e * (1 + rnd() * .22), e); D.rotation.set(0, rnd() * 6, 0); D.updateMatrix(); im.setMatrixAt(i, D.matrix); q[k][i][3].arv = { im, i, m: D.matrix.clone(), e, t: 0 }; }); im.computeBoundingSphere(); im.receiveShadow = true; const sb = new T.InstancedMesh(gS, matSombra, q[k].length); sb.instanceMatrix = im.instanceMatrix; sb.computeBoundingSphere(); sb.castShadow = true; sb.renderOrder = -1; cena.add(sb); const lg = new T.InstancedMesh(g2, matGalhoLonge, q[k].length); lg.instanceMatrix = im.instanceMatrix; lg.computeBoundingSphere(); lg.visible = false; cena.add(im, lg); M.moitas.push({ im, lg, c: im.boundingSphere }); } });
  M.arvores = arv.flat();

  // ── casinhas ──
  const janM = new T.MeshBasicMaterial({ color: '#fff' }), jan = [];
  const luz = (x, y, z, cor, tam = 1) => M.luzes.push([x, y, z, C(cor), tam]);
  const CORL = ['#ff4d5e', '#ffd34d', '#4dd97a', '#4db8ff', '#ff7de0'];
  function casa(x, z, cor, telhado, w = 6.4, d = 5.6, h = 3.5) {
    const ry = Math.atan2(-x, -z), g = new T.Group(), p = [], pw = [], y0 = relevo(x, z), cz = Math.cos(ry), sz = Math.sin(ry), mundo = (a, b) => [x + a * cz + b * sz, z - a * sz + b * cz];
    pw.push(P(rbox(w, h, d, .1), cor, 0, h / 2, 0)); p.push(P(rbox(w + .3, .55, d + .3, .2), '#a9a3b5', 0, .2, 0));
    const tri = new T.Shape(); const W = w / 2 + .75, H = 2.9; tri.moveTo(-W, 0); tri.quadraticCurveTo(-W * .45, H * .42, 0, H); tri.quadraticCurveTo(W * .45, H * .42, W, 0); tri.lineTo(W - .5, -.12); tri.quadraticCurveTo(W * .38, H * .3, 0, H - .55); tri.quadraticCurveTo(-W * .38, H * .3, -W + .5, -.12); tri.closePath();
    const ex = (dep, b) => new T.ExtrudeGeometry(tri, { depth: dep, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -dep / 2);
    p.push(P(ex(d + 1.1, .1), telhado, 0, h - .15, 0), P(ex(d + 1.06, .2), '#ffffff', 0, h + .2, 0, { s: [.99, 1, 1] }));
    const emp = new T.Shape(); emp.moveTo(-w / 2 + .1, 0); emp.quadraticCurveTo(-w * .2, 1, 0, 2.5); emp.quadraticCurveTo(w * .2, 1, w / 2 - .1, 0); pw.push(P(new T.ExtrudeGeometry(emp, { depth: d - .3, bevelEnabled: false }).translate(0, 0, -(d - .3) / 2), cor, 0, h - .2, 0));
    p.push(P(rbox(1.05, 2.3, .95, .14), '#b4544a', w * .27, h + 1.9, -d * .15), P(rbox(1.35, .42, 1.25, .18), '#ffffff', w * .27, h + 3.1, -d * .15));
    const f = d / 2;
    p.push(P(rbox(1.75, 2.5, .22, .1), '#ffffff', 0, 1.35, f), P(rbox(1.4, 2.25, .26, .12), '#8a4a2c', 0, 1.25, f + .04), P(esf(.09), '#ffd45c', .48, 1.25, f + .22), P(tor(.4, .13, 10, 24), '#1f8a4f', 0, 1.85, f + .22), P(esf(.12), '#e0283c', 0, 1.45, f + .32), P(rbox(2.6, .2, 1.1, .09), '#ffffff', 0, 2.85, f + .4, { rx: .16 }), P(rbox(2.2, .3, 1, .12), '#cfd6e6', 0, .12, f + .6));
    for (const s of [-1, 1]) { p.push(P(rbox(1.35, 1.4, .2, .09), '#ffffff', s * w * .32, 1.95, f), P(rbox(1.5, .26, .5, .11), '#ffffff', s * w * .32, 1.2, f + .16)); jan.push([P(rbox(1.05, 1.1, .1, .05), '#ffffff', s * w * .32, 1.95, f + .08), g]); p.push(P(rbox(.08, 1.1, .1, .02), '#ffffff', s * w * .32, 1.95, f + .12), P(rbox(1.05, .08, .1, .02), '#ffffff', s * w * .32, 1.95, f + .12)); }
    p.push(P(cil(.52, .52, .16, 22), '#ffffff', 0, h + 1.05, f + .02, { rx: PI / 2 })); jan.push([P(cil(.4, .4, .12, 22), '#ffffff', 0, h + 1.05, f + .09, { rx: PI / 2 }), g]);
    g.add(malha(p, MAT.telha), malha(pw, MAT.madeira)); g.position.set(x, y0, z); { const [a, b] = mundo(w * .27, -d * .15); M.chamines.push([a, y0 + h + 3.4, b]); } g.rotation.y = ry; g.updateMatrixWorld(); cena.add(g);
    for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, q = Math.abs(u), yy = h + .05 + H * (1 - q) ** 1.55, [a, b] = mundo(u * W, f + .72); luz(a, y0 + yy - .1, b, CORL[i % 5], .75); }
    solido(x, z, Math.max(w, d) * .56);
    for (const s of [-1, 1]) { const [a, b] = mundo(s * w * .28, 0); solido(a, b, d * .52); }
  }
  [[.42, '#9c3b36', '#5b3a34'], [.78, '#c79a4b', '#6d4433'], [1.72, '#4f7f7c', '#38485c'], [2.18, '#b9b0a2', '#5a4a4e'], [2.66, '#4d6590', '#343c55'], [-2.62, '#b0683f', '#59382f'], [-2.14, '#6d8557', '#3c4a42'], [-1.18, '#85708f', '#473c56'], [-.34, '#5d8aa3', '#364c61']].forEach(([a, c, t], i) => casa(Math.sin(a) * (31 + i % 2 * 2.5), Math.cos(a) * (31 + i % 2 * 2.5), c, t, 6 + i % 3 * .5));
  casa(-11, 63, '#c9bda9', '#6b3a38', 7, 6);
  const jw = junta(jan.map(([p, g]) => ({ g: p.g, c: p.c, m: g.matrixWorld.clone().multiply(p.m) }))); cena.add(new T.Mesh(jw, janM));

  // ── árvore gigante ──
  const A = M.arvore = { g: new T.Group(), nivel: .86, alvo: .86, luz: 0, luzAlvo: 0 };
  const enf = [], nT = 9, raioArv = y => 6.3 * (1 - clamp((y - 1.7) / 16.3, 0, 1)) ** .86 + .4;
  for (let k = 0; k < nT; k++) {
    const u = k / (nT - 1), y = lerp(2.2, 15.2, u), R = raioArv(y);
    const m = Math.round(lerp(13, 5, u)); for (let i = 0; i < m; i++) { const a = i / m * TAU + k * .5, r = R * .93; enf.push([Math.sin(a) * r, y - .35, Math.cos(a) * r, lerp(.34, .22, u)]); }
  }
  { const m = new T.Mesh(pinheiroGeo(5, { alt: 18, raio: 6.3, passo: .5, base: 1.7, min: 7, max: 21, tronco: .75, escala: 2.4 }), matGalho.clone()); m.material.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; m.castShadow = m.receiveShadow = true; A.g.add(m); }
  const eM = new T.MeshStandardMaterial({ roughness: .1, metalness: .55, envMapIntensity: 1.5 });
  A.enf = new T.InstancedMesh(esf(1, 18, 14), eM, enf.length); const ordem = enf.map((e, i) => [e, (i * 37) % enf.length]).sort((a, b) => a[1] - b[1]);
  ordem.forEach(([e], i) => { D.position.set(e[0], e[1], e[2]); D.scale.setScalar(e[3]); D.rotation.set(0, 0, 0); D.updateMatrix(); A.enf.setMatrixAt(i, D.matrix); A.enf.setColorAt(i, C(['#ff2e48', '#ffc62e', '#2f8bff', '#ff5fb8', '#ffffff', '#a04bff'][i % 6])); }); A.enf.castShadow = true; A.g.add(A.enf); A.nEnf = enf.length;
  // pisca-pisca em espiral
  const pp = [], pc = [], nP = 210; for (let i = 0; i < nP; i++) { const u = i / nP, y = lerp(2.1, 16.3, u), a = u * TAU * 8, r = raioArv(y) * (.95 + .04 * Math.sin(i)); pp.push(Math.sin(a) * r, y, Math.cos(a) * r); const c = C(['#ffe08a', '#ff6b7a', '#ffe08a', '#7ad8ff', '#ffe08a', '#9dff9d'][i % 6]); pc.push(c.r, c.g, c.b); }
  const pgeo = new T.BufferGeometry(); pgeo.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); pgeo.setAttribute('color', new T.Float32BufferAttribute(pc, 3));
  A.pisca = new T.Points(pgeo, new T.PointsMaterial({ size: 1.5, map: texBrilho, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); A.nP = nP; A.g.add(A.pisca);
  const bulbo = new T.InstancedMesh(esf(.12, 8, 6), new T.MeshBasicMaterial(), nP); for (let i = 0; i < nP; i++) { D.position.set(pp[i * 3], pp[i * 3 + 1], pp[i * 3 + 2]); D.scale.setScalar(1); D.updateMatrix(); bulbo.setMatrixAt(i, D.matrix); bulbo.setColorAt(i, new T.Color(pc[i * 3], pc[i * 3 + 1], pc[i * 3 + 2])); } A.g.add(bulbo);
  const st = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + PI / 2, r = i % 2 ? .62 : 1.35; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } st.closePath();
  A.estM = new T.MeshStandardMaterial({ color: '#ffd447', emissive: '#ffb300', emissiveIntensity: .1, roughness: .25, metalness: .3 });
  A.estrela = new T.Mesh(new T.ExtrudeGeometry(st, { depth: .3, bevelEnabled: true, bevelSize: .16, bevelThickness: .2, bevelSegments: 4 }).translate(0, 0, -.15), A.estM); A.estrela.position.y = 18.1; A.estrela.castShadow = true; A.g.add(A.estrela);
  A.halo = new T.Sprite(new T.SpriteMaterial({ map: texBrilho, color: '#ffd76a', transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); A.halo.scale.setScalar(13); A.halo.position.y = 18.1; A.g.add(A.halo);
  A.pl = new T.PointLight('#ffb95e', 0, 42, 1.4); A.pl.position.set(ARV.x, ARV.y + 6, ARV.z + 9); cena.add(A.pl);
  A.g.position.set(ARV.x, ARV.y, ARV.z); cena.add(A.g); solido(ARV.x, ARV.z, 3.4);
  const vp = [P(tor(4.6, .55, 14, 60), '#f4f8ff', ARV.x, ARV.y + .1, ARV.z, { rx: PI / 2, s: [1, 1, .8] })]; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; vp.push(P(rbox(1.12, .7, .55, .1), i % 2 ? '#8d8a8c' : '#a5a09d', ARV.x + Math.sin(a) * 4.75, ARV.y + .3, ARV.z + Math.cos(a) * 4.75, { ry: a })); }
  // fonte congelada no centro da vila
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; vp.push(P(rbox(1.08, .95, .6, .12), i % 2 ? '#8f8c90' : '#a9a5a2', Math.sin(a) * 3.2, .5, Math.cos(a) * 3.2, { ry: a })); } vp.push(P(cil(.34, .55, 2.2, 14), '#9a969a', 0, 1.2, 0), P(cil(1.5, .5, .4, 24), '#a5a1a4', 0, 2.3, 0), P(tor(3.2, .3, 10, 50), '#f6f9ff', 0, 1.0, 0, { rx: PI / 2, s: [1, 1, .55] }), P(cil(1.4, 1.4, .1, 24), '#f6f9ff', 0, 2.54, 0));
  cena.add(malha(vp, MAT.pedra)); solido(0, 0, 3.7);
  const ge = [P(cil(3, 3, .1, 36), '#a8dcf0', 0, .74, 0), P(esf(.4), '#c9efff', 0, 2.9, 0, { s: [1, 1.5, 1] })]; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, h = .5 + .9 * Math.abs(Math.sin(i * 2.7)); ge.push(P(new T.ConeGeometry(.13, h, 8), '#c4ecff', Math.sin(a) * 1.42, 2.2 - h / 2, Math.cos(a) * 1.42, { rx: PI })); } cena.add(malha(ge, matBrilho));

  // ── postes, bengalas doces, bonecos de neve ──
  const post = [], poste = (x, z) => { const y = relevo(x, z); post.push(P(cil(.1, .15, 3.6, 10), '#2f3d63', x, y + 1.8, z), P(cil(.3, .38, .3, 12), '#2f3d63', x, y + .15, z), P(esf(.36, 14, 10), '#ffe9b0', x, y + 3.8, z), P(cil(.05, .46, .3, 12), '#ffffff', x, y + 4.18, z), P(tor(.22, .08, 8, 16), '#1f8a4f', x, y + 2.9, z, {}), P(esf(.09), '#e0283c', x, y + 2.72, z + .1)); luz(x, y + 3.8, z, '#ffc56b', 5); solido(x, z, .3); };
  for (let i = 1; i < 7; i++) { const a = (i + .5) / 8 * TAU; poste(Math.sin(a) * 20.3, Math.cos(a) * 20.3); }
  for (const a of [.75, 2.4, 3.3, -2.3, -1.6, -.75]) poste(ARV.x + Math.sin(a) * 15.8, ARV.z + Math.cos(a) * 15.8);
  for (const c of CAM.slice(0, 5)) for (let i = 1; i < 5; i++) { const t = i / 4.6, p = c.getPointAt(t), d = c.getTangentAt(t); if (Math.hypot(p.x, p.z) < 23) continue; const s = i % 2 ? 1 : -1; poste(p.x + d.z * 3.4 * s, p.z - d.x * 3.4 * s); }
  const doce = (x, z, ry, s = 1) => { const y = relevo(x, z), a = mecha([[0, 0, 0], [0, 1.2, 0], [0, 2.3, 0], [.25, 2.9, 0], [.8, 2.95, 0], [1.05, 2.45, 0]], .19, .17, 40, 12, 1); post.push(P(a, (px, py) => C(Math.sin((py + px * .8) * 9) > 0 ? '#e8263c' : '#ffffff'), x, y - .1, z, { ry, s })); };
  // portais das regiões
  function portal(x, z, ry, nome, cor) {
    const y = relevo(x, z), g = new T.Group(), p = [];
    for (const s of [-1, 1]) { p.push(P(cil(.42, .5, 5.4, 16), (a, b, c) => C(Math.sin(b * 5 + Math.atan2(a, c)) > 0 ? cor : '#ffffff'), s * 4.6, 2.7, 0), P(esf(.62), '#ffd45c', s * 4.6, 5.5, 0), P(tor(.52, .22, 10, 20), '#ffffff', s * 4.6, .2, 0, { rx: PI / 2 })); solido(x + Math.cos(ry) * s * 4.6, z - Math.sin(ry) * s * 4.6, .6); }
    p.push(P(rbox(8.6, 1.7, .5, .22), '#8a4a2c', 0, 5.0, 0), P(rbox(8.9, .5, .75, .22), '#ffffff', 0, 5.95, 0));
    g.add(malha(p));
    const pl = new T.Mesh(new T.PlaneGeometry(8.1, 1.35), new T.MeshBasicMaterial({ transparent: true, map: texto2d(1024, 170, c => { c.font = '104px "Lilita One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 18; c.lineJoin = 'round'; c.strokeStyle = '#4b2414'; c.strokeText(nome, 512, 92); c.fillStyle = '#fff3d2'; c.fillText(nome, 512, 92); }) })); pl.position.set(0, 5, .27); g.add(pl); const p2 = pl.clone(); p2.position.z = -.27; p2.rotation.y = PI; g.add(p2);
    g.position.set(x, y, z); g.rotation.y = ry; cena.add(g); M.portais.push(g);
    for (let i = 0; i < 15; i++) { const u = i / 14 * 2 - 1; luz(x + Math.cos(ry) * u * 4.4 + Math.sin(ry) * .4, y + 4.05 - .25 * Math.sin((i % 5) / 4 * PI), z - Math.sin(ry) * u * 4.4 + Math.cos(ry) * .4, CORL[i % 5], .8); }
  }
  portal(0, 50, 0, 'Vila da Largada', '#2f8bff');
  portal(-40, -3, PI / 2, 'Floresta', '#1f9a58');
  portal(37.5, 15.6, -PI / 2 - .45, 'Lago Congelado', '#18a7d8');
  portal(-2.5, -34, 0, 'Estrada da Serra', '#ff7d1a');
  portal(-33.5, 45, -2.5, 'Gol de Neve', '#a04bff');
  portal(30, 62, 0, 'Morro do Salto', '#1f55c0');
  portal(-43.5, -99.6, Math.atan2(-15, -5) + PI, 'Grande Árvore', '#c0283c');
  for (const [x, z, r] of [[-9, -20.5, .4], [9, -20.5, 2.7], [ARV.x - 8, ARV.z + 13.5, .3], [ARV.x + 8, ARV.z + 13.5, 2.8]]) doce(x, z, r, 1.15);
  const neve = (x, z, ry, c) => { const y = relevo(x, z), s = Math.sin(ry), k = Math.cos(ry), f = (a, b) => [x + a * k + b * s, z - a * s + b * k]; const q = (g, cor, a, yy, b, o = {}) => { const [X, Z] = f(a, b); post.push(P(g, cor, X, y + yy, Z, { ry, ...o })); }; q(esf(.95), '#ffffff', 0, .75, 0); q(esf(.68), '#ffffff', 0, 1.85, 0); q(esf(.5), '#ffffff', 0, 2.72, 0); q(tor(.45, .14, 10, 22), c, 0, 2.32, 0, { rx: PI / 2 }); q(new T.ConeGeometry(.09, .55, 10), '#ff8a1f', 0, 2.7, .68, { rx: PI / 2 }); for (const e of [-1, 1]) q(esf(.065), '#1a1a22', e * .18, 2.85, .44); q(cil(.4, .4, .5, 20), '#2a2c3c', 0, 3.35, 0); q(cil(.62, .62, .07, 20), '#2a2c3c', 0, 3.12, 0); q(cil(.41, .41, .12, 20), c, 0, 3.2, 0); solido(x, z, .95); };
  // iglus no lago
  for (const [x, z, r] of [[112, 38, -1.6], [84, 68, 2.9]]) { const y = relevo(x, z); post.push(P(new T.SphereGeometry(3, 26, 14, 0, TAU, 0, PI / 2), (a, b, c) => C(Math.sin(b * 7) > .93 || Math.abs(Math.sin(Math.atan2(a, c) * 6 + Math.floor(b * 1.1) * .8)) < .07 ? '#b5d8f2' : '#ffffff'), x, y - .2, z), P(tor(1.1, .45, 12, 20, PI), '#e6f5ff', x + Math.sin(r) * 2.8, y - .1, z + Math.cos(r) * 2.8, { ry: r }), P(cil(1.05, 1.05, .1, 20), '#2a4a78', x + Math.sin(r) * 2.75, y - .1, z + Math.cos(r) * 2.75, { ry: r, rx: PI / 2 })); solido(x, z, 3.2); luz(x + Math.sin(r) * 3.2, y + 1, z + Math.cos(r) * 3.2, '#ffb45e', 3); }
  // rampas
  const matRampa = new T.MeshStandardMaterial({ roughness: .8, envMapIntensity: .35, map: texto2d(1024, 1184, (c, w, h) => { c.fillStyle = '#c8611c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2ede4'; c.lineWidth = 44; for (let y = -200; y < h + 500; y += 205) { c.beginPath(); c.moveTo(150, y + 190); c.lineTo(w / 2, y); c.lineTo(w - 150, y + 190); c.stroke(); } c.fillStyle = 'rgba(40,20,10,.25)'; for (let y = 0; y < h; y += 74) c.fillRect(0, y, w, 5); const r = semente(4); for (let i = 0; i < 900; i++) { const e = r() < .75, x = e ? (r() < .5 ? r() * 190 : w - r() * 190) : r() * w; c.fillStyle = `rgba(243,248,255,${e ? .5 : .16})`; c.beginPath(); c.ellipse(x, r() * h, 10 + r() * 46, 8 + r() * 26, r() * 3, 0, TAU); c.fill(); } for (const [a, b] of [[0, 175], [w, w - 175]]) { const g = c.createLinearGradient(a, 0, b, 0); g.addColorStop(0, '#f3f8ff'); g.addColorStop(.75, '#f3f8ff'); g.addColorStop(1, 'rgba(243,248,255,0)'); c.fillStyle = g; c.fillRect(Math.min(a, b), 0, 175, h); } }) });
  for (const r of RAMPAS) {
    const g = new T.PlaneGeometry(10.8, 12.5, 36, 50).rotateX(-PI / 2), q = g.attributes.position, s = Math.sin(r.yaw), c = Math.cos(r.yaw);
    for (let i = 0; i < q.count; i++) { const b = q.getX(i), a = -q.getZ(i) + .25, x = r.x + s * a - c * b, z = r.z + c * a + s * b; q.setXYZ(i, x, Math.max(rampaEm(r, x, z), relevo(x, z)) + .15, z); }
    g.computeVertexNormals(); const m = new T.Mesh(g, matRampa); m.castShadow = m.receiveShadow = true; cena.add(m);
  }
  // campo de futebol
  const K = CAMPO; post.push(P(rbox(K.w * 2, .1, .3, .04), '#ff5fb8', K.x, .1, K.z - K.d), P(rbox(K.w * 2, .1, .3, .04), '#ff5fb8', K.x, .1, K.z + K.d), P(rbox(.3, .1, K.d * 2, .04), '#ff5fb8', K.x, .1, K.z), P(tor(4, .13, 6, 50), '#ff5fb8', K.x, .1, K.z, { rx: PI / 2, s: [1, 1, .5] }));
  for (const s of [-1, 1]) { const x = K.x + s * K.w, c = s < 0 ? '#2f8bff' : '#ff8a1f'; for (const e of [-1, 1]) { post.push(P(cil(.22, .22, 3.8, 12), c, x, 1.9, K.z + e * 4.2)); solido(x, K.z + e * 4.2, .4); } post.push(P(cil(.22, .22, 8.8, 12), c, x, 3.8, K.z, { rx: PI / 2 })); for (let i = 0; i < 9; i++) post.push(P(cil(.035, .035, 3.8, 6), '#ffffff', x + s * 1.6, 1.9, K.z - 4 + i)); for (let i = 0; i < 4; i++) post.push(P(cil(.035, .035, 8.4, 6), '#ffffff', x + s * 1.6, .6 + i, K.z, { rx: PI / 2 })); }
  for (let i = 0; i < 26; i++) for (const e of [-1, 1]) post.push(P(esf(.75, 12, 8), i % 2 ? '#ffffff' : '#e3f0ff', K.x - K.w + i / 25 * K.w * 2, .25, K.z + e * (K.d + .9), { s: [1, .75, .8] }));
  cena.add(malha(post, MAT.telha));
  M.bola = { m: malha([P(esf(1.7, 36, 26), (x, y, z) => C(Math.abs(y) < .3 ? '#ffd45c' : Math.sin(Math.atan2(x, z) * 6) > 0 ? '#e0283c' : '#fff5ea')), P(cil(.35, .35, .5, 16), '#ffd45c', 0, 1.8, 0)], matBrilho), x: K.x, z: K.z, y: 1.7, vx: 0, vz: 0, vy: 0 }; cena.add(M.bola.m);

  // ── arcos da corrida ──
  M.arcos = []; const arcoG = junta([P(tor(3.4, .34, 14, 60), (x, y) => C(Math.sin(Math.atan2(y, x) * 14) > 0 ? '#e8263c' : '#ffffff'), 0, 0, 0), P(esf(.6), '#ffd45c', 0, 3.6, 0)]);
  for (let i = 0; i < 14; i++) {
    const t = .03 + i / 13 * .92; let p = estrada.getPointAt(t), d = estrada.getTangentAt(t), y = 2.3;
    const o = [0, 2.4, 0, 0, -2.6, 2.4, 0, 0, 2.4, -2.4, 2.2, 0, 0, 0][i]; let x = p.x + d.z * o, z = p.z - d.x * o;
    const rp = RAMPAS.find(r => Math.abs(r.t - t) < .04); if (rp) { const q = estrada.getPointAt(rp.t + 9 / estrada.getLength()), e = estrada.getTangentAt(rp.t + 9 / estrada.getLength()); x = q.x; z = q.z; d = e; y = 4.3; }
    const g = new T.Group(), m = new T.Mesh(arcoG, new T.MeshStandardMaterial({ vertexColors: true, roughness: .25, emissive: '#ffb400', emissiveIntensity: 0 })); m.castShadow = true; g.add(m);
    const h = new T.Mesh(new T.CircleGeometry(3.1, 40), new T.MeshBasicMaterial({ color: '#ffe06a', transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); g.add(h);
    g.position.set(x, relevo(x, z) + y, z); g.rotation.y = Math.atan2(d.x, d.z); g.visible = false; cena.add(g); M.arcos.push({ g, m, h, x, z, y: g.position.y, alto: !!rp });
  }

  // ── correio: pontos de mensagem ──
  const cxG = junta([P(cil(.13, .16, 1.5, 12), (x, y) => C(Math.sin(y * 9) > 0 ? '#e8263c' : '#ffffff'), 0, .75, 0), P(rbox(.95, .8, 1.25, .28), '#e8263c', 0, 1.8, 0), P(rbox(1.05, .3, 1.35, .14), '#ffffff', 0, 2.22, 0), P(rbox(.62, .1, .06, .02), '#5a0f1c', 0, 1.88, .63), P(rbox(.08, .5, .14, .03), '#ffd45c', .54, 2.0, -.2), P(cil(.5, .7, .25, 18), '#ffffff', 0, .08, 0)]);
  const envG = junta([P(rbox(1.1, .74, .12, .05), '#fffaf0'), P(new T.ConeGeometry(.5, .42, 3).rotateX(PI), '#f0dcc0', 0, .15, .05, { s: [1.05, 1, .12] }), P(esf(.12), '#e8263c', 0, 0, .1, { s: [1, 1, .5] })]);
  M.poeCarta = (x, z, ry) => { const y = relevo(x, z), g = new T.Group(), a = new T.Mesh(cxG, matBrilho), e = new T.Mesh(envG, matFosco), b = new T.Sprite(new T.SpriteMaterial({ map: texBrilho, color: '#ffd76a', transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false })); a.castShadow = true; b.scale.setScalar(3.6); e.position.y = b.position.y = 3.3; g.add(a, e, b); g.position.set(x, y, z); g.rotation.y = ry; cena.add(g); solido(x, z, .5); return { x, z, e, b, lida: false }; };

  // luzes noturnas em um único objeto
  const nl = M.luzes.length, lpos = [], lcol = [], ltam = []; for (const [x, y, z, c, t] of M.luzes) { lpos.push(x, y, z); lcol.push(c.r, c.g, c.b); ltam.push(t); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lpos, 3)); lg.setAttribute('cor', new T.Float32BufferAttribute(lcol, 3)); lg.setAttribute('tam', new T.Float32BufferAttribute(ltam, 1));
  const uL = { m: { value: texBrilho }, k: { value: 0 }, t: { value: 0 }, e: { value: 500 } };
  const lp = new T.Points(lg, new T.ShaderMaterial({ uniforms: uL, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec3 cor;attribute float tam;varying vec3 c;uniform float k,t,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float f=tam<2.?(.55+.45*sin(t*3.+position.x*4.+position.y*3.)):1.;c=cor*f*mix(tam<2.?.55:.0,1.,k);gl_Position=projectionMatrix*p;gl_PointSize=min(tam*1.15*e/-p.z,220.);}', fragmentShader: 'uniform sampler2D m;varying vec3 c;void main(){gl_FragColor=vec4(c,texture2D(m,gl_PointCoord).a);}' })); lp.frustumCulled = false; cena.add(lp);
  const matLuz = new T.MeshBasicMaterial(); matLuz.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('void main() {', 'void main() { if (gl_FragCoord.w > .125) discard;'); }; // some quando está colada na câmera
  const bl = new T.InstancedMesh(esf(.1, 8, 6), matLuz, nl); M.luzes.forEach(([x, y, z, c, t], i) => { D.position.set(x, y, z); D.scale.setScalar(t < 2 ? 1 : .01); D.rotation.set(0, 0, 0); D.updateMatrix(); bl.setMatrixAt(i, D.matrix); bl.setColorAt(i, c); }); bl.frustumCulled = false; cena.add(bl);

  // neve caindo
  const nN = 1500, sp = new Float32Array(nN * 3); for (let i = 0; i < nN * 3; i++) sp[i] = Math.random() * 60;
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
  const uN = { t: { value: 0 }, c: { value: new T.Vector3() }, e: { value: 500 }, m: { value: texBrilho } };
  const nv = new T.Points(sg, new T.ShaderMaterial({ uniforms: uN, transparent: true, depthWrite: false, vertexShader: 'uniform float t,e;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=t*(2.2+fract(position.x)*1.6);p.x+=sin(t*.6+position.z)*1.4;p.z+=cos(t*.5+position.x)*1.2;p=mod(p-c,60.)-30.+c;vec4 v=modelViewMatrix*vec4(p,1.);a=smoothstep(30.,18.,-v.z)*smoothstep(1.,4.,-v.z);gl_Position=projectionMatrix*v;gl_PointSize=(.16+fract(position.z)*.16)*e/-v.z;}', fragmentShader: 'uniform sampler2D m;varying float a;void main(){gl_FragColor=vec4(1.,1.,1.,min(1.,texture2D(m,gl_PointCoord).a*1.6)*a);}' })); nv.frustumCulled = false; cena.add(nv);

  // confete e faíscas
  const nF = 900, F = { p: new Float32Array(nF * 3).fill(-999), v: new Float32Array(nF * 3), c: new Float32Array(nF * 3), l: new Float32Array(nF), i: 0 };
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(F.p, 3)); fg.setAttribute('color', new T.BufferAttribute(F.c, 3));
  const fpt = new T.Points(fg, new T.PointsMaterial({ size: .95, map: texBrilho, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); fpt.frustumCulled = false; cena.add(fpt);
  M.faisca = (x, y, z, n, vel, cores, sobe = 0, vida = 1.1) => { for (let k = 0; k < n; k++) { const i = F.i = (F.i + 1) % nF, a = Math.random() * TAU, b = Math.acos(Math.random() * 2 - 1), s = vel * (.5 + Math.random() * .6); F.p.set([x, y, z], i * 3); F.v.set([Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s + sobe, Math.sin(b) * Math.sin(a) * s], i * 3); const c = C(cores[k % cores.length]); F.c.set([c.r, c.g, c.b], i * 3); F.l[i] = vida * (.7 + Math.random() * .5); } };

  // fumaça das chaminés
  const nS = M.chamines.length * 12, sP = new Float32Array(nS * 3), sF = new Float32Array(nS); M.chamines.forEach((c, i) => { for (let k = 0; k < 12; k++) { sP.set(c, (i * 12 + k) * 3); sF[i * 12 + k] = k / 12 + i * .13; } });
  const fgm = new T.BufferGeometry(); fgm.setAttribute('position', new T.BufferAttribute(sP, 3)); fgm.setAttribute('f', new T.BufferAttribute(sF, 1)); const uS = { t: uN.t, e: uN.e, m: uN.m, c: { value: C('#fff') } };
  const fum = new T.Points(fgm, new T.ShaderMaterial({ uniforms: uS, transparent: true, depthWrite: false, vertexShader: 'attribute float f;uniform float t,e;varying float a;void main(){float k=fract(f+t*.07);vec3 p=position+vec3(k*3.2+sin(k*5.+f*9.)*.5,k*6.5,k*1.2);a=(1.-k)*smoothstep(0.,.08,k)*.3;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min((.8+k*3.4)*e/-v.z,260.);}', fragmentShader: 'uniform sampler2D m;uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c,smoothstep(0.,.6,texture2D(m,gl_PointCoord).a)*a);}' })); fum.frustumCulled = false; cena.add(fum);
  // pegadas e marcas de pneu
  const nM = 900, mk = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#7f97bd', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: texto2d(32, 64, c => { c.filter = 'blur(3px)'; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(16, 32, 10, 26, 0, 0, TAU); c.fill(); }) }), nM); mk.frustumCulled = false; D.scale.setScalar(0); D.updateMatrix(); for (let i = 0; i < nM; i++) mk.setMatrixAt(i, D.matrix); cena.add(mk); let im = 0;
  M.marca = (x, z, yaw, w, l) => { if (naPraca(x, z) || Math.hypot(x - LAG.x, z - LAG.z) < LAG.r) return; const y = relevo(x, z), nx = relevo(x - .4, z) - relevo(x + .4, z), nz = relevo(x, z - .4) - relevo(x, z + .4); D.position.set(x, y + .06, z); D.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(nx, .8, nz).normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw)); D.scale.set(w, 1, l); D.updateMatrix(); mk.setMatrixAt(im = (im + 1) % nM, D.matrix); mk.instanceMatrix.needsUpdate = true; };
  // árvore atingida balança e solta neve
  const mexendo = new Set(), mA = new T.Matrix4(), mB = new T.Matrix4(), eixo = new T.Vector3();
  M.sacode = (s, dx, dz, f) => { const a = s.arv; if (!a) return; a.t = 1; a.f = Math.min(.22, f * .012); a.ax = dz; a.az = -dx; mexendo.add(s); const h = 5.5 * a.e, y = relevo(s.x, s.z); for (let k = 0; k < 5; k++) M.faisca(s.x + (Math.random() - .5) * 2.4, y + h * (.3 + Math.random() * .5), s.z + (Math.random() - .5) * 2.4, 9, 2.4, ['#e8f1ff', '#cfdcf2'], 0, 1.3); };
  const balanca = dt => { for (const s of mexendo) { const a = s.arv; a.t -= dt * .8; const k = Math.max(0, a.t), y = relevo(s.x, s.z) - .15; eixo.set(a.ax, 0, a.az).normalize(); mA.makeTranslation(s.x, y, s.z).multiply(mB.makeRotationAxis(eixo, Math.sin((1 - k) * 22) * a.f * k * k)).multiply(mB.makeTranslation(-s.x, -y, -s.z)).multiply(a.m); a.im.setMatrixAt(a.i, k > 0 ? mA : a.m); a.im.instanceMatrix.needsUpdate = true; if (k <= 0) mexendo.delete(s); } };
  let ult = null;
  M.atualiza = (hora, dt, tempo, foco, alturaPx) => {
    balanca(dt);
    if ((M.tq = (M.tq || 0) - dt) < 0) { M.tq = .25; for (const m of M.moitas) { const longe = Math.hypot(m.c.center.x - foco.x, m.c.center.z - foco.z) - m.c.radius > (m.lg.visible ? 13 : 18); m.lg.visible = longe; m.im.visible = !longe; } }
    let i = 0; while (i < HORAS.length - 2 && HORAS[i + 1][0] <= hora) i++;
    const a = HORAS[i], b = HORAS[i + 1], k = ss(0, 1, (hora - a[0]) / (b[0] - a[0])), mc = j => mixC(a[j], b[j], k), mn = j => lerp(a[j], b[j], k), noite = M.noite = mn(8);
    uC.topo.value.copy(mc(1)); uC.hor.value.copy(mc(2)); uC.sol.value.copy(mc(3)); uC.noite.value = noite; uC.t.value = tempo; cena.fog.color.copy(mc(2)); ceu.position.set(foco.x, 0, foco.z);
    const an = noite > .75 ? 1.15 : lerp(.55, 2.6, clamp(hora / .56, 0, 1)), el = noite > .75 ? .95 : lerp(.55, .32, Math.abs(hora / .56 - .45) * 1.6) + .3 * Math.sin(clamp(hora / .56, 0, 1) * PI);
    const alvo = new T.Vector3(Math.cos(an) * Math.cos(el), Math.sin(el), Math.sin(an) * Math.cos(el) * .9 + .25).normalize(); if (!ult) ult = alvo.clone(); ult.lerp(alvo, 1 - Math.exp(-1.2 * dt)).normalize(); uC.dirSol.value.copy(ult);
    { const e = lerp(1, .22, noite); for (const k in MAT) { MAT[k].userData.e ??= MAT[k].envMapIntensity; MAT[k].envMapIntensity = MAT[k].userData.e * e; } matFosco.envMapIntensity = .35 * e; matBrilho.envMapIntensity = .9 * e; matPelo.envMapIntensity = .25 * e; uS.c.value.copy(mc(2)).lerp(C('#ffffff'), .35 * (1 - noite)); mk.material.color.copy(mixC(C('#8198bf'), C('#2a3568'), noite)); }
    sol.color.copy(mc(3)); sol.intensity = mn(4) * 1.45; hemi.color.copy(mc(5)); hemi.groundColor.copy(mc(6)); hemi.intensity = mn(7) * 1.02;
    const g = 34 * 2 / 1536, fx = Math.round(foco.x / g / 8) * g * 8, fz = Math.round(foco.z / g / 8) * g * 8; sol.target.position.set(fx, foco.y, fz); sol.position.set(fx, foco.y, fz).addScaledVector(ult, 90);
    janM.color.copy(mixC(C('#9fd3ff'), C('#ffc861'), ss(.2, .8, noite)).multiplyScalar(1 + noite * 1.1));
    uL.k.value = ss(.15, .8, noite); uL.t.value = tempo; uL.e.value = uN.e.value = alturaPx; uN.t.value = tempo; uN.c.value.copy(foco); uN.c.value.y += 8;
    A.nivel = damp(A.nivel, A.alvo, 1.6, dt); A.luz = damp(A.luz, A.luzAlvo, 1.4, dt); const e = A.nivel * (1 + .008 * Math.sin(tempo * 1.4)); A.g.scale.set(e, e, e);
    A.enf.count = Math.round(A.nEnf * ss(.1, 1, A.luz)); pgeo.setDrawRange(0, Math.round(nP * A.luz)); bulbo.count = Math.round(nP * A.luz); A.pisca.material.opacity = (.35 + .5 * noite) * (.8 + .2 * Math.sin(tempo * 4)); A.estM.emissiveIntensity = A.luz > .97 ? .9 + .2 * Math.sin(tempo * 3) : .1; A.halo.material.opacity = A.luz > .97 ? .75 : 0; A.estrela.rotation.y = tempo * .7; A.pl.intensity = 170 * noite * (A.luz * .8 + .2);
    for (let q = 0; q < nF; q++) if (F.l[q] > 0) { F.l[q] -= dt; F.v[q * 3 + 1] -= 7 * dt; for (let w = 0; w < 3; w++) { F.p[q * 3 + w] += F.v[q * 3 + w] * dt; F.v[q * 3 + w] *= 1 - 1.1 * dt; } if (F.l[q] < .35) for (let w = 0; w < 3; w++) F.c[q * 3 + w] *= 1 - 5 * dt; if (F.l[q] <= 0) F.p[q * 3 + 1] = -999; }
    fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true;
  };
  return M;
}
// Presente: base e tampa separadas, para poder abrir
function criaPresente(cor, fita, s = 1) {
  const g = new T.Group(), base = malha([P(rbox(1, .8, 1, .09), cor, 0, .4, 0), P(rbox(.22, .82, 1.03, .03), fita, 0, .4, 0), P(rbox(1.03, .82, .22, .03), fita, 0, .4, 0)], matBrilho), tampa = new T.Group();
  tampa.add(malha([P(rbox(1.14, .28, 1.14, .09), cor, 0, .1, 0), P(rbox(.24, .3, 1.17, .04), fita, 0, .1, 0), P(rbox(1.17, .3, .24, .04), fita, 0, .1, 0), ...[-1, 1].map(e => P(tor(.2, .075, 8, 18), fita, e * .2, .4, 0, { rz: e * -.5, s: [1, .8, 1.2] })), P(esf(.11), fita, 0, .3, 0)], matBrilho)); tampa.position.y = .8;
  g.add(base, tampa); g.scale.setScalar(s); return { g, tampa };
}
