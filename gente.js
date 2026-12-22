// ───────────── TIME ─────────────
// As mensagens ficam em mensagens.js.
const TIME = [
  { id: 'dunia', nome: 'Dunia', cargo: 'Diretora de Delivery', cor: '#7a3fc4',
    pele: '#efc2a2', cabelo: ['#33190f', '#6e3420'], olho: '#5b3218', boca: '#c46262', genero: 'f', },
  { id: 'keila', nome: 'Keila', cargo: 'PM', cor: '#0d8f8a',
    pele: '#eab795', cabelo: ['#120d0b', '#2c211c'], olho: '#3a2116', boca: '#c0686a', genero: 'f', },
  { id: 'andressa', nome: 'Andressa', cargo: 'QA', cor: '#d93a6a',
    pele: '#f4cbb0', cabelo: ['#6f4830', '#d3a062'], olho: '#6a4424', boca: '#dd5a58', genero: 'f', },
  { id: 'gomes', nome: 'Luiz Gomes', cargo: 'Tech Lead', cor: '#1f55c0',
    pele: '#e8b490', cabelo: ['#17100d', '#2d211a'], olho: '#3b2416', boca: '#bd7060', genero: 'm', },
  { id: 'cunha', nome: 'Luis Cunha', cargo: 'Desenvolvedor Back-end', cor: '#dd6a16',
    pele: '#e3ae89', cabelo: ['#23150e', '#432b1c'], olho: '#4a2d18', boca: '#bd7060', genero: 'm', },
  { id: 'diego', nome: 'Diego', cargo: 'Cientista de Dados', cor: '#2a8f42',
    pele: '#74472c', cabelo: ['#17110e', '#17110e'], olho: '#2a1710', boca: '#87493e', genero: 'm', },
  { id: 'aime', nome: 'Aimê', cargo: 'Cientista de Dados', cor: '#a3214f',
    pele: '#efbf9f', cabelo: ['#241013', '#7d1a3f'], olho: '#38200f', boca: '#cf6a68', genero: 'f', }
];
TIME.forEach(p => Object.assign(p, MENSAGENS));
const AMANDA = { id: 'amanda', nome: 'Amanda', cargo: 'PO', cor: '#ffffff',
  pele: '#f1c5a9', cabelo: ['#24140f', '#93452a'], olho: '#6b4021', boca: '#c4566a', genero: 'f' };

