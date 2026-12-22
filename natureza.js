// ───────────── MATERIAIS, PINHEIROS, MONTANHAS, ANIMAIS E IMAGEM FINAL ─────────────
// Ruído lido de uma textura (bem mais leve que calcular na hora)
const texR = (() => { const n = 256, r = semente(99), a = new Uint8Array(n * n), d = new Uint8Array(n * n * 4); for (let i = 0; i < a.length; i++) a[i] = r() * 256; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k] = a[y * n + x]; d[k + 1] = a[((y + 17) % n) * n + (x + 37) % n]; d[k + 3] = 255; } const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return { value: t }; })();
// Relevo e manchas de neve/terra, prontos numa textura que se repete a cada 6 m (rg = inclinação, b = manchas, a = grão)
const texN = (() => {
  const n = 512, r = semente(31), grade = {}, vn = (x, y, q) => { const g = grade[q] ||= Array.from({ length: q * q }, r), i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), G = (a, b) => g[((b % q + q) % q) * q + (a % q + q) % q]; return lerp(lerp(G(i, j), G(i + 1, j), u), lerp(G(i, j + 1), G(i + 1, j + 1), u), v); };
  const H = new Float32Array(n * n), B = new Float32Array(n * n), A = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, u = x / n, v = y / n; H[k] = vn(u * 8, v * 8, 8) * 1 + vn(u * 26, v * 14, 26) * .32 + vn(u * 90, v * 90, 90) * .09; B[k] = vn(u * 5, v * 5, 5) * .6 + vn(u * 19, v * 19, 19) * .4; A[k] = vn(u * 120, v * 120, 120) * .6 + vn(u * 48, v * 48, 48) * .4; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, o = k * 4, dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dz = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]; d[o] = clamp(128 + dx * 900, 0, 255); d[o + 1] = clamp(128 + dz * 900, 0, 255); d[o + 2] = B[k] * 255; d[o + 3] = A[k] * 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return { value: t };
})();
const RUIDO = `
  uniform sampler2D uR;
  float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
  float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 q=texture2D(uR,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;return mix(q.x,q.y,f.z);}
  vec3 relevoN(vec3 n,vec3 vp,float a){vec3 dx=dFdx(vp),dy=dFdy(vp),r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(a)*r1+dFdy(a)*r2);return normalize(abs(d)*n-g);}`;
