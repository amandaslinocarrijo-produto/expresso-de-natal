// ───────────── OBJETOS QUEBRÁVEIS ─────────────
// Bonecos de neve, caixotes, barris, cercas, cones, lenha e montes de neve que desmontam quando o jogador esbarra com força.
// Cada tipo de peça é um InstancedMesh; só peças soltas e acordadas são simuladas.
function criaObjetos(cena, M) {
  const rnd = semente(4242), ALCANCE = 135, G = 20, UP = new T.Vector3(0, 1, 0);
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), m1 = new T.Matrix4(), e1 = new T.Euler();

  // ── materiais próprios (posição do objeto, para a textura girar junto com a peça) ──
  const mNeve = comTextura(novo(.84, .3), { alt: '(vn(p*3.)*.05+vn(p*11.)*.014+vn(p*34.)*.004)', cor: 'float v=vn(p*2.2)*.6+vn(p*9.)*.4;c*=mix(vec3(.88,.93,1.),vec3(1.02),v);' });
  const mMad = comTextura(novo(.82, .32), { alt: '(vn(vec3(p.x*2.,p.y*46.,p.z*46.))*.007+vn(p*8.)*.004)', cor: 'float v=vn(vec3(p.x*1.6,p.y*30.,p.z*9.))*.6+vn(vec3(p.x*5.,p.y*75.,p.z*24.))*.4;c*=mix(.66,1.18,v);' });
  const mVert = comTextura(novo(.8, .32), { alt: '(vn(vec3(p.x*30.,p.y*2.,p.z*30.))*.008)', cor: 'float v=vn(vec3(p.x*20.,p.y*1.8,p.z*20.))*.6+vn(vec3(p.x*50.,p.y*4.,p.z*50.))*.4;c*=mix(.68,1.16,v);' });
  const mPlast = comTextura(novo(.5, .5), { cor: 'c*=mix(.8,1.05,vn(p*7.)*.6+vn(p*28.)*.4);' });
  const proprios = [mNeve, mMad, mVert, mPlast]; for (const m of proprios) m.userData.e = m.envMapIntensity;

  // ── geometrias ──
  // caixa de quina chanfrada, bem mais leve que a rbox
  const caixa = (w, h, d, b = .012) => {
    const g = new T.BoxGeometry(2, 2, 2, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, f = (u, a) => Math.sign(u) * (Math.abs(u) > .9 ? a : a - b);
    for (let i = 0; i < p.count; i++) {
      const x = f(p.getX(i), w / 2), y = f(p.getY(i), h / 2), z = f(p.getZ(i), d / 2), cx = clamp(x, b - w / 2, w / 2 - b), cy = clamp(y, b - h / 2, h / 2 - b), cz = clamp(z, b - d / 2, d / 2 - b);
      v1.set(x - cx, y - cy, z - cz).normalize(); n.setXYZ(i, v1.x, v1.y, v1.z); p.setXYZ(i, cx + v1.x * b, cy + v1.y * b, cz + v1.z * b);
    }
    return g;
  };
  // esfera irregular: raio varia com a direção e a normal acompanha
  const irregular = (a, b, amp, fr, fase = 0, dom = false) => {
    const g = new T.SphereGeometry(1, a, b), p = g.attributes.position, n = g.attributes.normal;
    const r = (x, y, z) => 1 + amp * (Math.sin(x * fr + fase + Math.sin(z * fr * .7)) * .5 + Math.sin(y * fr * 1.3 + fase * 2 + x * 2) * .3 + Math.sin(z * fr * 1.1 - fase + y * 3) * .4);
    const pt = (o, d) => { const k = r(d.x, d.y, d.z); return o.set(d.x * k, dom ? Math.max(d.y, -.12) * k : d.y * k, d.z * k); };
    const d0 = new T.Vector3(), t1 = new T.Vector3(), t2 = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      d0.fromBufferAttribute(p, i).normalize(); t1.set(Math.abs(d0.y) > .9 ? 1 : 0, Math.abs(d0.y) > .9 ? 0 : 1, 0).cross(d0).normalize(); t2.copy(d0).cross(t1);
      pt(D, d0); pt(A, v1.copy(d0).addScaledVector(t1, .02).normalize()).sub(D); pt(B, v1.copy(d0).addScaledVector(t2, .02).normalize()).sub(D); A.cross(B).normalize(); if (A.dot(d0) < 0) A.negate(); if (A.lengthSq() < .5) A.copy(d0);
      p.setXYZ(i, D.x, D.y, D.z); n.setXYZ(i, A.x, A.y, A.z);
    }
    return g;
  };
  const NV = C('#ffffff'), NS = C('#c9dcf4'), corNeve = (x, y) => mixC(NS, NV, ss(-1, .1, y));
  const pedrinhas = (l, r) => l.map(([x, y, z], i) => P(new T.IcosahedronGeometry(r, 1), i % 2 ? '#24242b' : '#2f2f36', x, y, z, { s: [1, .9, .7], ry: i }));
  const bolaG = irregular(26, 18, .035, 4.2);
  const tom = (h, k) => C(h).multiplyScalar(k);
  // caixote: miolo escuro, ripas e moldura
  const caixoteG = (() => {
    const S = .95, k = [P(new T.BoxGeometry(.8, .8, .8), '#3b2616')], r = semente(8), cor = () => tom('#a9743f', .82 + r() * .34);
    const face = (rx, ry) => { const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0, 'YXZ')), poe = (g, c, x, y, z, rz = 0) => k.push({ g, c, m: new T.Matrix4().makeRotationFromQuaternion(q).multiply(P(g, 0, x, y, z, { rz }).m) });
      for (let i = 0; i < 4; i++) { const c = cor(); poe(new T.BoxGeometry(.8, .185, .04), () => c, 0, -.3 + i * .2, .415); }
      const d = cor(); poe(new T.BoxGeometry(.92, .11, .03), () => d, 0, 0, .445, PI / 4);
      for (const s of [-1, 1]) { const a = cor(), b = cor(); poe(new T.BoxGeometry(.95, .13, .06), () => a, 0, s * .41, .445); poe(new T.BoxGeometry(.13, .69, .055), () => b, s * .41, 0, .445);
        for (const e of [-1, 1]) poe(new T.CircleGeometry(.014, 6), '#4a4a50', s * .42, e * .41, .477); } };
    face(0, 0); face(0, PI / 2); face(0, PI); face(0, -PI / 2); face(-PI / 2, 0); face(PI / 2, 0);
    return junta(k);
  })();
  const barrilG = (() => {
    const H = .5, raio = y => .4 - .07 * (y / H) ** 2, pts = []; for (let i = 0; i <= 8; i++) { const y = -H + i / 8 * H * 2; pts.push(new T.Vector2(raio(y), y)); }
    const corpo = new T.LatheGeometry(pts, 40), r = semente(3), ad = [...Array(20)].map(() => .8 + r() * .35), aduela = (x, y, z) => { const u = ((Math.atan2(x, z) / TAU + 1) % 1) * 20; return tom('#8a5a30', ad[Math.floor(u + .25) % 20] * (((u + .25) % 1) < .3 ? .55 : 1)); };
    const aro = (y, c) => P(new T.CylinderGeometry(raio(y + .035) + .008, raio(y - .035) + .008, .07, 28, 1, true), c, 0, y, 0), k = [P(corpo, aduela)];
    for (const s of [-1, 1]) { k.push(aro(s * .42, '#4b4f58'), aro(s * .2, '#565a63')); k.push(P(new T.CircleGeometry(.325, 24).rotateX(-s * PI / 2), x => tom('#7a4d29', .78 + .3 * Math.abs(Math.sin(Math.floor(x * 9) * 2.3))), 0, s * .455, 0), P(new T.RingGeometry(.3, .335, 24).rotateX(-s * PI / 2), '#6d4424', 0, s * .5, 0), P(new T.CylinderGeometry(.3, .3, .05, 24, 1, true).scale(-1, 1, 1), '#54341b', 0, s * .477, 0)); }
    k.push(P(new T.CylinderGeometry(.035, .035, .03, 10).rotateX(PI / 2), '#3a2414', 0, 0, .4)); return junta(k);
  })();
  const toraG = (() => {
    const g = new T.CylinderGeometry(1, 1, 1.4, 14, 5, true).rotateZ(PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getZ(i)), k = .165 * (1 + .05 * Math.sin(a * 3 + p.getX(i) * 4) + .03 * Math.sin(a * 7)); p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
    const k = [P(g, (x, y, z) => tom('#6b4a33', .75 + .4 * Math.abs(Math.sin(Math.atan2(y, z) * 6 + x * 3))))];
    for (const s of [-1, 1]) for (const [r, c, d] of [[.163, '#5a3d2a', 0], [.148, '#d9b283', .002], [.11, '#c99f6e', .004], [.075, '#dbb689', .006], [.038, '#b98a58', .008]]) k.push(P(new T.CircleGeometry(r, 14).rotateY(s * PI / 2), c, s * (.7 + d), 0, 0));
    k.push(P(new T.CylinderGeometry(.03, .045, .09, 7), '#5f412c', .25, .18, .02, { rz: -.3 })); return junta(k);
  })();
  const cor2 = (a, b, f) => { const A = C(a), B = C(b); return (x, y, z) => f(x, y, z) ? A : B; };
  // tipo: geometria, material, forma de colisão (caixa: meias medidas; cil: raio, meia altura, eixo; esf: raio), quique e atrito de rolamento
  const TIPO = {
    bola: { g: junta([P(bolaG, corNeve)]), m: mNeve, esf: .97, q: .16, rola: 1.3 },
    tronco: { g: junta([P(bolaG, corNeve, 0, 0, 0, { ry: 1 }), ...pedrinhas([[.02, .52, .87], [-.01, .1, 1.01], [.02, -.32, .97]], .085)]), m: mNeve, esf: .97, q: .16, rola: 1.3 },
    cabeca: { g: junta([P(bolaG, corNeve, 0, 0, 0, { ry: 2 }), ...pedrinhas([[-.34, .26, .9], [.34, .26, .9]], .115), ...pedrinhas([-2, -1, 0, 1, 2].map(i => [i * .19, -.42 + i * i * .045, .9 - i * i * .025]), .066)]), m: mNeve, esf: .97, q: .2, rola: 1.1 },
    chapeu: { g: junta([P(new T.CylinderGeometry(.235, .205, .34, 24), '#d8d8de', 0, .19, 0), P(new T.CylinderGeometry(.36, .37, .035, 28), '#d2d2d8', 0, .015, 0), P(new T.CylinderGeometry(.214, .211, .075, 24, 1, true), '#5a5148', 0, .075, 0), P(caixa(.09, .08, .02), '#e8c765', 0, .075, .214), P(irregular(14, 8, .06, 5, 1, true), corNeve, 0, .355, 0, { s: [.225, .05, .225] })]).translate(0, -.18, 0), m: MAT.tecido, cx: [.33, .19, .33], q: .3 },
    cachecol: { g: junta([P(tor(.335, .085, 10, 26), '#ffffff', 0, 0, 0, { rx: PI / 2, s: [1, 1, .95] }), ...[0, 1, 2, 3, 4].map(i => P(caixa(.16, .1, .055, .02), i % 2 ? '#7c7c7c' : '#ffffff', .15 + i * .007, -.07 - i * .095, .39 + i * .022 - (i > 2 ? .01 : 0), { rx: -.2, rz: .07 })), ...[-1, 0, 1].map(i => P(new T.CylinderGeometry(.012, .012, .09, 5), '#e6e6e6', .18 + i * .05, -.53, .47)), P(esf(.1, 12, 8), '#f0f0f0', .15, -.01, .39, { s: [1, .9, .7] })]), m: MAT.tecido, cx: [.4, .1, .4], q: .1 },
    cenoura: { g: junta([P(new T.ConeGeometry(.062, .42, 12, 6), (x, y) => tom('#f07a1c', Math.sin(y * 62) > .75 ? .72 : 1), 0, 0, 0), P(esf(.061, 12, 6), '#d9691a', 0, -.21, 0, { s: [1, .3, 1] })]), m: mPlast, cx: [.05, .2, .05], q: .3 },
    galho: { g: junta([P(mecha([[0, 0, 0], [.3, .04, .01], [.52, .0, -.02], [.8, .07, 0]], .03, .016, 9, 6, 1), '#5b412e'), P(mecha([[.55, .01, -.01], [.68, .13, .04], [.75, .24, .05]], .015, .008, 4, 5, 1), '#5b412e'), P(mecha([[.6, .01, 0], [.74, -.06, -.05], [.86, -.09, -.07]], .014, .008, 4, 5, 1), '#644833')]).translate(-.4, -.04, 0), m: mMad, cx: [.4, .05, .05], q: .25 },
    caixote: { g: caixoteG, m: mMad, cx: [.475, .475, .475], q: .22 },
    tabua: { g: junta([P(caixa(1, .17, .045, .01), x => tom('#a5764a', .9 + .16 * Math.sin(x * 5))), ...[-1, 1].flatMap(s => [-1, 1].map(e => P(new T.CylinderGeometry(.012, .012, .05, 6).rotateX(PI / 2), '#44444a', s * .455, e * .04, 0)))]), m: mMad, cx: [.5, .085, .023], q: .3 },
    barril: { g: barrilG, m: mVert, cil: [.39, .5], eixo: 'y', q: .28, rola: .7 },
    estaca: { g: junta([P(new T.CylinderGeometry(.075, .095, 1.3, 11), (x, y) => tom('#7d5a3e', y < -.4 ? .75 : 1), 0, 0, 0), P(irregular(12, 8, .07, 5, 2, true), corNeve, 0, .65, 0, { s: [.115, .1, .115] })]), m: mVert, cil: [.09, .67], eixo: 'y', q: .25, rola: 2.2 },
    tora: { g: toraG, m: mMad, cil: [.165, .7], eixo: 'x', q: .2, rola: 1.5 },
    cone: { g: junta([P(caixa(.52, .05, .52, .02), '#d8561a', 0, .025, 0), P(new T.CylinderGeometry(.19, .21, .04, 24), '#e2601c', 0, .065, 0), ...[[.0, .26, '#f0641a'], [.26, .44, '#f2f2ee'], [.44, .6, '#f0641a'], [.6, .72, '#f2f2ee'], [.72, 1, '#f0641a']].map(([a, b, c]) => P(new T.CylinderGeometry(lerp(.18, .035, b), lerp(.18, .035, a), (b - a) * .72, 24, 1, true), c, 0, .08 + (a + b) / 2 * .72, 0)), P(new T.CylinderGeometry(.03, .036, .015, 16), '#b8480f', 0, .805, 0)]).translate(0, -.4, 0), m: mPlast, cx: [.2, .4, .2], q: .35 },
    cavalete: { g: junta([...[-1, 1].map(s => P(caixa(.07, 1.12, .05), '#c9b089', 0, 0, s * .2, { rx: -s * .37 })), P(caixa(.05, .07, .5), '#b89d74', 0, -.2, 0), P(caixa(.11, .05, .1), '#8d8f96', 0, .52, 0)]), m: mVert, cx: [.05, .53, .36], q: .25 },
    faixa: { g: junta([-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => { const s = new T.Shape(), a = i * .2, f = (x, y) => clamp(x + y * .5, -.85, .85); s.moveTo(f(a - .1, -.11), -.11); s.lineTo(f(a + .1, -.11), -.11); s.lineTo(f(a + .1, .11), .11); s.lineTo(f(a - .1, .11), .11); s.closePath(); return P(new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }).translate(0, 0, -.02), i % 2 ? '#f4f3ee' : '#f0641a'); }).concat([P(irregular(14, 6, .08, 6, 3, true), corNeve, 0, .11, 0, { s: [.8, .045, .035] })])), m: mPlast, cx: [.85, .11, .025], q: .3 },
    torrao: { g: junta([P(irregular(12, 8, .16, 3.4, 1.7), corNeve)]), m: mNeve, esf: .8, q: .1, rola: 4 },
    monte: { g: junta([P(irregular(32, 18, .17, 5.2, .6, true), (x, y) => mixC(NS, NV, ss(-.1, .5, y))), P(irregular(16, 10, .12, 4, 2.2, true), corNeve, .72, 0, .3, { s: [.5, .5, .45] }), P(irregular(16, 10, .12, 4, 4, true), corNeve, -.62, 0, -.35, { s: [.55, .55, .5] })]), m: mNeve, esf: 1 }
  };
  for (const n in TIPO) { const t = TIPO[n]; t.nome = n; t.l = []; t.sujo = false; t.peso = t.cx && t.cx.map(h => 1 / (h + .06)); }

  // ── peças e conjuntos ──
  const conj = [], soltas = [], rq = (x = 0, y = 0, z = 0) => new T.Quaternion().setFromEuler(e1.set(x, y, z, 'YXZ'));
  // peça em coordenadas do conjunto; res = reserva, só aparece ao quebrar
  const pec = (tipo, x, y, z, q = rq(), s = 1, o = {}) => ({ t: TIPO[tipo], c: new T.Vector3(x, y, z), q, s: Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s), cor: o.cor ? C(o.cor) : o.k ? new T.Color(o.k, o.k, o.k) : NV, res: !!o.res, fica: !!o.fica });
  function monta(tipo, x, z, yaw, L, r, alt, pcs, o = {}) {
    const y = chaoEm(x, z), Q = new T.Quaternion().setFromAxisAngle(UP, yaw);
    if (o.inclina) { v1.set(chaoEm(x - .7, z) - chaoEm(x + .7, z), 1.4, chaoEm(x, z - .7) - chaoEm(x, z + .7)).normalize(); Q.premultiply(q1.setFromUnitVectors(UP, v1)); }
    const c = { tipo, x, y, z, ux: Math.cos(yaw), uz: -Math.sin(yaw), L, r, R: L + r, alt, leve: !!o.leve, freio: o.freio, quebrado: false, tq: 0, perto: false, sol: [], pcs };
    for (const p of pcs) {
      p.c.applyQuaternion(Q).add(v2.set(x, y, z)); p.q.premultiply(Q);
      Object.assign(p, { dono: c, p: p.c.clone(), r: p.q.clone(), e: p.res ? 0 : 1, v: new T.Vector3(), w: new T.Vector3(), solta: false, dorme: true, quieto: 0, idade: 0, chute: 0, slot: -1 });
      const t = p.t; p.raio = t.esf ? t.esf * (p.s.x + p.s.y + p.s.z) / 3 : t.cil ? t.cil[0] * p.s.y : 0;
      p.hx = t.cx ? t.cx[0] * p.s.x : 0; p.hy = t.cx ? t.cx[1] * p.s.y : 0; p.hz = t.cx ? t.cx[2] * p.s.z : 0; p.hc = t.cil ? t.cil[1] * p.s.x : 0;
      p.larg = t.nome === 'caixote' ? .56 : t.esf ? p.raio : t.cil ? t.cil[0] * 1.05 : 0; // largura para separar peças grandes entre si
      p.toque = p.larg || .3; t.l.push(p);
    }
    conj.push(c); return c;
  }

  // ── onde pode ficar ──
  const cv = pts => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], 0, p[1])));
  const CAM = M && M.CAM || [cv([[0, 14], [3, 34], [-2, 48], [0, 62]]), cv([[-14, 0], [-30, -5], [-44, -2], [-62, -8], [-80, -8], [-94, 4]]), cv([[13, 5], [28, 8], [36, 15], [43, 18]]), cv([[0, -14], [-3, -30], [2, -46]]), cv([[-10, 12], [-24, 30], [-34, 46], [-42, 58]])];
  const vias = []; for (const c of CAM) for (let i = 0; i <= 80; i++) { const p = c.getPointAt(i / 80); vias.push([p.x, p.z, 2.7]); } for (let i = 0; i <= 420; i++) { const p = estrada.getPointAt(i / 420); vias.push([p.x, p.z, 5.25]); }
  const fora = (x, z, r, cone, copa = 3.4) => {
    const h = (a, b) => Math.hypot(x - a, z - b);
    if (h(0, 0) > LIMITE - 5 || h(LAG.x, LAG.z) < LAG.r + 2.5 + r || h(0, 0) < 19.6 + r || h(ARV.x, ARV.z) < 16.2 + r) return false;
    if (h(0, 66) < 7.2 + r || h(4.6, 65) < 7.2 + r || (x > -4.3 - r && x < 6.3 + r && z > 14 - r && z < 66 + r)) return false;
    if (x > 25.8 - r && x < 34.2 + r && z > 56 - r && z < 126) return false; // corredor do salto
    if (h(30, 97) < 10 + r) return false;
    if (Math.abs(x - CAMPO.x) < CAMPO.w + 2.4 + r && Math.abs(z - CAMPO.z) < CAMPO.d + 1.9 + r) return false;
    for (const q of RAMPAS) {
      if (h(q.x, q.z) < (cone ? 5.6 : 9.1 + r)) return false;
      if (q.solta) { const s = Math.sin(q.yaw), k = Math.cos(q.yaw), a = (x - q.x) * s + (z - q.z) * k, b = Math.abs((x - q.x) * k - (z - q.z) * s); if (a > -24 && a < 28 && b < 4.6 + r) return false; } // embalo e pouso livres
    }
    for (const v of vias) if (h(v[0], v[1]) < v[2] + r) return false;
    for (const s of SOLIDOS) if (h(s.x, s.z) < s.r * (s.mole ? copa : 1) + r + .35) return false; // mole = pinheiro: conta a copa, não só o tronco
    return true;
  };
  const cabe = (x, z, yaw, L, r, cone, folga = 1.5) => {
    const ux = Math.cos(yaw), uz = -Math.sin(yaw), n = L ? 2 : 0; for (let i = -n; i <= n; i++) if (!fora(x + ux * L * i / 2, z + uz * L * i / 2, r, cone)) return false;
    if (Math.abs(chaoEm(x + 1, z) - chaoEm(x - 1, z)) > .75 || Math.abs(chaoEm(x, z + 1) - chaoEm(x, z - 1)) > .75) return false;
    return conj.every(c => Math.hypot(c.x - x, c.z - z) > c.R + L + r + folga);
  };
  // procura a vaga mais próxima do ponto pedido; sem vaga, desiste
  const vaga = (x, z, yaw, L, r, cone) => { for (let d = 0; d < 9; d += .6) for (let i = 0, n = d ? 10 : 1; i < n; i++) { const a = i / n * TAU + d, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (cabe(X, Z, yaw, L, r, cone)) return [X, Z]; } return null; };

  // ── construtores ──
  const PANO = ['#c62f3b', '#2f7d4a', '#2f62b5', '#d08a22', '#7d4aa8'], FELTRO = ['#2b2f45', '#4a2430', '#25412f', '#3a3a3f'];
  let nB = 0;
  function boneco(x, z, yaw) {
    const l = vaga(x, z, yaw, 0, .72); if (!l) return; const i = nB++, k = .92 + rnd() * .22, t = (rnd() - .5) * .08;
    monta('boneco', l[0], l[1], yaw, 0, .66 * k, 2.4 * k, [pec('bola', 0, .53 * k, 0, rq(0, i, 0), [.66 * k, .62 * k, .66 * k]), pec('tronco', 0, 1.3 * k, 0, rq(0, 0, t), .47 * k), pec('cabeca', 0, 1.93 * k, .02, rq(0, 0, -t), .335 * k),
      pec('chapeu', .02, 2.36 * k, -.01, rq(-.08, .3, -.09), k), pec('cachecol', 0, 1.69 * k, .01, rq(.06, 0, 0), .93 * k, { cor: PANO[i % 5] }), pec('cenoura', 0, 1.93 * k, .52 * k, rq(PI / 2 + .06, 0, 0), k),
      pec('galho', .72 * k, 1.52 * k, .05, rq(0, -.1, .5), k), pec('galho', -.72 * k, 1.48 * k, .05, rq(0, PI + .15, .32), k)].map(p => { if (p.t === TIPO.chapeu) p.cor = C(FELTRO[i % 4]).multiplyScalar(1.15); return p; }), { leve: true, freio: .92 });
  }
  const PILHA = { 3: [2, 1], 4: [3, 1], 5: [3, 2], 6: [3, 2, 1] };
  function caixotes(x, z, yaw, n) {
    const f = PILHA[n], L = (f[0] - 1) * .5, l = vaga(x, z, yaw, L, .75); if (!l) return; const ps = [];
    f.forEach((m, j) => { for (let i = 0; i < m; i++) { const X = (i - (m - 1) / 2) * 1.02 + (rnd() - .5) * .05, y = .455 + j * .95, topo = j === f.length - 1 || (n === 4 && !j && i !== 1); ps.push(pec('caixote', X, y, (rnd() - .5) * .08, rq(0, (rnd() - .5) * .22 + (rnd() * 4 | 0) * PI / 2, 0), 1, { k: .84 + rnd() * .28 })); if (topo) ps.push(pec('torrao', X + .02, y + .475, 0, rq(0, rnd() * 6, 0), [.42, .095, .4])); } });
    for (let i = 0; i < 7; i++) ps.push(pec('tabua', 0, .5, 0, rq(rnd() * 6, rnd() * 6, rnd() * 6), [.86, 1, 1], { res: 1, k: .85 + rnd() * .3 }));
    monta('caixotes', l[0], l[1], yaw, L, .55, f.length * .95, ps, { inclina: 1, freio: n > 4 ? .82 : .86 });
  }
  function barris(x, z, yaw, n) {
    const L = n > 1 ? .45 : 0, l = vaga(x, z, yaw, L, n > 2 ? .85 : .6); if (!l) return; const ps = [], b = (X, y, Z, q, s = 1) => ps.push(pec('barril', X, y, Z, q, s, { k: .84 + rnd() * .3 }));
    if (n === 1) b(0, .49, 0, rq(0, 1, 0)); else { b(-.44, .49, 0, rq(0, rnd() * 6, 0)); b(.44, .49, .04, rq(0, rnd() * 6, 0)); if (n > 2) b(0, 1.36, .02, rq(PI / 2, .12, 0).multiply(rq(0, 1, 0)), .95); }
    if (n < 3) for (const p of ps.slice()) ps.push(pec('torrao', p.c.x, .955, p.c.z, rq(0, rnd() * 6, 0), [.275, .07, .275]));
    monta('barris', l[0], l[1], yaw, L, .45, n > 2 ? 1.7 : 1, ps, { inclina: 1, freio: n > 1 ? .86 : .9 });
  }
  function monteNeve(x, z, s) {
    const l = vaga(x, z, 0, 0, s * 1.15); if (!l) return; const ps = [pec('monte', 0, -.05, 0, rq(0, rnd() * 6, 0), [s, s * .72, s], { fica: 1 })];
    for (let i = 0; i < 11; i++) { const a = i * 2.4, d = s * .75 * Math.sqrt(rnd()), k = .13 + rnd() * .2; ps.push(pec('torrao', Math.cos(a) * d, .2 + rnd() * .5 * s, Math.sin(a) * d, rq(rnd() * 6, rnd() * 6, 0), [k * 1.1, k * .9, k], { res: 1 })); }
    monta('neve', l[0], l[1], 0, 0, s * .8, s * .7, ps, { leve: true, freio: .93, inclina: 1 });
  }
  function lenha(x, z, yaw) {
    const l = vaga(x, z, yaw, 0, 1); if (!l) return; const ps = []; [4, 3, 2].forEach((m, j) => { for (let i = 0; i < m; i++) ps.push(pec('tora', (rnd() - .5) * .12, .15 + j * .285, (i - (m - 1) / 2) * .335, rq(rnd() * 6, (rnd() - .5) * .04, 0), [1, .95 + rnd() * .08, .95 + rnd() * .08], { k: .82 + rnd() * .3 })); });
    ps.push(pec('torrao', -.1, .86, 0, rq(0, .2, 0), [.56, .1, .33])); for (const s of [-1, 1]) ps.push(pec('torrao', s * .15, .57, s * .45, rq(0, s, 0), [.16, .07, .42].reverse()));
    monta('lenha', l[0], l[1], yaw, 0, .85, 1, ps, { inclina: 1, freio: .8 });
  }
  // trecho de cerca acompanhando uma curva; cada vão é um conjunto
  function cerca(curva, t0, lado, desloc, n) {
    const comp = curva.getLength(), pt = i => { const t = clamp(t0 + i * 2.1 / comp, 0, 1), p = curva.getPointAt(t), d = curva.getTangentAt(t); return [p.x + d.z * desloc * lado, p.z - d.x * desloc * lado]; };
    let ant = false; for (let i = 0; i < n; i++) {
      const a = pt(i), b = pt(i + 1), dx = b[0] - a[0], dz = b[1] - a[1], c = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      if (c < 1.4 || ![-1, 0, 1].every(k => fora(x + dx * k / 2, z + dz * k / 2, .2, false, 2.2)) || conj.some(o => o.tipo !== 'cerca' && Math.hypot(o.x - x, o.z - z) < o.R + 1.6)) { ant = false; continue; }
      const y = chaoEm(x, z), ya = chaoEm(a[0], a[1]) - y, yb = chaoEm(b[0], b[1]) - y, inc = Math.atan2(yb - ya, c), ps = [];
      const est = (s, h) => pec('estaca', s * c / 2, h + .5, 0, rq((rnd() - .5) * .09, rnd() * 6, (rnd() - .5) * .07), 1, { k: .85 + rnd() * .3 });
      if (!ant) ps.push(est(-1, ya)); ps.push(est(1, yb)); ant = true;
      for (let k = 0; k < 3; k++) ps.push(pec('tabua', 0, (ya + yb) / 2 + .28 + k * .3, .1, rq(0, 0, inc + (rnd() - .5) * .035), [c / Math.cos(inc) + .12, .9, 1], { k: .74 + rnd() * .34 }));
      monta('cerca', x, z, yaw, c / 2, .16, 1.15, ps, { freio: .93 });
    }
  }
  const cone = (x, z) => { if (cabe(x, z, 0, 0, .3, true, .1)) monta('cone', x, z, rnd() * 6, 0, .27, .8, [pec('cone', 0, .4, 0)], { leve: true, freio: .985, inclina: 1 }); };
  const barreira = (x, z, yaw) => { const l = vaga(x, z, yaw, .7, .4); if (l) monta('barreira', l[0], l[1], yaw, .75, .3, 1.05, [pec('cavalete', -.66, .5, 0), pec('cavalete', .66, .5, 0), pec('faixa', 0, .84, .14, rq(-.37, 0, 0)), pec('faixa', 0, .5, .27, rq(-.37, 0, 0))], { inclina: 1, freio: .94 }); };

  // ── distribuição ──
  const lado = (c, t, d) => { const p = c.getPointAt(t), g = c.getTangentAt(t); return [p.x + g.z * d, p.z - g.x * d]; };
  // linha de arrancada, dos dois lados do corredor do salto
  caixotes(23.6, 64, .1, 6); boneco(23.4, 69.5, .5); caixotes(23.6, 75, -.12, 3); boneco(23.4, 80.5, .6); barris(23.4, 85.5, .2, 3);
  boneco(36.6, 64, -.5); caixotes(36.6, 69.5, .08, 5); boneco(36.6, 75, -.4); caixotes(36.6, 80.5, 0, 6); monteNeve(37, 86, 1.15);
  // rampas: cones dos lados e uma barreira antes
  for (const r of RAMPAS) { const s = Math.sin(r.yaw), k = Math.cos(r.yaw), f = (a, b) => [r.x + a * s + b * k, r.z + a * k - b * s]; for (const e of [-1, 1]) for (const a of r.solta ? [-3.6] : [-3.6, 1.8]) cone(...f(a, e * 6.1)); if (!r.solta) barreira(...f(-9.5, 6.9), r.yaw + PI); }
  // vila e caminhos
  boneco(...lado(CAM[4], .3, 5), 2.2); caixotes(...lado(CAM[4], .55, -5), .8, 3); barris(...lado(CAM[2], .4, 5), .4, 2); boneco(...lado(CAM[1], .2, 5.2), .3);
  lenha(-17, 57, .5); lenha(24, 27, .6); lenha(-34, 14, 1.2); lenha(14, -31, -.4);
  cerca(CAM[4], .62, 1, 4.6, 4); cerca(CAM[3], .5, -1, 4.6, 3);
  // serra
  const E = (t, d) => lado(estrada, t, d);
  cerca(estrada, .09, -1, 6.6, 4); cerca(estrada, .36, 1, 6.6, 5); cerca(estrada, .62, -1, 6.6, 4);
  caixotes(...E(.14, 8), .6, 4); monteNeve(...E(.27, -7.6), 1.2); barris(...E(.33, 7.8), 1, 3); boneco(...E(.4, -8), -2); caixotes(...E(.55, 8), 1.4, 6); monteNeve(...E(.6, 7.8), 1.3); boneco(...E(.68, -8), .5); barris(...E(.72, 7.8), .2, 2); monteNeve(...E(.88, -7.6), 1.1); boneco(...E(.93, 8), 1);
  // gol de neve
  caixotes(CAMPO.x + 12, CAMPO.z - 19, .1, 3); boneco(CAMPO.x - 4, CAMPO.z + 19, PI); barris(CAMPO.x + 27, CAMPO.z + 8, .3, 1); monteNeve(CAMPO.x - 14, CAMPO.z - 19, 1);
  // floresta
  monteNeve(-64, 5, 1); boneco(-71, -24, .6); lenha(-86, -16, .9);

  // ── malhas ──
  for (const n in TIPO) {
    const t = TIPO[n]; if (!t.l.length) continue;
    const im = t.im = new T.InstancedMesh(t.g, t.m, t.l.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.name = 'obj_' + n;
    im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.setColorAt(0, NV); cena.add(im);
  }
  const grava = p => { if (p.slot < 0) return; m1.compose(p.p, p.r, p.e === 1 ? p.s : v3.copy(p.s).multiplyScalar(p.e)); if (p.fica && p.dono.quebrado) m1.scale(v3.set(1.12, .2, 1.12)); p.t.im.setMatrixAt(p.slot, m1); p.t.sujo = true; };
  // refaz a lista desenhada: só conjuntos ao alcance da vista
  let lx = 1e9, lz = 1e9;
  function lista(x, z) {
    lx = x; lz = z; for (const c of conj) c.perto = c.quebrado || Math.hypot(c.x - x, c.z - z) < ALCANCE;
    for (const n in TIPO) { const t = TIPO[n]; if (!t.im) continue; let k = 0; for (const p of t.l) if (p.dono.perto) { p.slot = k; t.im.setColorAt(k++, p.cor); grava(p); } else p.slot = -1; t.im.count = k; t.im.instanceColor.needsUpdate = true; t.sujo = true; }
  }

  // ── quebrar ──
  const ret = { tipo: '', forca: 0, x: 0, y: 0, z: 0 };
  function solta(p) { p.solta = true; p.dorme = false; p.quieto = p.idade = 0; p.chute = .25; soltas.push(p); }
  function quebra(c, o, vel, carro, cx, cz) {
    c.quebrado = true; c.tq = 0; c.sol.length = 0; for (const s of SOLIDOS) if (Math.hypot(s.x - c.x, s.z - c.z) < 26 + s.r) c.sol.push(s);
    const l = Math.hypot(o.vx, o.vz) || 1, dx = o.vx / l, dz = o.vz / l, F = Math.min(vel, 24);
    // batida forte: o caixote mais próximo vira tábuas
    let alvo = null, m = 1e9; if (c.tipo === 'caixotes' && F > 8) for (const p of c.pcs) if (p.t === TIPO.caixote) { const d = Math.hypot(p.c.x - cx, p.c.z - cz) + (p.c.y - c.y) * .3; if (d < m) { m = d; alvo = p; } }
    for (const p of c.pcs) {
      if (p.fica) { grava(p); continue; }
      if (p === alvo) { p.e = 0; grava(p); continue; }
      if (p.res) { if (c.tipo === 'caixotes') { if (!alvo) continue; p.p.copy(alvo.c); p.p.x += (rnd() - .5) * .7; p.p.y += (rnd() - .3) * .6; p.p.z += (rnd() - .5) * .7; } p.e = 1; }
      const rx = p.p.x - cx, rz = p.p.z - cz, d = Math.hypot(rx, rz) + .3, leveza = p.larg > .3 ? .72 : 1.05, k = F * leveza * (.45 + rnd() * .5) / (1 + d * .22), esp = 1 + F * .16;
      p.v.set(dx * k + rx / d * esp * (.5 + rnd()) + (rnd() - .5) * esp, (carro ? 2.2 : 1.6) + rnd() * (1.5 + F * .24) + (p.p.y - c.y) * .7, dz * k + rz / d * esp * (.5 + rnd()) + (rnd() - .5) * esp);
      const g = (p.larg > .3 ? .35 : .75) * Math.min(F, 15); p.w.set(dz * g + (rnd() - .5) * g, (rnd() - .5) * g, -dx * g + (rnd() - .5) * g); solta(p); grava(p);
    }
  }
  function refaz(c) {
    c.quebrado = false; c.tq = 0; for (const p of c.pcs) { p.p.copy(p.c); p.r.copy(p.q); p.e = p.res ? 0 : 1; p.v.set(0, 0, 0); p.w.set(0, 0, 0); p.solta = false; p.dorme = true; grava(p); }
    let k = 0; for (const p of soltas) if (p.solta) soltas[k++] = p; soltas.length = k;
  }

  // ── física das peças ──
  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), N = new T.Vector3(), eixo = new T.Vector3();
  const gira = (p, x, y, z, a) => { const l = Math.hypot(x, y, z); if (l < 1e-7) return; q1.setFromAxisAngle(v1.set(x / l, y / l, z / l), a * l); p.r.premultiply(q1).normalize(); };
  function passoPeca(p, dt) {
    const t = p.t, v = p.v, w = p.w, h = p.p; p.idade += dt; if (p.chute > 0) p.chute -= dt;
    v.y -= G * dt; h.addScaledVector(v, dt); gira(p, w.x, w.y, w.z, dt);
    // árvores e casas
    for (const s of p.dono.sol) { const dx = h.x - s.x, dz = h.z - s.z, m = s.r + p.toque * .8, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6 && h.y < p.dono.y + 7) { const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, u = v.x * nx + v.z * nz; h.x = s.x + nx * m; h.z = s.z + nz * m; if (u < 0) { v.x -= nx * u * 1.35; v.z -= nz * u * 1.35; } } }
    // quanto a peça se estende para baixo, conforme a rotação
    let ext = p.raio;
    if (t.cx) { X.set(1, 0, 0).applyQuaternion(p.r); Y.set(0, 1, 0).applyQuaternion(p.r); Z.set(0, 0, 1).applyQuaternion(p.r); ext = Math.abs(X.y) * p.hx + Math.abs(Y.y) * p.hy + Math.abs(Z.y) * p.hz; }
    else if (t.cil) { eixo.set(t.eixo === 'x' ? 1 : 0, t.eixo === 'x' ? 0 : 1, 0).applyQuaternion(p.r); ext = Math.abs(eixo.y) * p.hc + Math.sqrt(Math.max(0, 1 - eixo.y * eixo.y)) * p.raio; }
    const g = chaoEm(h.x, h.z), pen = g + ext - .015 - h.y; if (pen < 0) { p.quieto = 0; return; }
    N.set(chaoEm(h.x - .3, h.z) - chaoEm(h.x + .3, h.z), .6, chaoEm(h.x, h.z - .3) - chaoEm(h.x, h.z + .3)); if (N.x * N.x + N.z * N.z > .36) N.set(0, 1, 0); N.normalize();
    h.y += Math.min(pen, pen > .4 ? pen : Math.max(pen * .5, 4 * dt)); // sobe suave quando a peça vira de quina
    if (v.y < -1.6) { v.y *= -t.q; v.x *= .78; v.z *= .78; w.multiplyScalar(.72); } else if (v.y < 0) v.y = 0;
    const velho = 1 + Math.max(0, p.idade - 4) * .8; let erro = 0;
    if (t.esf || (t.cil && Math.abs(eixo.y) < .6)) {
      // rola: esfera em qualquer direção, cilindro só de lado
      const dec = t.rola * velho; v.x += N.x * G * .55 * dt / velho; v.z += N.z * G * .55 * dt / velho;
      if (t.cil) {
        const l = Math.hypot(eixo.x, eixo.z), ax = eixo.x / l, az = eixo.z / l, u = (v.x * ax + v.z * az) * (1 - Math.exp(-5 * dt)); v.x -= ax * u; v.z -= az * u;
        Y.copy(N).multiplyScalar(-eixo.dot(N)).add(eixo).normalize(); v2.copy(eixo).cross(Y); erro = v2.length(); gira(p, v2.x, v2.y, v2.z, 1 - Math.exp(-10 * dt));
      }
      const sp = Math.hypot(v.x, v.z), f = sp > 1e-4 ? Math.max(0, sp * Math.exp(-dec * .35 * dt) - dec * dt) / sp : 0; v.x *= f; v.z *= f;
      const k = 1 - Math.exp(-14 * dt), wy = w.y; w.x = lerp(w.x, v.z / p.raio, k); w.z = lerp(w.z, -v.x / p.raio, k); w.y = wy * Math.exp(-4 * velho * dt);
    } else {
      // deita na face mais estável
      let s;
      if (t.cil) { s = Math.sign(eixo.y); Y.copy(eixo); }
      else { const a = Math.abs(X.y) * t.peso[0], b = Math.abs(Y.y) * t.peso[1], c = Math.abs(Z.y) * t.peso[2]; if (a > b && a > c) Y.copy(X); else if (c > b) Y.copy(Z); s = Math.sign(Y.y) || 1; }
      if (t.cil && Math.abs(eixo.y) < .9) s = 0; // cilindro muito torto cai de lado
      if (s) { v2.copy(Y).cross(v3.copy(N).multiplyScalar(s)); erro = v2.length(); gira(p, v2.x, v2.y, v2.z, 1 - Math.exp(-9 * dt)); }
      else { v2.copy(eixo).cross(v3.set(eixo.x, 0, eixo.z).normalize()); erro = 1; gira(p, v2.x, v2.y, v2.z, 1 - Math.exp(-5 * dt)); }
      const sp = Math.hypot(v.x, v.z), f = sp > 1e-4 ? Math.max(0, sp * Math.exp(-1.6 * dt) - 5 * dt) / sp : 0; v.x *= f; v.z *= f; w.multiplyScalar(Math.exp(-9 * dt));
    }
    if (erro < .02 && pen < .03 && v.x * v.x + v.z * v.z < .02 && Math.abs(v.y) < .3 && w.lengthSq() < .1) { if ((p.quieto += dt) > .25) { p.dorme = true; v.set(0, 0, 0); w.set(0, 0, 0); } } else p.quieto = 0;
  }
  // peças grandes do mesmo conjunto não ficam uma dentro da outra
  function separa(c) {
    const l = c.pcs; for (let i = 0; i < l.length; i++) { const a = l[i]; if (!a.solta || a.larg < .15 || !a.e || a.idade < .12) continue; for (let j = i + 1; j < l.length; j++) {
      const b = l[j]; if (!b.solta || b.larg < .15 || !b.e || (a.dorme && b.dorme)) continue; const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, m = a.larg + b.larg, d2 = dx * dx + dz * dz; if (d2 > m * m || Math.abs(dy) > m * .85) continue;
      const d = Math.sqrt(d2) || .01, nx = d2 ? dx / d : 1, nz = d2 ? dz / d : 0, e = (m - d) * .12; if (m - d < .012) continue; a.p.x -= nx * e; a.p.z -= nz * e; b.p.x += nx * e; b.p.z += nz * e;
      const u = (b.v.x - a.v.x) * nx + (b.v.z - a.v.z) * nz; if (u < 0) { const k = u * .6; a.v.x += nx * k; a.v.z += nz * k; b.v.x -= nx * k; b.v.z -= nz * k; } a.dorme = b.dorme = false; } }
  }

  const API = {
    conjuntos: conj, soltas,
    bate(o, raio, vel, carro) {
      let bateu = null, freio = 1;
      for (const c of conj) {
        if (c.quebrado) continue; const ex = o.x - c.x, ez = o.z - c.z, R = c.R + raio; if (ex * ex + ez * ez > R * R || o.y > c.y + c.alt || o.y < c.y - 2.5) continue;
        const a = clamp(ex * c.ux + ez * c.uz, -c.L, c.L), qx = c.x + c.ux * a, qz = c.z + c.uz * a, dx = o.x - qx, dz = o.z - qz, m = raio + c.r, d2 = dx * dx + dz * dz; if (d2 >= m * m) continue;
        const d = Math.sqrt(d2) || .001, nx = d2 ? dx / d : 1, nz = d2 ? dz / d : 0;
        if (carro ? vel > 4 : vel > 7 && c.leve) {
          const cx = qx + nx * c.r, cz = qz + nz * c.r; quebra(c, o, vel, carro, cx, cz); freio = Math.min(freio, carro ? c.freio : .9);
          bateu = ret; ret.tipo = c.tipo; ret.forca = clamp(vel / 20, .15, 1); ret.x = cx; ret.y = c.y + Math.min(.9, c.alt * .5); ret.z = cz;
        } else { o.x += nx * (m - d); o.z += nz * (m - d); const u = o.vx * nx + o.vz * nz; if (u < 0) { o.vx -= nx * u; o.vz -= nz * u; } }
      }
      if (freio < 1) { o.vx *= freio; o.vz *= freio; }
      // empurra o que já está solto no chão
      if (vel > .6) for (const p of soltas) {
        if (p.chute > 0 || !p.e) continue; const dx = p.p.x - o.x, dz = p.p.z - o.z, m = raio + p.toque * .8, d2 = dx * dx + dz * dz; if (d2 > m * m || p.p.y < o.y - .6 || p.p.y > o.y + 1.5) continue;
        const d = Math.sqrt(d2) || .01, nx = dx / d, nz = dz / d; if (o.vx * nx + o.vz * nz < 0) continue; const F = Math.min(vel, 20), k = carro ? .8 + rnd() * .3 : p.larg > .4 ? .55 : .8;
        p.v.set(o.vx * k + nx * F * .4, Math.min(5, .5 + F * .2 * rnd()), o.vz * k + nz * F * .4); if (!p.t.esf) p.w.set(o.vz * .4, (rnd() - .5) * F * .5, -o.vx * .4); p.dorme = false; p.quieto = 0; p.idade = Math.min(p.idade, 2); p.chute = .3;
      }
      return bateu;
    },
    atualiza(dt, tempo, px, pz) {
      dt = Math.min(dt, .05);
      if (MAT.neve.userData.e) { const k = MAT.neve.envMapIntensity / MAT.neve.userData.e; for (const m of proprios) m.envMapIntensity = m.userData.e * k; }
      if (Math.abs(px - lx) + Math.abs(pz - lz) > 10) lista(px, pz);
      for (const c of conj) {
        if (!c.quebrado) continue; c.tq += dt; let ativo = false; for (const p of c.pcs) if (p.solta && !p.dorme) { ativo = true; passoPeca(p, dt); } if (ativo) { separa(c); for (const p of c.pcs) if (p.solta && (!p.dorme || p.quieto)) { grava(p); if (p.dorme) p.quieto = 0; } }
        // remonta só longe da vista do jogador
        if (c.tq > 25 && Math.hypot(c.x - px, c.z - pz) > 45) { let longe = true; for (const p of c.pcs) if (p.solta && Math.hypot(p.p.x - px, p.p.z - pz) < 45) { longe = false; break; } if (longe) refaz(c); }
      }
      for (const n in TIPO) { const t = TIPO[n]; if (t.sujo && t.im) { t.im.instanceMatrix.needsUpdate = true; t.sujo = false; } }
    },
    reinicia() { for (const c of conj) if (c.quebrado) refaz(c); soltas.length = 0; }
  };
  return API;
}