// Rosto pintado em 2D e aplicado na frente da cabeça
function pintaRosto(p, fechado) {
  return texto2d(512, 512, c => {
    const cx = 256, ey = 268, ex = 88;
    const el = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); };
    const id = p.id, f = p.genero === 'f';
    // blush
    for (const s of [-1, 1]) {
      const g = c.createRadialGradient(cx + s * 122, 338, 4, cx + s * 122, 338, 46);
      const k = id === 'diego' ? '160,70,50' : '255,95,95';
      g.addColorStop(0, `rgba(${k},${f ? .24 : .13})`); g.addColorStop(1, `rgba(${k},0)`);
      c.fillStyle = g; c.fillRect(cx + s * 122 - 50, 288, 100, 100);
    }
    // barba pintada
    const barba = (cor, alfa, topo) => {
      c.save(); c.globalAlpha = alfa; c.fillStyle = cor; c.beginPath();
      c.moveTo(-10, topo); c.quadraticCurveTo(70, topo + 86, 150, 352);
      c.quadraticCurveTo(200, 334, 256, 340); c.quadraticCurveTo(312, 334, 362, 352);
      c.quadraticCurveTo(442, topo + 86, 522, topo); c.lineTo(522, 512); c.lineTo(-10, 512); c.closePath(); c.fill(); c.restore();
    };
    if (id === 'cunha') barba('#2b1a11', .93, 250);
    if (id === 'diego') barba('#120c0a', .97, 262);
    if (id === 'gomes') barba('#2a1b14', .42, 262);
    // olhos
    for (const s of [-1, 1]) {
      const x = cx + s * ex;
      if (fechado) {
        c.strokeStyle = '#2a1712'; c.lineWidth = 9; c.lineCap = 'round';
        c.beginPath(); c.arc(x, ey - 14, 32, .25 * PI, .75 * PI); c.stroke();
      } else {
        c.fillStyle = '#fff'; el(x, ey, 32, 27); c.fill();
        c.save(); el(x, ey, 32, 27); c.clip();
        const g = c.createLinearGradient(0, ey - 30, 0, ey + 34);
        g.addColorStop(0, '#120a07'); g.addColorStop(.55, p.olho); g.addColorStop(1, '#a9713f');
        c.fillStyle = g; el(x - s * 2, ey, 20, 22); c.fill();
        c.fillStyle = '#0d0705'; el(x - s * 2, ey, 9, 10); c.fill();
        c.fillStyle = 'rgba(60,30,25,.28)'; c.fillRect(x - 40, ey - 30, 80, 12);
        c.restore();
        c.fillStyle = '#fff'; el(x + 5, ey - 8, 5.5, 5.5); c.fill();
        c.strokeStyle = '#20120e'; c.lineWidth = f ? 8 : 5; c.lineCap = 'round';
        c.beginPath(); c.ellipse(x, ey, 33, 28, 0, PI * 1.05, PI * 1.95); c.stroke();
        if (f) {
          c.lineWidth = 6; c.beginPath();
          c.moveTo(x + s * 31, ey - 9); c.quadraticCurveTo(x + s * 38, ey - 12, x + s * 43, ey - 19); c.stroke();
        }
      }
      // sobrancelha
      const grossa = { gomes: 15, cunha: 18, diego: 13 }[id] || 9;
      c.strokeStyle = id === 'andressa' ? '#6b4530' : p.cabelo[0]; c.lineWidth = grossa; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - s * 33, 218); c.quadraticCurveTo(x + s * 6, f ? 196 : 202, x + s * 41, 216); c.stroke();
    }
    // nariz
    c.strokeStyle = 'rgba(120,50,30,.34)'; c.lineWidth = 7; c.beginPath(); c.arc(cx, 318, 13, .2 * PI, .8 * PI); c.stroke();
    // boca
    const aberta = { keila: 0, gomes: 1, aime: 1.42, dunia: 1.1, amanda: 0, andressa: 0, cunha: 0, diego: 0 }[id];
    if (aberta) {
      const w = 52 * aberta, h = 36 * aberta, y = 362;
      const boca = () => { c.beginPath(); c.moveTo(cx - w, y); c.quadraticCurveTo(cx, y + 12, cx + w, y); c.quadraticCurveTo(cx + w * .55, y + h * 1.25, cx, y + h * 1.25); c.quadraticCurveTo(cx - w * .55, y + h * 1.25, cx - w, y); c.closePath(); }; boca();
      c.fillStyle = '#7a2329'; c.fill(); c.save(); c.clip();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx, y - 4, w * .95, h * .95, 0, 0, TAU); c.fill();
      c.restore(); boca();
      c.strokeStyle = p.boca; c.lineWidth = f ? 8 : 4; c.lineJoin = 'round'; c.stroke();
    } else {
      const w = f ? 50 : 44, y = 374;
      if (f) {
        c.fillStyle = p.boca; c.beginPath();
        c.moveTo(cx - w, y - 5); c.quadraticCurveTo(cx - 16, y - 15, cx, y - 7); c.quadraticCurveTo(cx + 16, y - 15, cx + w, y - 5);
        c.quadraticCurveTo(cx, y + 36, cx - w, y - 5); c.fill();
        c.strokeStyle = 'rgba(110,20,35,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - w, y - 5); c.quadraticCurveTo(cx, y + 11, cx + w, y - 5); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.4)'; el(cx + 6, y + 9, 11, 3.5); c.fill();
      } else {
        c.fillStyle = p.boca; c.beginPath(); c.moveTo(cx - w, y - 2); c.quadraticCurveTo(cx, y + 6, cx + w, y - 2); c.quadraticCurveTo(cx, y + 30, cx - w, y - 2); c.fill();
        c.strokeStyle = 'rgba(60,20,15,.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(cx - w - 4, y - 4); c.quadraticCurveTo(cx, y + 10, cx + w + 4, y - 4); c.stroke();
      }
    }
    // bigode
    if (!f) {
      c.fillStyle = id === 'gomes' ? '#21150f' : id === 'diego' ? '#120c0a' : '#2b1a11';
      const y = 344, g = id === 'gomes' ? 1.2 : 1;
      c.beginPath(); c.moveTo(cx, y - 7);
      c.bezierCurveTo(cx + 26, y - 18 * g, cx + 56, y - 4, cx + 62 * g, y + 24); c.quadraticCurveTo(cx + 34, y + 12, cx, y + 11);
      c.quadraticCurveTo(cx - 34, y + 12, cx - 62 * g, y + 24); c.bezierCurveTo(cx - 56, y - 4, cx - 26, y - 18 * g, cx, y - 7); c.fill();
    }
  });
}