// Acrescenta textura procedural a um material: cor(c = cor, p = posição) e alt (altura do relevo)
function comTextura(mat, { alt = '0.', cor = '', mundo = false, brilho = '' }) {
  mat.onBeforeCompile = h => {
    h.uniforms.uR = texR;
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vP=${mundo ? '(modelMatrix*vec4(position,1.)).xyz' : 'position'};`);
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;' + RUIDO)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 p=vP;vec3 c=diffuseColor.rgb;${cor}diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec3 p=vP;float lod=smoothstep(60.,8.,vViewPosition.z);normal=relevoN(normal,-vViewPosition,(${alt})*lod);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{vec3 p=vP;${brilho}}`);
  };
  mat.customProgramCacheKey = () => alt + cor + mundo + brilho; return mat;
}
// Chão: uma ou duas leituras de textura no lugar de sete cálculos de ruído por ponto da tela
function chaoMat(mat, forca, cor, brilho = '') {
  mat.onBeforeCompile = h => {
    h.uniforms.uN = texN; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=(modelMatrix*vec4(position,1.)).xyz;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform sampler2D uN;float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}')
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec4 tn=texture2D(uN,vP.xz*.167),tm=texture2D(uN,vP.zx*.043);{vec3 c=diffuseColor.rgb;${cor}diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec2 g=(tn.rg-.502)*${forca};normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{${brilho}}`);
  };
  mat.customProgramCacheKey = () => 'chao' + forca + cor + brilho; return mat;
}
const novo = (rough, env = .45, o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, envMapIntensity: env, ...o });
const MAT = {
  neve: chaoMat(novo(.82, .3), '1.1', 'c*=mix(vec3(.9,.94,1.),vec3(1.03),tm.b*.6+tn.b*.4);', 'if(vViewPosition.z<26.){float s=step(.9968,h31(floor(vP*19.)+floor(cameraPosition*1.3)));totalEmissiveRadiance+=s*vec3(.55,.62,.75)*smoothstep(26.,4.,vViewPosition.z);}'),
  trilha: chaoMat(novo(.95, .2), '1.3', 'c*=mix(.7,1.2,tn.b*.55+tn.a*.45);c=mix(c,vec3(.86,.91,1.),smoothstep(.53,.64,tm.b*.65+tn.a*.35));'),
  asfalto: chaoMat(novo(.78, .5), '.7', 'c*=mix(.72,1.18,tn.a*.6+tm.b*.4);c=mix(c,vec3(.84,.9,1.),smoothstep(.55,.68,tm.b*.7+tn.b*.3)*.75);'),
  madeira: comTextura(novo(.8, .35), { alt: '(smoothstep(.0,.1,fract(p.y*2.6))*smoothstep(1.,.93,fract(p.y*2.6))*.03+vn(p*vec3(3.,40.,3.))*.006)', cor: 'float t=fract(p.y*2.6);c*=mix(.62,1.,smoothstep(0.,.09,t))*mix(.84,1.08,vn(vec3(p.x*2.5,floor(p.y*2.6)*7.+p.y*22.,p.z*2.5)));' }),
  telha: comTextura(novo(.85, .3), { mundo: true, alt: '(vn(p*2.)*.06+vn(p*11.)*.012)', cor: 'c*=mix(.86,1.05,vn(p*3.));' }),
  tecido: comTextura(novo(.92, .28), { alt: '((sin(p.x*170.+sin(p.y*120.)*1.2)*sin(p.y*150.))*.0011+vn(p*16.)*.005)', cor: 'c*=mix(.84,1.08,vn(p*vec3(38.,46.,38.)))*mix(.94,1.03,vn(p*6.));' }),
  pele: comTextura(novo(.56, .32), { cor: 'c*=mix(.955,1.03,vn(p*9.));' }),
  cabelo: comTextura(novo(.42, .5), { alt: '(vn(vec3(atan(p.x,p.z)*30.,p.y*2.6,1.))*.011+vn(vec3(atan(p.x,p.z)*75.,p.y*5.,4.))*.005)', cor: 'float v=vn(vec3(atan(p.x,p.z)*42.,p.y*2.2,3.));c*=mix(.58,1.34,v);' }),
  pedra: comTextura(novo(.9, .3), { mundo: true, alt: '(vn(p*2.5)*.08+vn(p*9.)*.03)', cor: 'c*=mix(.7,1.12,vn(p*3.)*.6+vn(p*11.)*.4);' }),
  lataria: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, metalness: .35, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.05 })
};

// ── pinheiros feitos de galhos ──
const texGalho = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = semente(21);
  const agulhas = (ax, ay, bx, by, larg, neve) => {
    const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, n = L * 1.5 | 0;
    x.strokeStyle = '#5a4330'; x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
    for (let i = 0; i < n; i++) { const t = i / n, px = lerp(ax, bx, t), py = lerp(ay, by, t), s = i % 2 ? 1 : -1, l = larg * (1 - t * .55) * (.75 + r() * .5), a = .75 + r() * .35, dx = ux * Math.cos(a) - s * uy * Math.sin(a), dy = uy * Math.cos(a) + s * ux * Math.sin(a), v = r(); x.strokeStyle = `hsl(${148 + v * 18},${34 + v * 14}%,${17 + r() * 17}%)`; x.lineWidth = 1.7 + r() * 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + dx * l, py + dy * l); x.stroke(); }
    for (let i = 0; i < L * neve * 1.9; i++) { const t = r(), px = lerp(ax, bx, t) + (r() - .5) * larg * .8, py = lerp(ay, by, t) + (r() - .5) * larg * .8, k = 1 + r() * 2.7; x.fillStyle = `rgba(${236 + r() * 18 | 0},${243 + r() * 10 | 0},255,${.75 + r() * .25})`; x.beginPath(); x.ellipse(px, py, k * 1.3, k * .8, r() * 3, 0, TAU); x.fill(); }
  };
  for (let i = 0; i < 9; i++) { const t = i / 9, y = 470 - t * 400, l = lerp(205, 45, t); for (const s of [-1, 1]) agulhas(256, y, 256 + s * l * .92, y - l * .62, lerp(34, 24, t), .46); }
  agulhas(256, 500, 256, 16, 32, .4);
  x.fillStyle = '#fff'; x.fillRect(0, 496, 16, 16);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
})();
const VIS = { value: 0 };
const matGalho = new T.MeshLambertMaterial({ map: texGalho, vertexColors: true, alphaTest: .32, side: T.DoubleSide });
const matSombra = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // só projeta sombra
const somePerto = h => { h.uniforms.vis = VIS; h.fragmentShader = h.fragmentShader.replace('void main() {', `uniform float vis;
  void main() { if (vis > 0. && vViewPosition.z < vis) { float l = length(vViewPosition.xy) / max(vViewPosition.z, .1) * vis; float k = smoothstep(3.2, 6.2, l) * smoothstep(1.5, 3.5, vViewPosition.z); vec2 q = floor(mod(gl_FragCoord.xy, 4.)); float b = fract(dot(q, vec2(.25, .5)) + floor(q.y * .5) * .125 + floor(q.x * .5) * .0625 + .03); if (k < b) discard; }`).replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
matGalho.onBeforeCompile = somePerto;
const matGalhoLonge = new T.MeshLambertMaterial({ map: texGalho, vertexColors: true, alphaTest: .3, side: T.DoubleSide }); matGalhoLonge.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
function pinheiroGeo(sem, { alt = 6.2, raio = 2.1, passo = .3, base = .95, min = 4, max = 8, tronco = .2, escala = 1 } = {}) {
  const r = semente(sem), pos = [], nor = [], uv = [], col = [], idx = [];
  const poe = (p, n, u, c) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...u); col.push(c.r, c.g, c.b); };
  const tr = new T.CylinderGeometry(tronco * .12, tronco, alt * .97, 9, 6), q = tr.attributes.position; for (let i = 0; i < q.count; i++) poe(new T.Vector3(q.getX(i), q.getY(i) + alt * .485, q.getZ(i)), new T.Vector3().fromBufferAttribute(tr.attributes.normal, i), [.01, .01], mixC(C('#4d3323'), C('#6f4c35'), r())); idx.push(...tr.index.array);
  const V = new T.Vector3();
  for (let y = base; y < alt; y += passo * lerp(1, .62, (y - base) / (alt - base))) {
    const t = (y - base) / (alt - base), n = Math.round(lerp(max, min, t)), L0 = raio * (1 - t) ** .86 + .16 * escala, a0 = r() * 6;
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * TAU + (r() - .5) * .5, L = L0 * (.82 + r() * .34), W = L * .56 + .1 * escala, desce = lerp(.42, -.5, t ** 1.4) + (r() - .5) * .16, sx = Math.sin(a), cz = Math.cos(a), b = pos.length / 3, tom = .75 + r() * .4;
      for (let j = 0; j <= 3; j++) { const u = j / 3, d = u * L, yy = y - Math.sin(desce) * d - .16 * L * u * u + .05 * L * u; for (const s of [-1, 0, 1]) { const la = s * W * lerp(.75, 1, u); V.set(sx * d * Math.cos(desce) + cz * la, yy - Math.abs(s) * W * .24, cz * d * Math.cos(desce) - sx * la); const k = lerp(.36, 1.12, u) * tom; poe(V, new T.Vector3(V.x * .9, .55 * L0 + .35, V.z * .9).normalize(), [(s + 1) / 2, .04 + u * .95], new T.Color(k, k, k)); } }
      for (let j = 0; j < 3; j++) for (let s = 0; s < 2; s++) { const k = b + j * 3 + s; idx.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

// ── cordilheira ──
function cordilheira() {
  const nA = 300, nR = 34, pos = [], col = [], idx = [];
  const f = (x, z) => { let h = 0, a = 1, q = .017; for (let k = 0; k < 5; k++) { const v = 1 - Math.abs(Math.sin(x * q + 1.7 * k + 1.3 * Math.sin(z * q * .8 + k * 2.1)) * Math.cos(z * q * 1.1 - k + 1.1 * Math.sin(x * q * .7 + k))); h += a * v * v; a *= .47; q *= 2.13; } return h / 1.85; };
  for (let j = 0; j <= nR; j++) for (let i = 0; i <= nA; i++) { const a = i / nA * TAU, r = 158 + j / nR * 200, x = Math.sin(a) * r, z = Math.cos(a) * r, k = f(x, z), y = -6 + ss(158, 262, r) * (k ** 1.7 * 128 + 6) * (1 - .35 * ss(300, 360, r)); pos.push(x, y, z); }
  for (let j = 0; j < nR; j++) for (let i = 0; i < nA; i++) { const k = j * (nA + 1) + i; idx.push(k, k + 1, k + nA + 1, k + 1, k + nA + 2, k + nA + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(nA * 3) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const c = mixC(C('#5a6478'), C('#f7faff'), ss(.52, .78, n.getY(i) + .05 * Math.sin(pos[i * 3] * .4))); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return new T.Mesh(g, comTextura(novo(.95, .2), { mundo: true, cor: 'c*=mix(.78,1.1,vn(p*.12)*.6+vn(p*.5)*.4);' }));
}

// ── pelo em camadas ──
const matPelo = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, envMapIntensity: .25 });
matPelo.onBeforeCompile = h => {
  h.uniforms.uR = texR;
  h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute float cam;attribute vec3 p0;varying float vC;varying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=cam;vQ=p0;');
  h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vC;varying vec3 vQ;' + RUIDO).replace('#include <color_fragment>', `#include <color_fragment>
    vec3 f=vQ*vec3(46.,40.,30.);float fio=h31(floor(f));vec3 e=fract(f)-.5;if(vC>.01&&(fio<vC*.96||dot(e,e)>.62*(1.15-vC)))discard;diffuseColor.rgb*=mix(.42,1.16,vC)*mix(.8,1.16,vn(vQ*5.))*mix(.86,1.1,fio);`);
};
function pelo(parts, comp = .09, n = 11) {
  const b = junta(parts), P0 = b.attributes.position, N = b.attributes.normal, K = b.attributes.color, m = P0.count, pos = new Float32Array(m * 3 * (n + 1)), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), p0 = new Float32Array(pos.length), cam = new Float32Array(m * (n + 1)), idx = [];
  for (let k = 0; k <= n; k++) { const t = k / n; for (let i = 0; i < m; i++) { const o = (k * m + i) * 3, q = [P0.getX(i), P0.getY(i), P0.getZ(i)], v = [N.getX(i), N.getY(i), N.getZ(i)]; for (let j = 0; j < 3; j++) { pos[o + j] = q[j] + v[j] * comp * t - (j === 1 ? comp * .55 * t * t : 0) - (j === 2 ? comp * .4 * t * t : 0); nor[o + j] = v[j]; p0[o + j] = q[j]; } col[o] = K.getX(i); col[o + 1] = K.getY(i); col[o + 2] = K.getZ(i); cam[k * m + i] = t; } for (const x of b.index.array) idx.push(x + k * m); }
  const g = new T.BufferGeometry(); for (const [a, d, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['p0', p0, 3], ['cam', cam, 1]]) g.setAttribute(a, new T.BufferAttribute(d, s)); g.setIndex(idx);
  const M = new T.Mesh(g, matPelo); M.castShadow = M.receiveShadow = true; return M;
}
// ── quadrúpedes: um corpo só, medidas diferentes ──
const ESPECIE = {
  urso: { a: '#5b3b26', b: '#8c6243', pata: '#3a251a', w: .66, h: .7, l: 1.12, y: 1.12, perna: .82, r: [.25, .21], cab: [.42, .4, .46], pesc: .5, fx: .72, cy: 1.42, foc: [.2, .17, .34], or: .14, pelo: .13 },
  polar: { a: '#e9e4d6', b: '#fbf8f0', pata: '#d8d1c0', w: .66, h: .7, l: 1.2, y: 1.14, perna: .84, r: [.25, .21], cab: [.38, .36, .46], pesc: .48, fx: .82, cy: 1.46, foc: [.18, .16, .36], or: .12, pelo: .13 },
  raposa: { a: '#c4571f', b: '#f3ece2', pata: '#2a1c18', w: .2, h: .22, l: .46, y: .56, perna: .44, r: [.075, .05], cab: [.18, .16, .2], pesc: .15, fx: .4, cy: .82, foc: [.075, .065, .19], or: .16, ponta: 1, pelo: .055, cauda: 1 },
  rena: { a: '#7a5a42', b: '#cdbda9', pata: '#33261e', w: .37, h: .43, l: .86, y: 1.3, perna: 1.08, r: [.13, .06], cab: [.19, .2, .29], pesc: .25, fx: .78, cy: 1.98, foc: [.12, .115, .27], or: .15, ponta: .7, pelo: .06, galhada: 1 },
  coelho: { a: '#e6e2dc', b: '#ffffff', pata: '#dcd7cf', w: .16, h: .18, l: .25, y: .24, perna: .15, r: [.07, .06], cab: [.13, .13, .15], pesc: .1, fx: .2, cy: .42, foc: [.06, .055, .08], or: .07, orelhao: 1, pelo: .04 }
};
function criaBicho(tipo) {
  const e = ESPECIE[tipo], g = new T.Group(), corpo = new T.Group(), cab = new T.Group(); g.add(corpo); corpo.add(cab);
  const A = C(e.a), B = C(e.b), pt = (x, y) => mixC(B, A, ss(-.75, .1, y));
  const F = [P(esf(1, 30, 22), pt, 0, e.y, 0, { s: [e.w, e.h, e.l] }), P(esf(1, 24, 18), pt, 0, e.y + e.h * .1, e.l * .52, { s: [e.w * 1.04, e.h * 1.06, e.l * .52] }), P(esf(1, 24, 18), pt, 0, e.y, -e.l * .52, { s: [e.w * 1.05, e.h * 1.02, e.l * .5] })];
  const zc = e.l + e.fx * .42; F.push(P(mecha([[0, e.y + e.h * .15, e.l * .55], [0, lerp(e.y + e.h * .2, e.cy, .5), e.l * .92], [0, e.cy, zc]], e.pesc * 1.35, e.pesc * .8, 12, 16, 1.05), e.galhada ? e.b : pt));
  if (e.cauda) F.push(P(mecha([[0, e.y + .05, -e.l * .85], [0, e.y - .04, -e.l * 1.4], [0, e.y - .16, -e.l * 1.95], [0, e.y - .1, -e.l * 2.4]], .07, .06, 16, 12, 2.1), (x, y, z) => mixC(A, B, ss(-e.l * 2, -e.l * 2.2, z)))); else F.push(P(esf(e.w * .3, 14, 10), e.galhada || e.orelhao ? '#ffffff' : e.a, 0, e.y + e.h * .35, -e.l * 1.04));
  corpo.add(pelo(F, e.pelo));
  cab.position.set(0, e.cy, zc); const [cx, cy, cz] = e.cab, [fx, fy, fz] = e.foc;
  const H = [P(esf(1, 24, 18), tipo === 'raposa' ? (x, y) => mixC(B, A, ss(-.5, -.2, y)) : e.a, 0, 0, 0, { s: e.cab }), P(esf(1, 20, 14), tipo === 'urso' ? '#a67c58' : tipo === 'raposa' ? (x, y) => mixC(B, A, ss(-.1, .3, y)) : e.b, 0, -cy * .3, cz * .72, { s: [fx, fy, fz] })];
  for (const s of [-1, 1]) {
    if (e.ponta) H.push(P(new T.ConeGeometry(e.or * .5, e.or * (tipo === 'raposa' ? 1.35 : 1.7), 12), tipo === 'raposa' ? (x, y) => C(y > .03 ? '#241815' : e.a) : e.a, s * cx * .62, cy * 1.12, -cz * .2, { rz: s * (tipo === 'rena' ? -1.15 : -.25), s: [1, 1, .5] }));
    else if (e.orelhao) H.push(P(cap(.035, .2), e.a, s * .055, .22, -.03, { rz: s * -.12, rx: -.2, s: [1, 1, .6] }));
    else H.push(P(esf(e.or, 14, 10), e.a, s * cx * .72, cy * .82, -cz * .15, { s: [1, 1, .55] }));
  }
  cab.add(pelo(H, e.pelo * .55, 8));
  const D = [P(esf(fx * .42, 14, 10), '#120d0c', 0, -cy * .18, cz * .72 + fz * .96, { s: [1.15, .85, .8] })];
  for (const s of [-1, 1]) { const t = Math.max(.024, cx * .13); D.push(P(esf(t, 14, 10), '#0f0a08', s * cx * .52, cy * .22, cz * .82), P(esf(t * .3, 8, 6), '#ffffff', s * cx * .52 + t * .35, cy * .22 + t * .4, cz * .82 + t * .82)); }
  if (e.galhada) for (const s of [-1, 1]) { const o = '#9b7b58'; D.push(P(mecha([[s * .07, .16, -.05], [s * .3, .42, -.22], [s * .46, .8, -.14], [s * .4, 1.12, .1]], .034, .014, 18, 7), o), P(mecha([[s * .3, .42, -.22], [s * .28, .56, .02], [s * .24, .66, .16]], .024, .01, 10, 6), o), P(mecha([[s * .44, .72, -.16], [s * .62, .92, -.18], [s * .66, 1.08, -.1]], .022, .009, 10, 6), o), P(mecha([[s * .12, .24, -.08], [s * .13, .36, .12], [s * .09, .4, .26]], .022, .01, 10, 6), o)); }
  cab.add(malha(D, MAT.pele));
  const per = []; for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const q = new T.Group(); q.position.set(sx * e.w * .66, e.perna, sz * e.l * .66); const L = e.perna; q.add(pelo([P(mecha([[0, L * .25, 0], [0, -L * .2, sz * .02], [0, -L * .6, -.02], [0, -L * .94, .01]], e.r[0], e.r[1], 12, 12, 1.05), (x, y) => mixC(C(e.pata), A, ss(-L * .75, -L * .35, y)))], e.pelo * .5, 7), malha([P(rbox(e.r[1] * 2.3, e.r[1] * 1.1, e.r[1] * 3, e.r[1] * .5), e.pata, 0, -L + e.r[1] * .5, e.r[1] * .5)])); g.add(q); per.push(q); }
  let f = Math.random() * 9, dorme = 0;
  return { g, corpo, cab, tipo, x: 0, y: 0, z: 0, yaw: 0, vel: 0, vx: 0, vz: 0, anima(dt, o = {}) {
    dorme = damp(dorme, o.dorme ? 1 : 0, 3, dt); const pulo = tipo === 'coelho'; f += dt * (1.4 + this.vel * (pulo ? 2.6 : 2.2 / e.perna * .8)); const m = clamp(this.vel / (2.5 * e.perna + .6), 0, 1), s = Math.sin(f), c = Math.cos(f);
    per.forEach((p, i) => { const k = pulo ? (i < 2 ? s : -s) : (i === 0 || i === 3) ? s : -s; p.rotation.x = k * .62 * m * (1 - dorme) + dorme * (i < 2 ? -1.45 : 1.45); p.position.y = e.perna * (1 - dorme * .72); });
    corpo.position.y = -dorme * e.perna * .74 + (pulo ? Math.abs(s) * .28 * m : Math.abs(c) * .05 * m * e.perna) + Math.sin(f * .7) * .012 * (1 + dorme); corpo.rotation.x = c * .035 * m;
    cab.rotation.x = lerp(o.come ? .95 + Math.sin(f * 1.6) * .08 : Math.sin(f * .4) * .06, .35, dorme); cab.rotation.y = (1 - dorme) * Math.sin(f * .23) * .35 * (1 - m); cab.position.y = e.cy - (o.come ? e.perna * .5 : 0);
  } };
}
function criaFoca() {
  const g = new T.Group(), m = malha([P(esf(.62, 26, 20), (x, y, z) => mixC(C('#7c8794'), C('#c9d0d6'), ss(-.1, .5, z)), 0, 0, 0, { s: [.85, 1.3, .85] }), P(esf(.4, 24, 18), '#8b96a3', 0, .85, .12), P(esf(.2, 16, 12), '#cfd5da', 0, .76, .42, { s: [1.15, .8, .9] }), P(esf(.07), '#17130f', 0, .84, .6), ...[-1, 1].map(s => P(esf(.075), '#0f0b0a', s * .2, .97, .4))], MAT.lataria); g.add(m); return g;
}

// ── bolha de proteção ──
function criaBolha() {
  const u = { t: { value: 0 }, f: { value: 0 } };
  const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec3 n,v,o;void main(){o=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec3 n,v,o;uniform float t,f;void main(){float k=pow(1.-abs(dot(n,v)),2.4);float w=.5+.5*sin(o.y*9.-t*3.+sin(o.x*6.+t)*1.3);vec3 c=mix(vec3(.35,.8,1.),vec3(.95,.75,1.),.5+.5*sin(o.y*4.+o.x*3.+t));float e=pow(max(dot(n,normalize(vec3(-.4,.7,.6))),0.),60.);gl_FragColor=vec4(c*(1.+k*1.4)+e*2.,(k*.85+.07+w*.05+e)*f);}` }));
  m.visible = false; m.renderOrder = 9; m.u = u; return m;
}

