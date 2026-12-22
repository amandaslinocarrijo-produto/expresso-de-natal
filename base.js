// Ferramentas de modelagem: tudo no jogo é construído por código, sem imagens externas.
const T = THREE;
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
function semente(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const C = h => new T.Color(h);
const mixC = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));

// Uma peça: geometria + cor (hex, ou função da posição) + transformação
function P(g, c, x = 0, y = 0, z = 0, o = {}) {
  const s = o.s || 1, m = new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
    Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
  return { g, c, m };
}
// Junta várias peças numa malha só, com cor por vértice
function junta(parts) {
  const pos = [], nor = [], col = [], idx = [];
  let base = 0;
  const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
  for (const { g, c, m } of parts) {
    const p = g.attributes.position, q = g.attributes.normal;
    nm.getNormalMatrix(m);
    const flip = m.determinant() < 0;
    const fixa = typeof c === 'function' ? null : C(c);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = fixa || c(v.x, v.y, v.z);
      v.applyMatrix4(m);
      n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize();
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(k.r, k.g, k.b);
    }
    const I = g.index ? Array.from(g.index.array) : [...Array(p.count).keys()];
    for (let i = 0; i < I.length; i += 3)
      flip ? idx.push(base + I[i], base + I[i + 2], base + I[i + 1]) : idx.push(base + I[i], base + I[i + 1], base + I[i + 2]);
    base += p.count;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}
const esf = (r = 1, a = 20, b = 14) => new T.SphereGeometry(r, a, b);
const cil = (r1, r2, h, n = 16) => new T.CylinderGeometry(r1, r2, h, n);
const cap = (r, h) => new T.CapsuleGeometry(r, h, 6, 14);
const tor = (R, r, a = 10, b = 28, arc = TAU) => new T.TorusGeometry(R, r, a, b, arc);

// Caixa de cantos bem arredondados: é o que dá a cara de brinquedo
function rbox(w, h, d, r) {
  const g = new T.BoxGeometry(2, 2, 2, 7, 7, 7), p = g.attributes.position, q = g.attributes.normal;
  const tab = a => { const e = r; return [-a, -a + e * .3, -a + e * .65, -a + e, a - e, a - e * .65, a - e * .3, a]; };
  const tx = tab(w / 2), ty = tab(h / 2), tz = tab(d / 2);
  const v = new T.Vector3(), i2 = u => Math.round((u + 1) / 2 * 7);
  for (let i = 0; i < p.count; i++) {
    v.set(tx[i2(p.getX(i))], ty[i2(p.getY(i))], tz[i2(p.getZ(i))]);
    const c = new T.Vector3(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r));
    const n = v.sub(c).normalize();
    q.setXYZ(i, n.x, n.y, n.z);
    p.setXYZ(i, c.x + n.x * r, c.y + n.y * r, c.z + n.z * r);
  }
  return g;
}
// Mecha/tubo que afina
function mecha(pts, r0, r1, n = 14, k = 8, meio = 1.15) {
  const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
  const g = new T.TubeGeometry(cv, n, 1, k, false), p = g.attributes.position, q = g.attributes.normal;
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = cv.getPointAt(t);
    let r = lerp(r0, r1, t) * lerp(1, meio, Math.sin(t * PI));
    if (i === 0 || i === n) r = .001;
    for (let j = 0; j <= k; j++) {
      const a = i * (k + 1) + j;
      p.setXYZ(a, c.x + q.getX(a) * r, c.y + q.getY(a) * r, c.z + q.getZ(a) * r);
    }
  }
  return g;
}
// Casca sobre a cabeça: onde a espessura é negativa ela some dentro da cabeça, e isso desenha a linha do cabelo
function casca(r, fn, a = 56, b = 40) {
  const g = new T.SphereGeometry(1, a, b), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = r + fn(Math.atan2(x, z), Math.asin(clamp(y, -1, 1)), x, y, z);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
function texto2d(w, h, desenha) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenha(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const texBrilho = texto2d(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.65)');
  g.addColorStop(.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});
const matFosco = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: .35 });
const matBrilho = new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .12, envMapIntensity: .9 });
function malha(parts, mat = matFosco, sombra = true) {
  const m = new T.Mesh(junta(parts), mat); m.castShadow = sombra; m.receiveShadow = true; return m;
}