function criaPessoa(p) {
  const g = new T.Group(), alto = new T.Group(), corpo = new T.Group(), cabeca = new T.Group();
  alto.position.y = .2; g.add(alto); alto.add(corpo); corpo.scale.set(.94, 1, .94); cabeca.scale.setScalar(.8); corpo.add(cabeca);
  const R = .56, id = p.id, pele = C(p.pele), c0 = C(p.cabelo[0]), c1 = C(p.cabelo[1]);
  cabeca.position.y = 1.47;
  const H = [];
  const peleSombra = (x, y) => mixC(pele, C('#a34a38'), .16 * ss(.1, -.55, y));
  H.push(P(esf(R, 36, 28), peleSombra, 0, 0, 0, { s: [1, .97, .95] }));
  H.push(P(esf(.05), mixC(pele, C('#d0604a'), .12).getStyle(), 0, -.09, R * .965, { s: [1.05, .8, .95] }), P(mecha([[0, .07, R * .9], [0, -.02, R * .955], [0, -.09, R * .985]], .022, .042, 10, 10), p.pele));
  const Kb = [], longa = ['dunia', 'keila', 'andressa', 'aime', 'amanda'].includes(id);
  if (!longa) for (const s of [-1, 1]) H.push(P(esf(.12), p.pele, s * R * .99, -.05, 0, { s: [.55, 1, .8] }));

  // ── cabelo ──
  const linha = (frente, lado, nuca) => az => { const a = Math.abs(az); return lerp(lerp(frente(az), lado, ss(.7, 1.12, a)), nuca, ss(1.35, 1.85, a)); };
  const corCab = (x, y, z) => mixC(c0, c1, .25 + .35 * Math.sin(Math.atan2(x, z) * 13 + y * 5) * .5 + .15 * ss(.2, .6, y));
  const faz = (ln, vol) => casca(R, (az, el, x, y, z) => { const k = ss(-.02, .13, el - ln(az)); return lerp(-.07, vol(az, el, x, y, z), k); });
  if (id === 'cunha') {
    const ln = linha(az => .66 - .06 * az, -.1, -.45);
    Kb.push(P(faz(ln, (az, el, x, y, z) => .06 + .13 * ss(.35, 1, el) + .06 * ss(.2, .8, z) * ss(.5, .9, el) + .018 * Math.sin(x * 26 + z * 6)), corCab));
    for (let i = 0; i < 6; i++) { const x = -.3 + i * .12; Kb.push(P(mecha([[x - .02, .4, .41], [x + .03, .53 + .03 * Math.sin(i), .45], [x + .16, .63, .3], [x + .26, .6, .02], [x + .24, .5, -.2]], .085, .05), corCab)); }
  }
  if (id === 'gomes') {
    const ln = linha(az => .74 + .1 * Math.cos(az * 5), -.05, -.42);
    const lado = mixC(c0, pele, .42);
    const corG = (x, y, z) => mixC(lado, corCab(x, y, z), ss(.27, .42, y));
    Kb.push(P(faz(ln, (az, el, x) => .012 + .12 * ss(.5, .85, el) + .014 * Math.sin(x * 30) * ss(.6, .9, el)), corG));
    for (let i = 0; i < 6; i++) { const x = -.27 + i * .108; Kb.push(P(mecha([[x, .43, .37], [x * 1.0, .56, .32], [x * .95, .62, .05], [x * .85, .52, -.3]], .07, .05), corCab)); }
  }
  if (id === 'diego') {
    H.push(P(casca(R, (az, el) => lerp(-.05, .006, ss(0, .1, el - linha(() => .72, -.05, -.45)(az)))), mixC(pele, C('#1a100c'), .22).getStyle(), 0, 0, 0, { s: [1, .97, .95] }));
  }
  if (id === 'cunha' || id === 'diego') {
    // volume da barba no queixo
    const cb = id === 'diego' ? '#120c0a' : '#2b1a11', e = id === 'diego' ? .05 : .026;
    Kb.push(P(casca(R, (az, el) => { const a = Math.abs(az); return lerp(-.07, e, ss(0, .12, -.72 + .5 * ss(.5, 1.15, a) - el) * (1 - ss(1.35, 1.55, a))); }), cb, 0, 0, 0, { s: [1, .97, .95] }));
  }
  if (longa) {
    const cfg = {
      keila: { part: -.12, onda: .035, L: .62, n: 15, r: .125 },
      dunia: { part: .28, onda: .015, L: 1.0, n: 13, r: .15 },
      andressa: { part: -.3, onda: .075, L: 1.02, n: 13, r: .16 },
      aime: { part: -.2, onda: .06, L: .74, n: 15, r: .145 },
      amanda: { part: .1, onda: .035, L: .78, n: 13, r: .15 }
    }[id];
    const ln = linha(az => .3 + .5 * Math.exp(-(((az - cfg.part) / .42) ** 2)) - .12 * Math.abs(az - cfg.part), -.55, -.9);
    const tinta = (x, y, z) => {
      if (id === 'amanda') return mixC(c0, c1, ss(-.25, .4, x) * .85 + .1 * Math.sin(y * 9));
      if (id === 'andressa') return mixC(c0, c1, ss(.35, -.75, y) * .95 + .12 * Math.sin(x * 14 + z * 9));
      if (id === 'aime') return mixC(c0, c1, ss(.35, 1.05, Math.sin(Math.atan2(x, z) * 8 + 1.2) * .55 + .28 + .42 * ss(.25, -.45, y)) * .85);
      return mixC(c0, c1, .25 + .4 * ss(.1, -.7, y) + .15 * Math.sin(x * 14 + z * 9));
    };
    Kb.push(P(faz(ln, (az, el) => .085 + .03 * ss(.3, 1.2, el) - .035 * Math.exp(-(((az - cfg.part) / .09) ** 2)) * ss(.3, .7, el) + .008 * Math.sin(az * 18)), tinta));
    for (let i = 0; i < cfg.n; i++) {
      const az = lerp(1.0, TAU - 1.0, i / (cfg.n - 1)), sx = Math.sin(az), cz = Math.cos(az);
      const w = cfg.onda, k = i * 1.7, frente = i === 0 || i === cfg.n - 1, perto = frente || i === 1 || i === cfg.n - 2;
      const pz = frente ? .3 : perto ? .1 : 0, L = cfg.L * (frente ? .92 : 1);
      let lado = 1; if (id === 'keila') lado = .82 + .3 * Math.abs(Math.sin(i * 2.3));
      const pts = [[sx * .36, .4, cz * .36], [sx * .5, .22, cz * .48], [sx * .565, .02, cz * .55]];
      for (let j = 1; j <= 5; j++) {
        const t = j / 5, o = Math.sin(t * 8 + k) * w;
        pts.push([sx * lerp(.6, .5, t) + o, .02 - (L * lado) * t, cz * lerp(.57, .44, t) + pz * ss(0, .6, t) + Math.cos(t * 8 + k) * w * .6]);
      }
      Kb.push(P(mecha(pts, cfg.r, .035, 20, 8, 1.2), tinta));
    }
    if (id === 'amanda') Kb.push(P(mecha([[.06, .56, .2], [-.18, .44, .46], [-.42, .2, .43], [-.55, -.08, .28]], .1, .04), tinta), P(mecha([[.08, .56, .2], [.3, .42, .43], [.47, .17, .4], [.56, -.1, .26]], .1, .04), tinta));
    if (id === 'aime') for (const s of [-1, 1]) Kb.push(P(mecha([[-.08 + s * .03, .55, .24], [s * .2, .47, .47], [s * .4, .22, .47], [s * .53, -.08, .31]], .085, .03), tinta), P(mecha([[-.08 + s * .05, .54, .3], [s * .13, .42, .5], [s * .27, .23, .53], [s * .37, .08, .5]], .05, .015), tinta));
    if (id === 'keila') for (const s of [-1, 1]) Kb.push(P(mecha([[-.05 + s * .03, .56, .22], [s * .2, .5, .44], [s * .43, .22, .44], [s * .555, -.12, .27]], .1, .035), tinta));
  }
  if (id === 'andressa') { H.push(P(esf(.05), '#ffffff', -.6, -.06, .24), P(cap(.024, .1), '#ffffff', -.6, -.14, .27, { rx: -.2 })); }
  if (id === 'keila') for (const s of [-1, 1]) H.push(P(tor(.075, .012, 8, 22), '#c9ccd4', s * .56, -.27, .2, { ry: .5 * s }));
  cabeca.add(malha(H, MAT.pele)); if (Kb.length) cabeca.add(malha(Kb, MAT.cabelo));
  if (id === 'aime') { // óculos no alto da cabeça
    const f = []; for (const s of [-1, 1]) { f.push(P(tor(.13, .013, 8, 26), '#3b2a33', s * .165, .63, .43, { rx: -.8, ry: s * .2, s: [1.12, .9, 1] }), P(mecha([[s * .31, .61, .41], [s * .56, .45, .15], [s * .67, .22, -.08]], .013, .011, 12, 6), '#3b2a33')); const l = new T.Mesh(new T.CircleGeometry(.125, 24), new T.MeshStandardMaterial({ color: '#7b2f4b', transparent: true, opacity: .6, roughness: .08, metalness: .3 })); l.position.set(s * .165, .63, .43); l.rotation.set(-.8, s * .2, 0, 'YXZ'); l.scale.set(1.12, .9, 1); cabeca.add(l); }
    f.push(P(cap(.012, .06), '#3b2a33', 0, .65, .45, { rz: PI / 2 })); cabeca.add(malha(f, matBrilho));
  }

  // rosto
  const pg = new T.SphereGeometry(R * 1.008, 36, 30, PI / 2 - 1.1, 2.2, .75, 1.7);
  const tA = pintaRosto(p, false), tF = pintaRosto(p, true);
  const mr = new T.MeshStandardMaterial({ map: tA, transparent: true, roughness: .5, envMapIntensity: .32, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const rosto = new T.Mesh(pg, mr); rosto.scale.set(1, .97, .95); rosto.renderOrder = 2; cabeca.add(rosto);
  // óculos do Diego
  if (id === 'diego') {
    const f = [];
    for (const s of [-1, 1]) {
      const sh = new T.Shape(), w = .165, h = .12, r = .045;
      const q = (o, w, h, r) => { o.moveTo(-w + r, -h); o.lineTo(w - r, -h); o.quadraticCurveTo(w, -h, w, -h + r); o.lineTo(w, h - r); o.quadraticCurveTo(w, h, w - r, h); o.lineTo(-w + r, h); o.quadraticCurveTo(-w, h, -w, h - r); o.lineTo(-w, -h + r); o.quadraticCurveTo(-w, -h, -w + r, -h); };
      q(sh, w, h, r); const b = new T.Path(); q(b, w - .028, h - .028, r * .7); sh.holes.push(b);
      f.push(P(new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false, curveSegments: 6 }), '#111318', s * .195, -.015, .555, { ry: s * .27 }));
      f.push(P(rbox(.03, .035, .55, .012), '#111318', s * .475, .02, .27, { ry: -s * .4 }));
      const l = new T.Mesh(new T.PlaneGeometry(.27, .18), new T.MeshBasicMaterial({ map: texto2d(64, 48, c => { const g = c.createLinearGradient(0, 0, 64, 48); g.addColorStop(0, 'rgba(90,170,255,.62)'); g.addColorStop(.35, 'rgba(60,140,255,.12)'); g.addColorStop(1, 'rgba(60,140,255,.05)'); c.fillStyle = g; c.fillRect(0, 0, 64, 48); }), transparent: true, depthWrite: false }));
      l.position.set(s * .2, -.015, .572); l.rotation.y = s * .27; l.renderOrder = 3; cabeca.add(l);
    }
    f.push(P(rbox(.08, .03, .03, .012), '#111318', 0, .01, .585));
    cabeca.add(malha(f, matBrilho));
  }

  // ── corpo ──
  const roupa = { dunia: '#1b1a20', keila: '#868a93', andressa: '#ff5f73', gomes: '#20386f', cunha: '#f7f7fa', diego: '#f4f3ef', aime: '#1a191e', amanda: '#e48aa2' }[id];
  const calca = { dunia: '#3a3550', keila: '#2d3038', andressa: '#33549c', gomes: '#182950', cunha: '#2c3e63', diego: '#35507c', aime: '#3d5a94', amanda: '#4a4f7a' }[id];
  const B = [P(cap(.3, .26), roupa, 0, .74, 0, { s: [1.02, 1, .84] }), P(esf(.3), calca, 0, .52, 0, { s: [1, .7, .84] }), P(cil(.13, .15, .2), p.pele, 0, 1.06, 0)];
  if (id === 'keila') B.push(P(esf(.17), '#f3ebdf', 0, .93, .09, { s: [.9, .7, 1] }));
  if (id === 'aime') B.push(P(mecha([[-.27, .99, .04], [-.12, .93, .25], [.08, .74, .275], [.27, .52, .2]], .045, .045, 18, 8, 1), '#cdb79c'), P(rbox(.05, .022, .01, .004), '#ffffff', -.14, .82, .262));
  if (id === 'gomes') {
    const cam = '#ffffff', lap = '#182c5a';
    B.push(P(esf(.2), cam, 0, .84, .115, { s: [.72, 1.25, .8] }));
    for (const s of [-1, 1]) B.push(P(rbox(.08, .36, .05, .024), lap, s * .125, .85, .238, { rz: s * -.28, rx: -.1, ry: s * .3 }));
    B.push(P(esf(.022), '#0f1c3c', 0, .6, .27));
  }
  if (id === 'cunha') { for (const s of [-1, 1]) B.push(P(rbox(.13, .1, .05, .02), '#ffffff', s * .1, .99, .23, { rz: s * .5, rx: -.3 })); for (let i = 0; i < 3; i++) B.push(P(esf(.017), '#c3c8d4', 0, .88 - i * .12, .264)); }
  if (id === 'dunia') for (let i = 0; i < 3; i++) B.push(P(esf(.026), '#f0bd45', .2 + i * .045, 1.0 - i * .035, .15 - i * .02));
  if (id === 'dunia') { B.push(P(tor(.13, .009, 6, 24), '#f0bd45', 0, .98, .16, { rx: -.55 })); B.push(P(esf(.03), '#c0283c', 0, .87, .275)); }
  if (id === 'gomes') { const t = '#2a3a44'; for (let i = 0; i < 4; i++) B.push(P(esf(.02), t, .12 + (i % 2) * .02, 1.0 + i * .028, .07 - i * .02)); }
  corpo.add(malha(B, MAT.tecido));
  // cachecol
  const cc = id === 'amanda' ? '#f4f1ea' : id === 'keila' ? '#33353d' : p.cor, cs = mixC(C(cc), C('#000'), .14).getStyle(), Q = [];
  const baixo = id === 'gomes' || id === 'dunia' || id === 'aime';
  Q.push(P(tor(baixo ? .27 : .23, baixo ? .075 : .1, 10, 26), (x, y, z) => C(Math.sin(Math.atan2(y, x) * 9) > .5 ? cs : cc), 0, baixo ? .985 : 1.02, -.005, { rx: PI / 2 + .1, s: [1, .95, 1] }));
  if (id === 'amanda' || id === 'keila') Q.push(P(tor(.25, .08, 10, 26), cs, 0, .94, .02, { rx: PI / 2 + .3 }));
  corpo.add(malha(Q, MAT.tecido));
  const ponta = new T.Group(); ponta.position.set(-.17, .98, .22);
  ponta.add(malha([P(rbox(.15, .4, .055, .025), (x, y) => C(y < -.11 && y > -.16 ? '#ffffff' : cc), 0, -.2, 0)], MAT.tecido)); ponta.rotation.x = -.12; corpo.add(ponta);
  // braços e pernas
  const memb = (x, y, parts) => { const q = new T.Group(); q.position.set(x, y, 0); q.add(malha(parts, MAT.tecido)); corpo.add(q); return q; };
  const manga = id === 'aime' ? '#1a191e' : roupa;
  const br = s => { const a = [P(cap(.088, .24), manga, 0, -.17, 0), P(esf(.078), p.pele, 0, -.4, 0, { s: [.85, 1.25, 1] })]; return memb(s * .31, .94, a); };
  const bL = br(-1), bR = br(1);
  const bota = id === 'amanda' ? '#7a4a34' : id === 'gomes' || id === 'cunha' ? '#5a3a26' : '#3c2c2c';
  const pe = s => { const q = new T.Group(); q.position.set(s * .135, .7, 0); q.scale.set(.92, 1.38, .92); q.add(malha([P(cap(.115, .16), calca, 0, -.17, 0), P(rbox(.21, .16, .34, .07), bota, 0, -.425, .05), P(tor(.115, .035, 8, 18), '#f6f1ea', 0, -.29, 0, { rx: PI / 2 })], MAT.tecido)); g.add(q); return q; };
  const pL = pe(-1), pR = pe(1);
  let fase = Math.random() * 9, pisca = 1 + Math.random() * 3, acena = 0;
  return {
    g, cabeca, p, pL, pR,
    acena(s = 2) { acena = s; },
    abraca(dt, lado) { // abraço de lado, os dois olhando para a câmera: lado 1 = à esquerda, -1 = à direita
      pisca -= dt; if (pisca < 0) { mr.map = mr.map === tA ? tF : tA; pisca = mr.map === tF ? .14 : 2.2; } fase += dt; const k = Math.min(1, dt * 5), v = (o, e, x) => { o.rotation[e] = lerp(o.rotation[e], x, k); }, dentro = lado > 0 ? bR : bL, fora = lado > 0 ? bL : bR;
      v(dentro, 'x', .42); v(dentro, 'z', 1.5 * lado); dentro.scale.y = lerp(dentro.scale.y, 1.35, k);
      if (lado > 0) { v(fora, 'x', -.2); v(fora, 'z', -2.5 + Math.sin(fase * 5) * .22); } else { v(fora, 'x', -1.25); v(fora, 'z', -.95); fora.scale.y = lerp(fora.scale.y, 1.2, k); }
      v(pL, 'x', 0); v(pR, 'x', 0); corpo.position.y = Math.abs(Math.sin(fase * 1.6)) * .02; corpo.rotation.x = 0; corpo.rotation.z = lerp(corpo.rotation.z, -.07 * lado + Math.sin(fase * 1.6) * .025, k); cabeca.rotation.z = lerp(cabeca.rotation.z, -.17 * lado, k); cabeca.rotation.x = lerp(cabeca.rotation.x, 0, k); ponta.rotation.x = -.1;
    },
    solta() { bL.scale.y = bR.scale.y = 1; cabeca.rotation.set(0, 0, 0); corpo.rotation.z = 0; },
    anima(dt, vel = 0, ar = false, dirigindo = false, festa = false) {
      pisca -= dt; if (pisca < 0) { mr.map = mr.map === tA ? tF : tA; pisca = mr.map === tF ? .13 : 1.6 + Math.random() * 3; }
      acena = Math.max(0, acena - dt);
      const m = clamp(vel / 8, 0, 1.4); fase += dt * (m > .05 ? 6 + 6.5 * m : 1.8);
      const s = Math.sin(fase), k = 14 * dt;
      const vai = (o, e, v) => { o.rotation[e] = lerp(o.rotation[e], v, Math.min(1, k)); };
      if (dirigindo) {
        pL.visible = pR.visible = false; vai(bL, 'x', -1.25); vai(bR, 'x', -1.25); vai(bL, 'z', .2); vai(bR, 'z', -.2); corpo.position.y = 0; corpo.rotation.x = 0;
        ponta.rotation.x = lerp(-.12, -1.2 + s * .2, clamp(vel / 18, 0, 1)); return;
      }
      pL.visible = pR.visible = true;
      if (ar) { vai(pL, 'x', -.7); vai(pR, 'x', .5); vai(bL, 'x', -2.5); vai(bR, 'x', -2.5); vai(bL, 'z', -.4); vai(bR, 'z', .4); }
      else {
        vai(pL, 'x', s * .95 * m); vai(pR, 'x', -s * .95 * m);
        if (festa) { vai(bL, 'x', -2.8); vai(bR, 'x', -2.8); vai(bL, 'z', -.35 + s * .3); vai(bR, 'z', .35 + s * .3); }
        else if (acena > 0) { vai(bL, 'x', 0); vai(bL, 'z', -.12); vai(bR, 'x', -.2); bR.rotation.z = lerp(bR.rotation.z, 2.5 + Math.sin(fase * 5) * .35, Math.min(1, k)); }
        else { vai(bL, 'x', -s * m); vai(bR, 'x', s * m); vai(bL, 'z', -.14 - (m < .05 ? s * .02 : 0)); vai(bR, 'z', .14 + (m < .05 ? s * .02 : 0)); }
      }
      corpo.position.y = m > .05 && !ar ? Math.abs(Math.cos(fase)) * .07 * m : festa ? Math.abs(s) * .12 : Math.sin(fase) * .012;
      corpo.rotation.x = ar ? 0 : m * .13; cabeca.rotation.z = Math.sin(fase * .5) * .035; ponta.rotation.x = -.12 - m * .55 + s * .12 * m;
    }
  };
}