// ── imagem final: brilho das luzes e contraste de cinema ──
function criaCinema(R) {
  const op = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, a = new T.WebGLRenderTarget(4, 4, { ...op, samples: 4 }), b = new T.WebGLRenderTarget(4, 4, op), c = new T.WebGLRenderTarget(4, 4, op), d = new T.WebGLRenderTarget(4, 4, op), e = new T.WebGLRenderTarget(4, 4, op);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  const claro = M('uniform sampler2D t;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.35,2.4,l),1.);}', { t: { value: null } });
  const borra = M('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.23).rgb+texture2D(t,u-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new T.Vector2() } });
  const fim = M(`uniform sampler2D t,b,b2;uniform float noite;vec3 F(vec3 x){return clamp((x*(2.35*x+.05))/(x*(2.2*x+.55)+.13),0.,1.);}
    void main(){vec3 c=texture2D(t,u).rgb+texture2D(b,u).rgb*.4+texture2D(b2,u).rgb*.5;c*=mix(.66,1.12,noite);c=mix(c,c*c*1.25,.22*(1.-noite));c=F(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.1);c=mix(c,c*vec3(1.03,1.,.96)+vec3(0.,.002,.012),.8);vec2 q=u-.5;c*=1.-dot(q,q)*.42;gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`, { t: { value: a.texture }, b: { value: c.texture }, b2: { value: e.texture }, noite: { value: 0 } });
  const passa = (m, alvo) => { q.material = m; R.setRenderTarget(alvo); R.render(sc, cam); };
  let W = 4, H = 4;
  return { liga: true, amostras(n) { if (a.samples !== n) { a.samples = n; a.dispose(); } }, noite: fim.uniforms.noite, tamanho(w, h) { W = w; H = h; a.setSize(w, h); for (const r of [b, c]) r.setSize(w >> 2, h >> 2); for (const r of [d, e]) r.setSize(w >> 4 || 1, h >> 4 || 1); }, render(cena, camera) {
    R.setRenderTarget(a); R.render(cena, camera); const s = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    if (this.liga) { claro.uniforms.t.value = a.texture; passa(claro, b); for (let i = 0; i < 2; i++) { borra.uniforms.t.value = b.texture; borra.uniforms.d.value.set(4 / W * (i + 1), 0); passa(borra, c); borra.uniforms.t.value = c.texture; borra.uniforms.d.value.set(0, 4 / H * (i + 1)); passa(borra, b); } borra.uniforms.t.value = b.texture; borra.uniforms.d.value.set(0, 0); passa(borra, c); borra.uniforms.d.value.set(16 / W, 0); borra.uniforms.t.value = c.texture; passa(borra, d); borra.uniforms.d.value.set(0, 16 / H); borra.uniforms.t.value = d.texture; passa(borra, e); borra.uniforms.d.value.set(28 / W, 0); borra.uniforms.t.value = e.texture; passa(borra, d); borra.uniforms.d.value.set(0, 28 / H); borra.uniforms.t.value = d.texture; passa(borra, e); }
    passa(fim, null); R.shadowMap.autoUpdate = s; } };
}