// ───────────── CARRINHO ─────────────
function criaCarro(cor) {
  const g = new T.Group(), casc = new T.Group(); g.add(casc);
  const esc = mixC(C(cor), C('#120820'), .35).getStyle(), claro = mixC(C(cor), C('#ffffff'), .25).getStyle();
  const cr = '#e9edf4', pr = '#20222c';
  casc.add(malha([
    P(rbox(1.9, .52, 3.3, .24), cor, 0, .74, 0), P(rbox(1.7, .34, 1.15, .16), (x, y) => C(y > .05 ? claro : cor), 0, 1.02, 1.0),
    P(rbox(2.06, .2, 3.5, .1), esc, 0, .52, 0), P(rbox(.5, .07, 1.1, .03), '#ffffff', 0, 1.19, 1.0),
    P(rbox(.24, .5, 1.75, .11), cor, .83, 1.06, -.68), P(rbox(.24, .5, 1.75, .11), cor, -.83, 1.06, -.68), P(rbox(1.9, .5, .24, .11), cor, 0, 1.06, -1.52),
    P(rbox(2.1, .26, .3, .12), cr, 0, .56, 1.78), P(rbox(2.1, .26, .3, .12), cr, 0, .56, -1.78),
    P(rbox(1.0, .3, .12, .05), pr, 0, .84, 1.63), ...[-.3, -.1, .1, .3].map(x => P(rbox(.07, .24, .06, .025), cr, x, .84, 1.7)),
    P(rbox(1.5, .08, .1, .035), cr, 0, 1.66, .34), ...[-1, 1].map(s => P(rbox(.09, .62, .1, .035), cr, s * .73, 1.38, .4, { rx: -.2 })),
    P(tor(.2, .04, 8, 20), pr, 0, 1.38, .16, { rx: -.5 }),
    ...[-1, 1].map(s => P(cil(.15, .19, .5, 18), cr, s * .5, .74, -1.92, { rx: PI / 2 })), ...[-1, 1].map(s => P(cil(.11, .11, .52, 14), '#33200a', s * .5, .74, -1.93, { rx: PI / 2 })),
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => P(rbox(.42, .26, 1.02, .12), esc, a * .93, .84, b * 1.12))
  ], MAT.lataria));
  casc.add(malha([
    P(rbox(1.4, .2, 1.0, .09), '#5d3b2a', 0, 1.0, -.3), P(rbox(1.4, .66, .26, .12), '#6d4632', 0, 1.24, -.82, { rx: -.12 }),
    P(tor(.2, .06, 10, 24), '#1d5c38', 0, .86, 1.76), P(rbox(.16, .08, .06, .025), '#b81f30', 0, .7, 1.82), P(tor(.34, .15, 12, 26), '#1d1e24', 0, 1.0, -1.78), P(cil(.2, .2, .16, 18), '#aab0bd', 0, 1.0, -1.8, { rx: PI / 2 }), ...[-1, 1].map(s => P(rbox(.26, .18, .1, .05), '#20222c', s * 1.02, 1.5, .5)),
    // presentinhos na caçamba
    P(rbox(.5, .42, .42, .05), '#e0283c', -.38, 1.24, -1.18, { ry: .2 }), P(rbox(.12, .44, .44, .02), '#ffd45c', -.38, 1.24, -1.18, { ry: .2 }), P(rbox(.42, .34, .4, .05), '#2fae48', .3, 1.2, -1.16, { ry: -.3 }), P(rbox(.1, .36, .42, .02), '#ffffff', .3, 1.2, -1.16, { ry: -.3 })
  ], MAT.tecido));
  const farolM = new T.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffe9a8', emissiveIntensity: .4 });
  const vidro = new T.Mesh(new T.PlaneGeometry(1.4, .55), new T.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false })); vidro.position.set(0, 1.4, .39); vidro.rotation.x = -.2; casc.add(vidro);
  for (const s of [-1, 1]) { const f = new T.Mesh(esf(.19), farolM); f.position.set(s * .68, .92, 1.56); f.scale.z = .6; casc.add(f); }
  const lm = new T.Mesh(junta([-1, 1].map(s => P(rbox(.3, .16, .08, .04), '#ff3348', s * .66, .84, -1.66))), new T.MeshBasicMaterial({ vertexColors: true })); casc.add(lm);
  const rodas = [];
  const rg = junta([P(tor(.33, .18, 12, 26), '#24252d', 0, 0, 0, { ry: PI / 2 }), P(cil(.27, .27, .24, 20), '#f3f5f9', 0, 0, 0, { rz: PI / 2 }), P(cil(.1, .1, .3, 12), cor, 0, 0, 0, { rz: PI / 2 }), ...[...Array(5)].map((_, i) => { const a = i / 5 * TAU; return P(cil(.045, .045, .28, 8), '#9aa3b5', 0, Math.sin(a) * .18, Math.cos(a) * .18, { rz: PI / 2 }); })]);
  for (const [x, z] of [[-.96, 1.12], [.96, 1.12], [-.96, -1.12], [.96, -1.12]]) {
    const e = new T.Group(), r = new T.Mesh(rg, matFosco); r.castShadow = true; e.position.set(x, .5, z); e.add(r); g.add(e); rodas.push({ e, r });
  }
  const fogo = [-1, 1].map(s => { const f = new T.Mesh(new T.ConeGeometry(.17, 1.5, 14, 1, true).translate(0, .75, 0), new T.MeshBasicMaterial({ color: '#7fe3ff', transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); f.position.set(s * .5, .74, -2.12); f.rotation.x = -PI / 2; f.visible = false; casc.add(f); return f; });
  const banco = new T.Group(); banco.position.set(0, .52, -.28); casc.add(banco);
  return { g, casc, rodas, fogo, banco, farolM, cor, x: 0, z: 0, y: 0, vy: 0, yaw: 0, vx: 0, vz: 0, esterco: 0, chao: true, gira: 0 };
}

// ───────────── PINGUIM ─────────────
function criaPinguim(cor) {
  const g = new T.Group(), c = new T.Group(); g.add(c); const a = '#1b2233';
  c.add(malha([P(esf(1, 30, 24), (x, y, z) => mixC(C('#1b2233'), C('#f6f4ee'), ss(.05, .3, z - Math.abs(x) * .25) * ss(.98, .8, y)), 0, .66, 0, { s: [.4, .62, .37] }), P(esf(.27, 26, 20), a, 0, 1.33, .02, { s: [.95, 1, 1.05] }),
    ...[-1, 1].flatMap(s => [P(esf(.1, 16, 12), '#f3b43c', s * .19, 1.24, .05, { s: [.55, 1.3, 1] }), P(esf(.032, 12, 10), '#050608', s * .16, 1.39, .2), P(esf(.01), '#ffffff', s * .165, 1.4, .23), P(rbox(.17, .07, .3, .03), '#2a2624', s * .16, .045, .1)]), P(esf(.2, 18, 12), '#f6cf73', 0, 1.06, .2, { s: [1, .5, .6] }),
    P(mecha([[0, 1.35, .24], [0, 1.34, .4], [0, 1.29, .52]], .055, .015, 10, 10), '#23222b'), P(mecha([[0, 1.31, .26], [0, 1.3, .38], [0, 1.27, .47]], .03, .01, 8, 8), '#e0892e')], MAT.pele));
  const W = s => { const q = new T.Group(); q.position.set(s * .37, 1.0, 0); q.add(malha([P(esf(.2), a, 0, -.29, 0, { s: [.26, 1.7, .72] })], MAT.pele)); c.add(q); return q; };
  const l = W(-1), r = W(1); let f = Math.random() * 9;
  return { g, x: 0, z: 0, yaw: 0, vel: 0, presente: null, anima(dt) { f += dt * (3 + this.vel * 2); const m = clamp(this.vel / 4, 0, 1), s = Math.sin(f); c.rotation.z = s * .16 * (m + .15); c.position.y = Math.abs(s) * .1 * m; l.rotation.z = -.25 - m * (.6 + Math.abs(s) * .6); r.rotation.z = .25 + m * (.6 + Math.abs(s) * .6); } };
}
