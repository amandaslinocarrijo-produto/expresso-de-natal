// ───────────── JORNADA ───────────── (as mensagens ficam em mensagens.js)
const CARTAS = [[3.4, 53, -.5], [-20, -8, .9], [-41, -9.5, .6], [42.5, 14, -.8], [106, 47, -2], [9, -41.5, -.6], [68, -115.5, 0], [-37, 63, -1.2]]; // x, z, direção
const FASES = [
  { nome: 'Floresta', alvo: 10, dica: 'Siga a trilha e junte 10 presentes', conta: 'presentes na floresta' },
  { nome: 'Lago Congelado', alvo: 7, dica: 'Chegue perto de cada pinguim com presente: ele entrega para você', conta: 'presentes dos pinguins' },
  { nome: 'Estrada da Serra', alvo: 14, dica: 'De carrinho, passe pelos 14 arcos. Sem pressa, não tem tempo contado', conta: 'arcos' }
];

{
const $ = i => document.getElementById(i), q = s => document.querySelector(s);
const cv = $('cv'), R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
// Qualidade: começa conforme o aparelho e desce sozinha até ficar fluida [nitidez, suavização, sombra a cada N quadros, brilho]
const NIVEIS = [[1.5, 4, 2, 1], [1.25, 2, 2, 1], [1, 2, 3, 1], [1, 0, 3, 1], [.8, 0, 4, 0], [.62, 0, 0, 0]];
let nivel = matchMedia('(pointer:coarse)').matches ? 2 : 1; try { nivel = clamp(Math.max(nivel, (+localStorage.getItem('nivel2') || 0) - 1), 0, 5); } catch { }
let dpr = 1;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .2, 900);
{ // reflexos suaves para carro, bolas e gelo
  const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.75,.8,.95),vec3(.22,.5,1.),smoothstep(-.05,.6,p.y));c=mix(c,vec3(.8,.85,.95),smoothstep(0.,-.25,p.y));c+=vec3(3.,2.7,2.2)*smoothstep(.93,.97,dot(p,normalize(vec3(.5,.7,.5))));c+=vec3(1.4)*smoothstep(.9,.95,dot(p,normalize(vec3(-.7,.45,.2))));gl_FragColor=vec4(c,1.);}' })));
  cena.environment = new T.PMREMGenerator(R).fromScene(s, .02).texture;
}
const Cine = criaCinema(R);
const M = criaMundo(cena);
const gente = TIME.map(criaPessoa), amanda = criaPessoa(AMANDA), carros = TIME.map(p => criaCarro(p.cor));
for (const o of [...gente, amanda, ...carros]) cena.add(o.g);

// retratos tirados do próprio modelo 3D
const retrato = {};
{ const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 50); s.add(new T.HemisphereLight('#fff', '#ffd9d0', 1.5)); const d = new T.DirectionalLight('#fff3df', 2.2); d.position.set(2, 3, 5); s.add(d); s.environment = cena.environment; R.setPixelRatio(1); R.setSize(360, 360, false);
  for (const o of [...gente, amanda]) { s.add(o.g); o.g.position.set(0, 0, 0); o.g.rotation.y = .22; c.position.set(0, 1.7, 3.5); c.lookAt(0, 1.52, 0); R.setClearColor(o === amanda ? '#ff9db4' : o.p.cor); R.render(s, c); retrato[o.p.id] = cv.toDataURL('image/png'); cena.add(o.g); }
  cena.add(amanda.g); }
for (const i of document.querySelectorAll('#fala img,#carta img,#fim img')) i.src = retrato.amanda;

// ───────────── ESTADO ─────────────
let estado = 'titulo', quem = 0, eu, meu, carro = null, tempo = 0, hora = .1, fase = 0, etapa = 'coleta', pegos = 0, total = 0, golos = 0, camYaw = PI, camInc = .3, arrasto = 0, pausa = false, corrida = null, tJogo = 0, livre = false, congela = 0, turbo = 1, avisoDe = '';
const J = { x: 0, z: 66, y: 0, vy: 0, vx: 0, vz: 0, yaw: PI, chao: true, tonto: 0, queda: 0 };
const Esc = { t: 0, rec: 0, dur: 5, espera: 8, usou: false }, bolha = criaBolha(); cena.add(bolha);
const ent = { x: 0, y: 0, pulo: false, turbo: false };
const cartas = CARTAS.map(c => Object.assign(M.poeCarta(c[0], c[1], c[2]), { i: CARTAS.indexOf(c) }));
const Obj = criaObjetos(cena, M); // objetos que quebram: precisa vir depois das caixas de correio
// Animais: cada um tem o seu lugar e o seu motivo
const lista = (tipo, l) => l.map(([x, z]) => { const b = criaBicho(tipo); Object.assign(b, { x, z, cx: x, cz: z, ax: x, az: z, est: 'calmo', t: 0, medo: 0 }); cena.add(b.g); return b; });
const ursos = lista('urso', [[-94, 7], [-69, -31]]), raposa = lista('raposa', [[-88, 24]])[0], renas = lista('rena', [[13, 55], [18, 50], [-15, 40]]), coelhos = lista('coelho', [[-54, 6], [-72, 18], [-30, 12], [24, 46], [12, -36], [-58, -24]]);
const travessia = [.33, .64].map((t, i) => { const p = estrada.getPointAt(t), d = estrada.getTangentAt(t), b = lista('rena', [[p.x, p.z]])[0]; Object.assign(b, { px: p.x, pz: p.z, nx: d.z, nz: -d.x, fase: i * 2.4 }); return b; });
const focas = BURACOS.slice(0, 4).map(([x, z], i) => { const g = criaFoca(); cena.add(g); return { g, x, z, i }; });
const zonas = ursos.map(u => { const m = new T.Mesh(new T.RingGeometry(8.7, 9, 72).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })), q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, relevo(u.cx + q.getX(i), u.cz + q.getZ(i)) + .1); m.position.set(u.cx, 0, u.cz); cena.add(m); return m; });
const sinal = (() => { const mk = (s, cor) => texto2d(128, 128, c => { c.font = '110px "Lilita One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 20; c.lineJoin = 'round'; c.strokeStyle = '#23182b'; c.strokeText(s, 64, 68); c.fillStyle = cor; c.fillText(s, 64, 68); }); const t = { z: mk('z', '#cfe6ff'), '?': mk('?', '#ffd447'), '!': mk('!', '#ff5a3d') }; return b => { b.sin = new T.Sprite(new T.SpriteMaterial({ map: t.z, transparent: true, depthWrite: false })); cena.add(b.sin); b.diz = k => { b.sin.visible = !!k; if (k) b.sin.material.map = t[k]; }; }; })(); [...ursos, raposa].forEach(sinal);
const fachoG = new T.CylinderGeometry(.35, .6, 9, 16, 1, true).translate(0, 4.5, 0), matFacho = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, map: texto2d(4, 64, c => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(1, 'rgba(255,205,90,.5)'); c.fillStyle = g; c.fillRect(0, 0, 4, 64); }) });
const pings = [...Array(7)].map((_, i) => { const p = criaPinguim(), a = i / 7 * TAU; Object.assign(p, { x: LAG.x + Math.cos(a) * 19, z: LAG.z + Math.sin(a) * 19, ax: LAG.x, az: LAG.z }); const g = criaPresente(...[['#b3202f', '#e8c56a'], ['#1f4f9c', '#e9edf5'], ['#1f7a44', '#e8c56a']][i % 3], .5); g.g.position.y = 1.62; p.g.add(g.g); p.caixa = g.g; p.luz = new T.Mesh(fachoG, matFacho); p.luz.position.y = 2; p.aro = new T.Mesh(new T.RingGeometry(3.1, 3.4, 56).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffd447', transparent: true, depthWrite: false })); p.aro.position.y = .05; p.luz.visible = p.aro.visible = false; p.g.add(p.luz, p.aro); cena.add(p.g); return p; });
const CORP = [['#b3202f', '#e8c56a'], ['#1f4f9c', '#e9edf5'], ['#1f7a44', '#e8c56a'], ['#d8d2c6', '#b3202f'], ['#5b2f86', '#e8c56a']];
const SPOT = [[-52, -3], [-64, -15], [-65, -34], [-74, -27], [-101, -21], [-98, 11], [-91, 2], [-80, 25], [-61, 15], [-73, 3]];
const caixas = SPOT.map(([x, z], i) => { const p = criaPresente(...CORP[i % 5], .8), b = new T.Mesh(new T.CylinderGeometry(.5, .8, 9, 18, 1, true).translate(0, 4.5, 0), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, map: texto2d(4, 64, c => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(1, 'rgba(255,205,90,.42)'); c.fillStyle = g; c.fillRect(0, 0, 4, 64); }) })); const g = new T.Group(); g.add(p.g, b); g.position.set(x, relevo(x, z), z); cena.add(g); return { x, z, g, p: p.g, ativo: true, y: 0, vx: 0, vz: 0, vy: 0 }; });
const voando = []; // presentes a caminho da árvore
const seta = malha([P(new T.ConeGeometry(.42, .85, 4).rotateY(PI / 4), '#ffc42e', 0, 0, 1.15, { rx: PI / 2, s: [1, 1, .55] }), P(rbox(.34, .2, .8, .08), '#ffc42e', 0, 0, .45)], new T.MeshStandardMaterial({ vertexColors: true, emissive: '#ff9d00', emissiveIntensity: .5, roughness: .3 })); cena.add(seta);
const farol = new T.SpotLight('#fff0c4', 0, 42, .55, .6, 1.2); cena.add(farol, farol.target);
const alvoCarro = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, map: texto2d(256, 256, c => { c.fillStyle = '#ffc42e'; c.strokeStyle = '#5b3200'; c.lineWidth = 16; c.lineJoin = 'round'; c.beginPath(); c.moveTo(128, 236); c.lineTo(60, 150); c.lineTo(100, 150); c.lineTo(100, 30); c.lineTo(156, 30); c.lineTo(156, 150); c.lineTo(196, 150); c.closePath(); c.stroke(); c.fill(); }) })); alvoCarro.scale.setScalar(1.5); cena.add(alvoCarro);
const etiqueta = p => { const s = new T.Sprite(new T.SpriteMaterial({ map: texto2d(512, 120, c => { c.font = '64px "Lilita One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 18; c.lineJoin = 'round'; c.strokeStyle = '#3b2148'; c.strokeText(p.nome, 256, 62); c.fillStyle = '#fff'; c.fillText(p.nome, 256, 62); }), transparent: true, depthWrite: false })); s.scale.set(2.9, .68, 1); s.position.y = 2.75; s.visible = false; return s; };
let etqs = [];

// ───────────── INTERFACE ─────────────
const telas = ['titulo', 'escolha', 'guia', 'mapa', 'hud', 'abrir', 'carta', 'fim'];
const mostra = (...a) => telas.forEach(t => $(t).hidden = !a.includes(t));
let tFala, tFaixa, tAviso; const filaFala = [];
function fala(msg) { filaFala.push(msg); if (filaFala.length === 1) prosFala(); }
function prosFala() { if (!filaFala.length) return; if ($('faixa').classList.contains('on')) { setTimeout(prosFala, 300); return; } q('#fala p').textContent = filaFala[0]; $('fala').classList.add('on'); clearTimeout(tFala); tFala = setTimeout(() => { $('fala').classList.remove('on'); setTimeout(() => { filaFala.shift(); prosFala(); }, 450); }, 4800); }
function faixa(h, p, s = 3600) { if ($('fala').classList.contains('on')) { clearTimeout(tFala); $('fala').classList.remove('on'); setTimeout(prosFala, 200); } q('#faixa h2').textContent = h; q('#faixa p').textContent = p; $('faixa').classList.add('on'); clearTimeout(tFaixa); tFaixa = setTimeout(() => $('faixa').classList.remove('on'), s); }
function aviso(html, s = 2.6) { $('aviso').innerHTML = html; $('aviso').classList.add('on'); tAviso = tempo + s; }
const mao = () => document.body.classList.contains('mao');
const teclas = () => $('teclas').innerHTML = mao() ? '<span>Bolinha da esquerda: andar e dirigir</span><span>Botões da direita: carrinho, escudo, turbo e pular</span><span>Arraste a tela para olhar em volta</span>' : '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ou setas: andar e dirigir</span><span><kbd>E</kbd> entrar e sair do carrinho</span><span><kbd>Q</kbd> escudo</span><span><kbd>Shift</kbd> correr e turbo</span><span><kbd>Espaço</kbd> pular (segure no ar para dar mortal)</span><span><kbd>M</kbd> mapa</span>';
function objetivo() {
  if (livre) { q('#obj h3').textContent = 'Passeio livre'; q('#obj p').textContent = `Cartas encontradas: ${cartas.filter(c => c.lida).length} de 8. Que tal um gol na neve?`; }
  else { const f = FASES[fase]; q('#obj h3').textContent = etapa === 'carro' ? 'Vila da Largada' : `Fase ${fase + 1}: ${f.nome}`; q('#obj p').textContent = etapa === 'carro' ? 'Primeiro passo: entre no seu carrinho' : etapa === 'entrega' ? 'Siga até a Grande Árvore, no fim da estrada!' : fase === 2 && !carro ? 'Pegue o carrinho e siga até a serra' : fase === 2 && !corrida ? 'Passe pelo primeiro arco para dar a largada' : `${pegos} de ${f.alvo} ${f.conta}`; }
  $('nP').textContent = total; $('nC').textContent = cartas.filter(c => c.lida).length + '/8';
}
$('chips').append(...TIME.map((p, i) => { const b = document.createElement('button'), m = new Image(); m.src = retrato[p.id]; m.alt = p.nome; b.style.setProperty('--c', p.cor); b.append(m); b.onclick = () => { Som.toca('clique'); escolhe(i); }; return b; }));
function escolhe(i) { quem = (i + 7) % 7; const p = TIME[quem]; q('#ficha h3').textContent = p.nome; q('#ficha p').textContent = p.cargo; [...$('chips').children].forEach((b, k) => b.setAttribute('aria-pressed', k === quem)); if (estado === 'escolha') { soUm(); gente[quem].acena(2.2); } }
const PAL = [0, 14.5];
function soUm() { gente.forEach((o, i) => { o.g.visible = i === quem; if (i === quem) { cena.add(o.g); o.g.position.set(PAL[0], .13, PAL[1]); o.g.rotation.set(0, .1, 0); } }); carros.forEach((c, i) => { c.g.visible = i === quem; if (i === quem) { Object.assign(c, { x: 2.7, z: 11.6, y: 0, yaw: .62, vx: 0, vz: 0, vy: 0, chao: true, rx: 0, rz: 0, cap: 0 }); poeCarro(c, 0); } }); amanda.g.visible = false; }
function arrumaVitrine() { gente.forEach(o => o.g.visible = false); amanda.g.visible = false; carros.forEach((c, i) => { c.g.visible = i === 3; if (i === 3) { Object.assign(c, { x: 4.4, z: 33, yaw: .5, vx: 0, vz: 0, vy: 0 }); c.y = chaoEm(c.x, c.z); poeCarro(c, 0); } }); const A = M.arvore; A.luz = A.luzAlvo = 0; }

$('bJogar').onclick = () => { Som.inicia(); Som.toca('clique'); estado = 'escolha'; escolhe(quem); mostra('escolha'); $('bSou').focus({ preventScroll: true }); };
$('bAnt').onclick = () => { Som.toca('clique'); escolhe(quem - 1); }; $('bPro').onclick = () => { Som.toca('clique'); escolhe(quem + 1); };
$('bSou').onclick = () => { Som.toca('fase'); comeca(); teclas(); $('bGuia').textContent = 'Ver o mapa'; mostra('guia'); $('bGuia').focus({ preventScroll: true }); };
$('bGuia').onclick = () => { Som.toca('clique'); if (jaComecou) fecha(); else abreMapa(); };
$('bMapa').onclick = () => { Som.toca('clique'); fecha(); };
let jaComecou = false;
function abreMapa() { pausa = true; $('bMapa').textContent = jaComecou ? 'Voltar ao jogo' : 'Começar a jornada'; mostra('mapa'); desenhaMapa(); $('bMapa').focus({ preventScroll: true }); }
function fecha() { pausa = false; mostra('hud'); cv.focus({ preventScroll: true }); if (!jaComecou) { jaComecou = true; if (etapa === 'carro') { faixa('Vamos lá!', 'Vá até o seu carrinho, logo ali na seta amarela', 4200); Som.toca('fase'); aviso(mao() ? 'Use a bolinha para andar' : 'Ande com <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ou setas', 6); } else anuncia(); } }
const anuncia = () => { const f = FASES[fase]; faixa(`Fase ${fase + 1}: ${f.nome}`, f.dica, 3400); Som.toca('fase'); objetivo(); };
$('bM').onclick = $('mini').onclick = abreMapa;
$('bAj').onclick = () => { pausa = true; teclas(); $('bGuia').textContent = 'Voltar ao jogo'; mostra('guia'); };
$('bSom').onclick = () => { const l = Som.alterna(); q('#bSom .on').toggleAttribute('hidden', !l); q('#bSom .off').toggleAttribute('hidden', l); cv.focus(); };

// ───────────── COMANDOS ─────────────
const tec = {}; const mapaT = { ArrowUp: 'c', KeyW: 'c', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'e', KeyA: 'e', ArrowRight: 'd', KeyD: 'd', ShiftLeft: 't', ShiftRight: 't' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' && !$('fim').hidden) { $('bFecha').onclick(); return; }
  if (estado === 'escolha' && !e.repeat) { if (e.code === 'ArrowLeft') escolhe(quem - 1); if (e.code === 'ArrowRight') escolhe(quem + 1); return; }
  if (estado === 'abrir') { if ((e.code === 'Space' || e.code === 'Enter') && $('carta').hidden && $('fim').hidden && !e.repeat) { e.preventDefault(); abreProximo(); } return; }
  if (estado !== 'jogo') return;
  if ((e.code === 'KeyM' || e.code === 'Escape') && !e.repeat && jaComecou) { if (!$('mapa').hidden || !$('guia').hidden) fecha(); else if (e.code === 'KeyM') abreMapa(); return; }
  if (pausa) return;
  if (mapaT[e.code]) { tec[mapaT[e.code]] = 1; e.preventDefault(); }
  if (e.code === 'Space') { e.preventDefault(); tec.p = 1; if (!e.repeat) ent.pulo = true; }
  if (e.code === 'KeyE' && !e.repeat) usaCarro();
  if (e.code === 'KeyQ' && !e.repeat) usaEscudo();
});
addEventListener('keyup', e => { if (e.code === 'Space') tec.p = 0; if (mapaT[e.code]) tec[mapaT[e.code]] = 0; });
addEventListener('blur', () => { for (const k in tec) tec[k] = 0; });
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('mao');
addEventListener('touchstart', () => { document.body.classList.add('mao'); }, { once: true, passive: true });
let man = null; const mj = $('manche'), bola = q('#manche i'), mv = { x: 0, y: 0 };
const moveM = e => { const r = mj.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 52, y = (e.clientY - r.top - r.height / 2) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } mv.x = x; mv.y = -y; bola.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
mj.onpointerdown = e => { man = e.pointerId; mj.setPointerCapture(man); moveM(e); }; mj.onpointermove = e => { if (e.pointerId === man) moveM(e); }; mj.onpointerup = mj.onpointercancel = () => { man = null; mv.x = mv.y = 0; bola.style.transform = ''; };
let pb = false; $('bPulo').onpointerdown = e => { e.preventDefault(); $('bPulo').setPointerCapture(e.pointerId); pb = true; ent.pulo = true; }; $('bPulo').onpointerup = $('bPulo').onpointercancel = () => pb = false; let tb = false; $('bTurbo').onpointerdown = e => { e.preventDefault(); $('bTurbo').setPointerCapture(e.pointerId); tb = true; }; $('bTurbo').onpointerup = $('bTurbo').onpointercancel = () => tb = false; $('bCarro').onclick = $('agir').onclick = () => { usaCarro(); cv.focus({ preventScroll: true }); }; $('bEsc').onclick = () => { usaEscudo(); cv.focus({ preventScroll: true }); };
let puxa = null, toqueT = 0;
cv.onpointerdown = e => { puxa = [e.clientX, e.clientY, e.pointerId, 0]; toqueT = performance.now(); };
addEventListener('pointermove', e => { if (!puxa || e.pointerId !== puxa[2]) return; const dx = e.clientX - puxa[0], dy = e.clientY - puxa[1]; puxa[0] = e.clientX; puxa[1] = e.clientY; puxa[3] += Math.abs(dx) + Math.abs(dy); if (estado === 'jogo' && !pausa) { camYaw -= dx * .006; camInc = clamp(camInc + dy * .004, .08, 1); arrasto = 1.6; } });
const ray = new T.Raycaster();
addEventListener('pointerup', e => {
  if (!puxa || e.pointerId !== puxa[2]) return; const clicou = puxa[3] < 12; puxa = null; if (!clicou) return;
  ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
  if (estado === 'abrir' && $('carta').hidden && $('fim').hidden) { let m = null, d = 1.5; finais.forEach(f => { if (f.aberto) return; const k = ray.ray.distanceToPoint(f.g.position.clone().setY(f.g.position.y + .7)); if (k < d) { d = k; m = f; } }); if (m) abreCaixa(m); }
});

// ───────────── COMEÇO / REINÍCIO ─────────────
function comeca() {
  estado = 'jogo'; M.arvore.pl.position.set(ARV.x, ARV.y + 6, ARV.z + 9); pausa = true; jaComecou = false; livre = false; eu = gente[quem]; meu = carros[quem]; carro = null; fase = 0; etapa = 'carro'; Obj.reinicia(); Object.assign(Esc, { t: 0, rec: 0, usou: false }); pegos = total = golos = 0; tJogo = 0; corrida = null; turbo = 1; hora = .08;
  amanda.g.visible = true; Object.assign(J, { x: 0, z: 66, y: relevo(0, 66), vx: 0, vz: 0, vy: 0, yaw: PI, tonto: 0, queda: 0 }); camYaw = PI; camInc = .3; cena.add(eu.g); eu.g.rotation.set(0, 0, 0);
  M.arvore.nivel = M.arvore.alvo = .86; M.arvore.luz = M.arvore.luzAlvo = 0; cartas.forEach(c => c.lida = false); caixas.forEach((c, i) => { c.x = SPOT[i][0]; c.z = SPOT[i][1]; c.y = 0; c.ativo = true; c.levada = false; c.vx = c.vz = c.vy = 0; }); raposa.leva = 0; raposa.pres = null; viuUrso = viuRaposa = 0; proxRaposa = 25; sair = false; abrindo = false; dicaP = false; pings.forEach(p => p.tem = true); [...ursos, raposa].forEach(u => { u.x = u.cx; u.z = u.cz; u.est = 'calmo'; u.t = 0; u.alerta = 0; }); M.arcos.forEach(a => a.g.visible = false); finais.forEach(f => cena.remove(f.g)); finais = []; filaFala.length = 0; $('fala').classList.remove('on');
  carros.forEach((c, i) => { c.g.visible = i === quem; Object.assign(c, { x: -.4, z: 57, yaw: PI, vx: 0, vz: 0, vy: 0, chao: true, rx: 0, rz: 0, cap: 0, roll: 0 }); c.y = chaoEm(c.x, c.z); if (i === quem) poeCarro(c, 0); });
  etqs.forEach(s => s.parent?.remove(s)); etqs = []; gente.forEach((o, i) => o.g.visible = i === quem);
  amanda.g.position.set(ARV.x + 4.4, ARV.y + .13, ARV.z + 9.2); amanda.g.rotation.y = .35; const e = etiqueta(AMANDA); amanda.g.add(e); etqs.push(e);
  q('#obj img').src = retrato[eu.p.id]; $('obj').style.setProperty('--c', eu.p.cor); objetivo();
}
$('bDeNovo').onclick = () => { fimAbraco(); arrumaVitrine(); etqs.forEach(s => s.parent?.remove(s)); etqs = []; estado = 'escolha'; livre = false; if (carro) { const c = carro; carro = null; c.farolM.emissiveIntensity = .4; cena.add(eu.g); } bolha.visible = false; Som.motor(0); hora = .2; pausa = false; finais.forEach(f => cena.remove(f.g)); finais = []; escolhe(quem + 1); mostra('escolha'); };
$('bPasseio').onclick = () => { fimAbraco(); Object.assign(J, { x: HUG.x, z: HUG.z, y: chaoEm(HUG.x, HUG.z) }); estado = 'jogo'; livre = true; pausa = false; congela = 0; J.vx = J.vz = 0; objetivo(); mostra('hud'); cv.focus({ preventScroll: true }); aviso('O mundo é todo seu: cartas que faltaram, Morro do Salto e gol na neve.', 6); };

// ───────────── REGRAS ─────────────
const px = () => carro ? carro.x : J.x, pz = () => carro ? carro.z : J.z, py = () => carro ? carro.y : J.y;
let sair = false;
function usaCarro() {
  if (estado !== 'jogo' || pausa || congela > 0) return;
  if (carro) {
    if (carro.cap || !carro.chao) { sair = true; return; } sair = false; const c = carro; carro = null; let x = c.x + Math.cos(c.yaw) * 2, z = c.z - Math.sin(c.yaw) * 2; Object.assign(J, { x, z, y: Math.max(chaoEm(x, z), c.y), vx: c.vx * .25, vz: c.vz * .25, vy: 3, chao: false, yaw: c.yaw, queda: 0 }); c.vx = c.vz = 0; c.farolM.emissiveIntensity = .4; cena.add(eu.g); eu.g.rotation.set(0, 0, 0); Som.toca('pulo'); objetivo(); return;
  }
  const m = meu; if (Math.hypot(m.x - J.x, m.z - J.z) > 5.5 || m.cap) { Object.assign(m, { x: J.x, z: J.z, y: J.y + .4, yaw: J.yaw, vx: 0, vz: 0, vy: 0, chao: false, rx: 0, rz: 0, cap: 0 }); M.faisca(m.x, m.y + 1, m.z, 40, 6, ['#ffffff', '#dfeaff'], 3); }
  J.queda = 0; carro = m; m.banco.add(eu.g); eu.g.position.set(0, -.36, 0); eu.g.rotation.set(0, 0, 0); eu.g.scale.setScalar(1); camYaw = m.yaw; m.farolM.emissiveIntensity = 1.6; Som.toca('turbo');
  if (etapa === 'carro') { etapa = 'coleta'; setTimeout(anuncia, 2600); aviso(mao() ? 'Boa! Bolinha dirige, Turbo acelera.' : 'Boa! <kbd>W</kbd> acelera, <kbd>S</kbd> freia, <kbd>A</kbd><kbd>D</kbd> viram, <kbd>Shift</kbd> é o turbo', 6); }
  objetivo();
}
function usaEscudo() {
  if (estado !== 'jogo' || pausa || congela > 0 || Esc.t > 0) return; if (Esc.rec > 0) { aviso(`Escudo recarregando: ${Math.ceil(Esc.rec)} s`, 1.2); return; }
  Esc.t = Esc.dur; Esc.usou = true; Som.toca('escudo'); aviso('Escudo ligado: nenhum animal encosta em você', 2.2);
}
function ganha(x, y, z, cores) {
  pegos++; if (fase < 2) total++; Som.toca('presente'); M.faisca(x, y, z, 26, 6, cores || ['#ffd84a', '#ffffff', '#ff8a6a'], 4); objetivo(); if (pegos < FASES[fase].alvo) return;
  Som.toca('fase'); if (fase === 2) { etapa = 'entrega'; corrida = null; objetivo(); faixa('Serra concluída!', 'A Grande Árvore está logo à frente', 3400); return; }
  etapa = 'troca'; faixa('Fase concluída!', FASES[fase].nome + ': presentes guardados na mochila', 3200); const f = fase; setTimeout(() => { if (estado !== 'jogo') return; fala(eu.p.frases[f]); fase = f + 1; pegos = 0; etapa = 'coleta'; corrida = null; objetivo(); setTimeout(anuncia, 6200); }, 3400);
}
function entrega() {
  etapa = 'voando'; congela = 4.6; if (carro) Object.assign(carro, { cap: 0, rx: 0, rz: 0, y: chaoEm(carro.x, carro.z), chao: true }); if (carro) carro.vx = carro.vz = 0; J.vx = J.vz = 0;
  for (let i = 0; i < 22; i++) { const p = criaPresente(...CORP[i % 5], .8); p.g.visible = false; cena.add(p.g); voando.push({ g: p.g, t: -i * .13, a: [px(), py() + 2, pz()], b: [ARV.x + Math.sin(i * 2.4) * 2.8, ARV.y + 2.5 + i * .55, ARV.z + Math.cos(i * 2.4) * 2.8 + 1] }); }
  setTimeout(() => { M.arvore.alvo = 1; M.arvore.luzAlvo = 1; Som.toca('fase'); }, 2000); setTimeout(final, 4500);
}

// ───────────── FINAL ─────────────
let abrindo = false, finais = [], tFim = 0, fogT = 0; const _brinde = [];
function final() {
  if (carro) { congela = 0; const c = carro; c.vx = c.vz = c.vy = 0; c.cap = c.rx = c.rz = 0; c.chao = true; usaCarro(); Object.assign(c, { x: ARV.x + 11.5, z: ARV.z + 9, yaw: -.6, y: ARV.y, chao: true }); poeCarro(c, 0); }
  carro = null; sair = false; cena.add(eu.g); eu.g.visible = true; eu.g.scale.setScalar(1);
  Object.assign(J, { x: ARV.x - 1.1, z: ARV.z + 11.2, y: ARV.y, vx: 0, vz: 0, yaw: 0 }); estado = 'final'; tFim = 0; mostra(); M.arvore.pl.position.set(ARV.x, ARV.y + 13, ARV.z + 24); etqs.forEach(e => e.visible = false); bolha.visible = false;
  eu.g.position.set(ARV.x - 1.1, ARV.y + .13, ARV.z + 11.2); eu.g.rotation.set(0, 0, 0); amanda.g.visible = true; amanda.g.position.set(ARV.x + 1.1, ARV.y + .13, ARV.z + 11.2); amanda.g.rotation.y = 0; let k = 0;
  gente.forEach((o, i) => { if (i === quem) return; const a = [-1.05, -.72, -.42, .42, .72, 1.05][k++]; o.g.visible = true; cena.add(o.g); o.g.position.set(ARV.x + Math.sin(a) * 10.6, ARV.y + .13, ARV.z + Math.cos(a) * 9.4); o.g.rotation.set(0, a * .5, 0); });
}
function chegamPresentes() {
  estado = 'abrir'; mostra('abrir'); const tx = [...eu.p.presentes, eu.p.final];
  finais = tx.map((t, i) => { const ouro = i === 6, p = criaPresente(...(ouro ? ['#ffc42e', '#e8263c'] : CORP[i % 5]), ouro ? 1.4 : 1.1); const x = ouro ? 0 : (i - 2.5) * 1.75, z = ouro ? 17 : 14.6; p.g.position.set(ARV.x + x, ARV.y + 14 + i * 2.4, ARV.z + z); p.g.rotation.y = (i % 2 ? 1 : -1) * .16; cena.add(p.g); return { g: p.g, tampa: p.tampa, msg: t, ouro, vy: 0, aberto: false, ta: 0, i, chao: false }; });
  finais.forEach((f, i) => setTimeout(() => { if (f.aberto) return; f.pronto = brindes[f.i](); f.pronto.scale.setScalar(.01); f.pronto.position.set(ARV.x, ARV.y - 3, ARV.z + 12); cena.add(f.pronto); _brinde.push(f.pronto); }, 300 + i * 220));
}
const brindes = [() => criaPinguim().g, () => criaBicho('urso').g, () => criaCarro(eu.p.cor).g, () => criaBicho('raposa').g, () => criaBicho('rena').g, () => criaBicho('polar').g, () => new T.Mesh(M.arvore.estrela.geometry, new T.MeshStandardMaterial({ color: '#ffd447', emissive: '#ffb300', emissiveIntensity: .7 }))];
function abreCaixa(f) {
  if (f.aberto || !f.chao || abrindo) return; if (f.ouro && finais.some(k => !k.aberto && !k.ouro)) { Som.toca('ops'); q('#abrir p').textContent = 'A dourada é a última. Abra as outras primeiro!'; return; }
  f.aberto = true; abrindo = true; Som.toca('abre'); M.faisca(f.g.position.x, ARV.y + 1.4, f.g.position.z, 90, 9, ['#ffd84a', '#ff5265', '#7fe3ff', '#ffffff', '#ff5fb8'], 6, 1.5);
  const b = f.pronto || brindes[f.i](); f.brinde = b; b.visible = true; b.scale.setScalar(.01); f.esc = [.75, .42, .36, .95, .5, .42, .7][f.i]; b.position.copy(f.g.position); if (!f.pronto) { cena.add(b); _brinde.push(b); }
  setTimeout(() => { q('#carta h2').hidden = !f.ouro; q('#carta h2').textContent = `${curto()}, Feliz Natal!`; $('carta').classList.toggle('ouro', f.ouro); q('#carta p').textContent = f.msg; const r = finais.filter(k => !k.aberto).length; $('bCarta').textContent = f.ouro ? 'Continuar' : r === 1 ? 'Abrir o presente dourado' : 'Fechar'; $('bCarta').onclick = () => { Som.toca('clique'); $('carta').hidden = true; abrindo = false; if (f.ouro) abraco(); else if (r === 1) abreCaixa(finais[6]); }; $('carta').hidden = false; $('bCarta').focus({ preventScroll: true }); }, 1150);
}
function abreProximo() { const f = finais.find(k => !k.aberto && k.chao); if (f) abreCaixa(f); }
const HUG = { x: ARV.x, z: ARV.z + 20.5 }; let tHug = 0; const curto = () => ({ gomes: 'Luiz', cunha: 'Cunha' })[eu.p.id] || eu.p.nome;
function abraco() {
  estado = 'abraco'; tHug = 0; mostra(); fogT = 0; Som.toca('fase'); const poe = (o, x, ry) => { o.g.visible = true; cena.add(o.g); o.g.position.set(HUG.x + x, chaoEm(HUG.x + x, HUG.z) + .02, HUG.z); o.g.rotation.set(0, ry, 0); };
  for (const f of finais) if (f.ouro) { f.g.visible = false; if (f.brinde) f.brinde.visible = false; } M.arvore.pl.position.set(HUG.x + 5, ARV.y + 9, HUG.z + 15);
  poe(eu, -.45, .2); poe(amanda, .45, -.2); amanda.oi = 0;
  q('#balao b').textContent = 'Feliz Natal, ' + curto() + '!'; $('balao').hidden = false; $('balao').classList.remove('on'); $('bHug').hidden = true;
  setTimeout(() => { if (estado === 'abraco') { $('balao').classList.add('on'); Som.toca('carta'); } }, 1500); setTimeout(() => { if (estado === 'abraco' && $('fim').hidden) { $('bHug').hidden = false; $('bHug').focus({ preventScroll: true }); } }, 4200);
}
$('bHug').onclick = () => { Som.toca('clique'); $('bHug').hidden = true; $('balao').classList.remove('on'); encerra(); };
$('bFecha').onclick = () => { Som.toca('clique'); $('fim').hidden = true; $('balao').classList.add('on'); $('menuFim').hidden = false; };
$('bPas2').onclick = () => $('bPasseio').onclick(); $('bOut2').onclick = () => $('bDeNovo').onclick();
function fimAbraco() { $('menuFim').hidden = true; eu?.solta(); amanda.solta(); $('balao').hidden = true; $('bHug').hidden = true; amanda.g.position.set(ARV.x + 4.4, ARV.y + .13, ARV.z + 9.2); amanda.g.rotation.set(0, .35, 0); }
function encerra() {
  const min = Math.floor(tJogo / 60), s = Math.floor(tJogo % 60), c = cartas.filter(k => k.lida).length;
  q('#fim p.m').textContent = c === 8 ? 'Você achou todas as cartas e acendeu a árvore inteira. Obrigada por jogar até o fim!' : `A árvore está acesa por sua causa. Ainda há ${8 - c} ${8 - c === 1 ? 'carta minha escondida' : 'cartas minhas escondidas'} pelo caminho.`;
  $('nums').innerHTML = `<div><b>${total}</b>presentes</div><div><b>${c} de 8</b>cartas</div><div><b>${min}:${String(s).padStart(2, '0')}</b>de jornada</div>`; $('fim').hidden = false; $('abrir').hidden = true; $('bDeNovo').focus({ preventScroll: true });
  brindes.length && _brinde.forEach(b => setTimeout(() => cena.remove(b), 60000));
}

// ───────────── FÍSICA ─────────────
function colide(o, r) {
  let bateu = 0; for (const s of SOLIDOS) {
    const arv = o.casc && s.r < 1.3, dx = o.x - s.x, dz = o.z - s.z, m = (arv ? .85 : r) + s.r, d2 = dx * dx + dz * dz; if (d2 >= m * m || d2 < 1e-6 || o.y > relevo(s.x, s.z) + 4) continue;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d; o.x += nx * (m - d); o.z += nz * (m - d); const v = o.vx * nx + o.vz * nz; if (v >= 0) continue;
    if (arv) { // árvore, poste ou caixa: o carrinho raspa, desvia para o lado mais livre e segue
      let tx = -nz, tz = nx, t = o.vx * tx + o.vz * tz; const lado = t < 0 ? -1 : 1; t = Math.max(Math.abs(t), -v * .62) * lado; o.vx = tx * t; o.vz = tz * t; o.x += tx * lado * .12; o.z += tz * lado * .12; if (t * t > 4) o.yaw += angDiff(o.yaw, Math.atan2(o.vx, o.vz)) * .55;
    } else { o.vx -= nx * v * 1.25; o.vz -= nz * v * 1.25; }
    if (-v > bateu) { bateu = -v; o.onde = s; o.nx = nx; o.nz = nz; }
  }
  const l = Math.hypot(o.x, o.z); if (l > LIMITE) { o.x *= LIMITE / l; o.z *= LIMITE / l; }
  return bateu;
}
const noGelo = (x, z) => Math.hypot(x - LAG.x, z - LAG.z) < LAG.r - 1.6;
// tropeço: a pessoa cai sentada, levanta e segue
function tomba(nx, nz, f, msg) { if (J.queda > 0) return; J.queda = 1.25; J.vx = nx * f; J.vz = nz * f; J.vy = 4.2; J.chao = false; Som.toca('ops'); M.faisca(J.x, J.y + 1.8, J.z, 16, 3, ['#ffe48a', '#ffffff'], 2, .8); if (msg) aviso(msg, 2.6); }
let passoP = 0;
function andaPe(dt) {
  J.queda = Math.max(0, J.queda - dt); J.tonto = Math.max(0, J.tonto - dt); const caido = J.queda > 0, mx = caido ? 0 : ent.x, my = caido ? 0 : ent.y, l = Math.min(1, Math.hypot(mx, my)), max = ent.turbo ? 9.8 : 5.6, f = [Math.sin(camYaw), Math.cos(camYaw)]; let tx = 0, tz = 0;
  if (l > .08) { const a = Math.atan2(f[0] * my - f[1] * mx, f[1] * my + f[0] * mx); tx = Math.sin(a) * max * l; tz = Math.cos(a) * max * l; J.yaw += angDiff(J.yaw, a) * Math.min(1, dt * 11); if (arrasto <= 0) camYaw -= mx * dt * 1.5; }
  const gelo = noGelo(J.x, J.z), g = gelo && J.chao ? 1.7 : J.chao ? (caido ? 3 : 10) : 2.5; J.vx = damp(J.vx, tx, g, dt); J.vz = damp(J.vz, tz, g, dt); const v0 = Math.hypot(J.vx, J.vz);
  const ax = J.x, az = J.z; J.x += J.vx * dt; J.z += J.vz * dt; const b = colide(J, .36);
  if (b > 6.8 && !caido) { if (J.onde.arv) { M.sacode(J.onde, -J.nx, -J.nz, 9); tomba(J.nx, J.nz, 4, 'Ops, a árvore não saiu da frente!'); } else tomba(J.nx, J.nz, 4); }
  const h = Obj.bate(J, .42, v0, false); if (h && h.forca > 0) { Som.toca('quebra'); if (v0 > 8.5 && !caido && h.tipo !== 'neve') tomba(-J.vx / (v0 || 1), -J.vz / (v0 || 1), 2); }
  if (gelo && J.chao && !caido && ent.turbo && l > .5 && v0 > 8.6 && Math.random() < dt * .22) tomba(J.vx / v0, J.vz / v0, 7, 'Escorregou! Correr no gelo é arriscado.');
  if (meu !== carro) { const c = meu, dx = J.x - c.x, dz = J.z - c.z, d = Math.hypot(dx, dz); if (d < 1.7 && d > .01 && J.y < c.y + 1.2) { J.x += dx / d * (1.7 - d); J.z += dz / d * (1.7 - d); } }
  let c = chaoEm(J.x, J.z); if (c > J.y + .9 && J.chao) { J.x = ax; J.z = az; J.vx = J.vz = 0; c = chaoEm(ax, az); }
  if (ent.pulo && J.chao && !caido) { J.vy = 8.6; J.chao = false; Som.toca('pulo'); }
  J.vy -= 23 * dt; J.y += J.vy * dt; if (J.y <= c || (J.chao && J.vy <= 0 && J.y - c < .45)) { if (J.vy < -8) M.faisca(J.x, c + .1, J.z, 10, 2.5, ['#e6efff'], 1.5, .5); J.y = c; J.vy = 0; J.chao = true; } else J.chao = false;
  const v = Math.hypot(J.vx, J.vz); if (J.chao && !caido) { passoP += v * dt; if (passoP > .85) { passoP = 0; J.pe = -(J.pe || 1); M.marca(J.x + Math.cos(J.yaw) * .13 * J.pe, J.z - Math.sin(J.yaw) * .13 * J.pe, J.yaw, .3, .52); Som.toca(gelo ? 'gelo' : 'passo'); if (ent.turbo) M.faisca(J.x, J.y + .1, J.z, 3, 1.2, ['#dfe9fb'], 1.6, .4); } }
  eu.g.position.set(J.x, J.y + (naPraca(J.x, J.z) ? .13 : .03), J.z); const k = caido ? Math.sin(clamp((1.25 - J.queda) / .3, 0, 1) * PI / 2) * ss(0, .4, J.queda) : 0; eu.g.rotation.set(-1.35 * k, J.yaw, Math.sin(tempo * 9) * .06 * k, 'YXZ'); eu.anima(dt, caido ? 0 : v, !J.chao || caido);
}
function capota(c, gir, msg) { if (c.cap) return; c.cap = 1; c.capT = 0; c.wz = gir; c.wx = 0; Som.toca('batida'); aviso(msg || 'Capotou! Já já o carrinho desvira.', 2.4); treme = .5; }
let treme = 0, cedo = 0, dicaP = false;
function andaCarro(dt) {
  const c = carro, s = Math.sin(c.yaw), k = Math.cos(c.yaw); let v = c.vx * s + c.vz * k, lat = c.vx * k - c.vz * s; const gelo = noGelo(c.x, c.z), boost = !c.cap && ent.turbo && turbo > .02 && ent.y > -.1;
  turbo = clamp(turbo + (boost ? -.26 : .13) * dt, 0, 1); if (boost && !c.bst) Som.toca('turbo'); c.bst = boost; let giro = 0;
  if (c.cap) { // de cabeça para baixo: desliza, espera e desvira
    c.capT += dt; c.vx *= 1 - 1.5 * dt; c.vz *= 1 - 1.5 * dt; const fim = c.capT > 1.9;
    if (!fim) { c.rz += c.wz * dt; c.wz *= 1 - 1.5 * dt; if (Math.abs(c.wz) < 3.4) { const a = Math.round(c.rz / PI) * PI; const alvo = Math.abs(Math.cos(a)) > .5 && Math.cos(a) < 0 ? a : a + Math.sign(c.wz || 1) * PI; c.rz = damp(c.rz, alvo, 5, dt); } if (c.chao && Math.random() < .5 && Math.hypot(c.vx, c.vz) > 2) M.faisca(c.x, c.y + .2, c.z, 3, 3, ['#ffffff', '#dfe9fb', '#ffd98a'], 2, .5); }
    else { if (!c.volta) { c.volta = 1; c.vy = 6.4; c.chao = false; Som.toca('pulo'); } const a = Math.round((c.rz + Math.sign(c.rz) * .6) / TAU) * TAU; c.rz = damp(c.rz, a, 7, dt); c.rx = damp(c.rx, 0, 7, dt); if (Math.abs(c.rz - a) < .08 && c.chao) { c.cap = 0; c.volta = 0; c.rz = c.rx = 0; } }
  } else if (c.chao) {
    const max = boost ? 27 : 17.5, ac = boost ? 28 : 15; if (ent.y > .05 || boost) { if (v < max) v = Math.min(max, v + ac * Math.max(ent.y, boost ? 1 : 0) * dt); else v = damp(v, max, 1.2, dt); } else if (ent.y < -.05) v = Math.max(-7, v - (v > 0 ? 30 : 13) * dt); else v = damp(v, 0, .7, dt); lat = damp(lat, 0, gelo ? .9 : boost ? 3.4 : 5.6, dt);
    giro = -ent.x * 2.25 * clamp(v / 7, -1, 1) * (1 - .32 * clamp(Math.abs(v) / 27, 0, 1)); c.yaw += giro * dt; const s2 = Math.sin(c.yaw), k2 = Math.cos(c.yaw); c.vx = s2 * v + k * lat; c.vz = k2 * v - s * lat; c.rx = damp(c.rx, 0, 9, dt); c.rz = damp(c.rz, 0, 9, dt);
    if (Math.abs(lat) > 3.5 && !gelo && Math.random() < .6) M.faisca(c.x - s * 1.4, c.y + .2, c.z - k * 1.4, 2, 2.4, ['#e6eefc'], 2, .5);
  } else { // manobras no ar
    if (ent.pulo) c.tq = 1; if (c.tq && ent.segura) { c.rx += (ent.y || (ent.x ? 0 : 1)) * 5.2 * dt; c.rz += ent.x * 5.2 * dt; } else { c.tq = 0; const nv = a => Math.round(a / TAU) * TAU; c.rx = damp(c.rx, nv(c.rx), 5.5, dt); c.rz = damp(c.rz, nv(c.rz), 5.5, dt); c.yaw -= ent.x * .7 * dt; } if (boost) { c.vx += s * 9 * dt; c.vz += k * 9 * dt; } c.ar = (c.ar || 0) + dt; if (Math.abs(c.rx) > TAU * .8 || Math.abs(c.rz) > TAU * .8) c.vira = 1;
  }
  c.esterco = damp(c.esterco, -ent.x * .5, 9, dt); const y0 = c.chao ? chaoEm(c.x, c.z) : 0, ax = c.x, az = c.z, vel = Math.hypot(c.vx, c.vz); c.x += c.vx * dt; c.z += c.vz * dt; const b = colide(c, 1.15), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  if (b > 4) { Som.toca('batida'); treme = Math.min(.6, b * .03); M.faisca(c.x - c.nx, c.y + 1, c.z - c.nz, 18, 5, ['#ffffff', '#dff1ff', '#ffd98a'], 3, .7); if (c.onde.arv) M.sacode(c.onde, -c.nx, -c.nz, b * 1.5); if (b > (c.onde.r < 1.3 ? 24 : 16) && !c.cap) { c.vy = 5.5; c.chao = false; capota(c, (c.nx * fz - c.nz * fx > 0 ? -1 : 1) * 8, c.onde.arv ? 'Batida na árvore! Já já o carrinho desvira.' : ''); } }
  const h = Obj.bate(c, 1.25, vel, true); if (h && h.forca > 0) { Som.toca('quebra'); treme = Math.max(treme, .16); M.faisca(h.x, h.y + .8, h.z, 14, 5, ['#ffffff', '#e2ebfa'], 3, .6); }
  let g = chaoEm(c.x, c.z); if (g > c.y + 1.2 && c.chao) { c.x = ax; c.z = az; c.vx *= -.3; c.vz *= -.3; g = chaoEm(ax, az); }
  if (ent.pulo && c.chao && !c.cap) { c.vy = 8; c.chao = false; Som.toca('pulo'); }
  if (c.chao) { const sub = (g - y0) / dt; c.vy -= 22 * dt; const cai = c.y + c.vy * dt; if (g < cai - .04 && c.vy > 1.5) { c.chao = false; c.ar = 0; c.y = cai; } else if (c.y - g > .7) { c.chao = false; c.ar = 0; } else { c.y = g; c.vy = clamp(sub, -9, 9.5); } }
  else { c.vy -= 19 * dt; c.y += c.vy * dt; if (c.y <= g) { const imp = -c.vy; c.y = g; c.vy = 0; c.chao = true; if (imp > 6) { M.faisca(c.x, g + .3, c.z, 26, 6, ['#ffffff', '#dfe9fb'], 3, .7); treme = Math.max(treme, imp * .018); Som.toca('queda'); }
    if (!c.cap) { const nrm = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; }; c.rx = nrm(c.rx); c.rz = nrm(c.rz); if (Math.abs(c.rx) > 1.35 || Math.abs(c.rz) > 1.35) { capota(c, (Math.sign(c.rz) || 1) * 5.5); c.vy = 3; } else if (c.vira) { turbo = 1; Som.toca('fase'); faixa('Mortal perfeito!', 'Turbo cheio', 1500); } else if (c.ar > 1.15) { turbo = Math.min(1, turbo + .4); faixa('Belo salto!', `${c.ar.toFixed(1).replace('.', ',')} segundos no ar`, 1400); } } c.vira = 0; c.ar = 0; c.tq = 0; } }
  if (arrasto <= 0) camYaw += angDiff(camYaw, c.yaw) * Math.min(1, dt * 3.4); c.roll = damp(c.roll || 0, giro * Math.abs(v) * .008, 5, dt); poeCarro(c, dt, v, boost); eu.anima(dt, Math.abs(v), false, true);
  if (boost && Math.random() < .8) for (const e of [-1, 1]) M.faisca(c.x - fx * 2.6 + fz * e * .5, c.y + .8, c.z - fz * 2.6 - fx * e * .5, 1, 1.2, ['#7fc8ff', '#ffd08a', '#ff9a5a'], .4, .4);
  if (c.chao && !c.cap && Math.abs(v) > 3) { passoP += Math.abs(v) * dt; if (passoP > .9) { passoP = 0; for (const e of [-1, 1]) M.marca(c.x - fx * 1.1 + fz * e * .92, c.z - fz * 1.1 - fx * e * .92, c.yaw, .5, 1.35); } if (Math.abs(v) > 9 && !gelo && Math.random() < .55) M.faisca(c.x - fx * 1.5 + fz * (Math.random() - .5) * 2, c.y + .2, c.z - fz * 1.5, 1, 1.8, ['#dceaff'], 2.2, .45); }
  Som.motor(c.cap ? 0 : Math.abs(v), boost); return v;
}
function poeCarro(c, dt, v = 0, boost = false) {
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw); c.g.position.set(c.x, c.y + (naPraca(c.x, c.z) ? .12 : .05), c.z); let inc = 0, tom = 0;
  if (c.chao) { inc = -Math.atan2(chaoEm(c.x + s * 1.2, c.z + k * 1.2) - chaoEm(c.x - s * 1.2, c.z - k * 1.2), 2.4); tom = Math.atan2(chaoEm(c.x + k, c.z - s) - chaoEm(c.x - k, c.z + s), 2); if (Math.abs(inc) > .7) inc = 0; if (Math.abs(tom) > .6) tom = 0; } else inc = clamp(-c.vy * .035, -.4, .4);
  c.inc = damp(c.inc || 0, inc, 10, dt || 1); c.tom = damp(c.tom || 0, tom, 10, dt || 1); c.g.rotation.set(c.inc, c.yaw, c.tom, 'YXZ'); { const a = c.rx || 0, b = c.rz || 0; if (a || b) { c.g.rotateX(a); c.g.rotateZ(b); const up = Math.cos(a) * Math.cos(b); c.g.position.y += (1 - up) * .82 + Math.abs(Math.sin(b)) * .35 + Math.abs(Math.sin(a)) * .5; } } c.casc.rotation.z = c.roll || 0; c.casc.position.y = Math.sin(tempo * 24) * .008 * (c === carro ? 1 : 0); c.gira += v * dt / .5;
  c.rodas.forEach(({ e, r }, i) => { r.rotation.x = c.gira; if (i < 2) e.rotation.y = c.esterco; }); c.fogo.forEach(f => { f.visible = boost; f.scale.set(1, .75 + Math.random() * .6, 1); });
}
function agua() { Som.toca('agua'); M.faisca(px(), .3, pz(), 60, 6, ['#bfeaff', '#ffffff', '#5fbdf0'], 6); if (carro) { const c = carro; Object.assign(c, { x: 41, z: 17.5, yaw: 1, vx: 0, vz: 0, vy: 0, y: chaoEm(41, 17.5) }); camYaw = 1; } else { Object.assign(J, { x: 41, z: 17.5, vx: 0, vz: 0, vy: 0, yaw: 1, y: chaoEm(41, 17.5) }); camYaw = 1; } aviso('Brrr, água gelada! Contorne os buracos no gelo.', 3.5); }

function regras(dt) {
  const x = px(), z = pz(), y = py(); tJogo += dt;
  // cartas
  for (const c of cartas) if (!c.lida && Math.hypot(c.x - x, c.z - z) < (carro ? 11 : 7)) { c.lida = true; Som.toca('carta'); M.faisca(c.x, relevo(c.x, c.z) + 3.2, c.z, 40, 6, ['#ffd84a', '#ff9db4', '#ffffff'], 3); fala(eu.p.cartas[c.i]); objetivo(); }
  // caixas soltas
  for (const c of caixas) {
    c.g.visible = c.ativo && fase === 0 && !livre; if (!c.ativo) continue; if (c.vy || c.y > 0) { c.vy -= 20 * dt; c.y = Math.max(0, c.y + c.vy * dt); c.x += c.vx * dt; c.z += c.vz * dt; if (c.y === 0) c.vy = c.vx = c.vz = 0; }
    c.g.position.set(c.x, relevo(c.x, c.z) + c.y + .12 + Math.sin(tempo * 2.4 + c.x) * .12, c.z); c.p.rotation.y = tempo * 1.1 + c.x;
    if (fase === 0 && etapa === 'coleta' && !livre && c.y < .2 && Math.hypot(c.x - x, c.z - z) < (carro ? 3.6 : 2.2) && y < relevo(c.x, c.z) + 2.6 && J.queda <= 0) { c.ativo = false; ganha(c.x, relevo(c.x, c.z) + 1, c.z); }
  }
  // garantia: nunca pode faltar presente para terminar a fase
  if (fase === 0 && etapa === 'coleta' && pegos < 10) { const falta = 10 - pegos - caixas.filter(c => c.ativo || c.levada).length; if (falta > 0) caixas.filter(c => !c.ativo && !c.levada).slice(0, falta).forEach((c, i) => Object.assign(c, { ativo: true, x: x + 4 + i, z: z + 4, y: 0, vy: 0 })); }
  // arcos
  if (fase === 2 && !livre && etapa === 'coleta') {
    if (corrida) corrida.t += dt;
    // vale o arco da vez ou um dos dois seguintes: quem pula um arco não precisa voltar
    for (let q = Math.min(13, pegos + 2); q >= pegos; q--) {
      const a = M.arcos[q]; if (Math.hypot(a.x - x, a.z - z) > (a.alto ? 6.5 : 4.6) || Math.abs(a.y - y - 1) > 8 || (!corrida && q)) continue;
      if (!carro) { aviso(mao() ? 'Este arco é para carrinhos. Toque em Chamar.' : 'Este arco é para carrinhos. Aperte <kbd>E</kbd>.'); break; }
      if (!corrida) { corrida = { t: 0 }; faixa('Boa viagem!', 'Siga os arcos dourados até a Grande Árvore', 2200); }
      Som.toca('arco'); turbo = Math.min(1, turbo + .22); while (pegos <= q && etapa === 'coleta') { const b = M.arcos[pegos]; ganha(b.x, b.y, b.z, ['#ffd84a', '#ffffff', '#ff8a3d']); } break;
    }
    M.arcos.forEach((a, i) => { a.g.visible = i >= pegos; const pr = i === pegos; a.m.material.emissiveIntensity = pr ? .55 + .3 * Math.sin(tempo * 7) : 0; a.h.visible = pr; const s = pr ? 1.06 + .04 * Math.sin(tempo * 7) : 1; a.g.scale.setScalar(s); });
  } else M.arcos.forEach(a => a.g.visible = false);
  // entrega
  if (etapa === 'entrega' && !livre && Math.hypot(x - ARV.x, z - ARV.z) < 13.5) entrega();
  if (!livre && etapa !== 'entrega' && etapa !== 'voando' && Math.hypot(x - ARV.x, z - ARV.z) < 17 && !(cedo > tempo)) { cedo = tempo + 14; aviso('Esta é a Grande Árvore, o fim da jornada. Ela acende quando você completar as 3 fases.', 5); }
  if (etapa === 'carro' && x < -30) { etapa = 'coleta'; anuncia(); }
  if (fase === 1 && etapa === 'coleta' && !livre && pegos === 0 && !dicaP && Math.hypot(x - LAG.x, z - LAG.z) < LAG.r + 6) { dicaP = true; aviso('Entre no círculo de um pinguim com presente. Vale a pé ou de carrinho. Ele foge um pouco, cansa e entrega.', 8); }
  // água
  if (noGelo(x, z) && y < GELO + .3) for (const [a, b, r] of BURACOS) if (Math.hypot(a - x, b - z) < r * .8) { agua(); break; }
  // escudo
  Esc.t = Math.max(0, Esc.t - dt); if (Esc.t <= 0 && Esc.rec <= 0 && bolha.visible) { Esc.rec = Esc.espera; Som.toca('ops2'); } else if (Esc.t <= 0) Esc.rec = Math.max(0, Esc.rec - dt);
  bolha.visible = Esc.t > 0; if (bolha.visible) { const k = Math.min(1, (Esc.dur - Esc.t) * 5) * Math.min(1, Esc.t * 3); bolha.scale.setScalar((carro ? 2.75 : 1.55) * (.6 + .4 * k)); bolha.position.set(x, y + (carro ? 1.1 : 1.05), z); bolha.u.t.value = tempo; bolha.u.f.value = k * (Esc.t < 1.2 ? .55 + .45 * Math.sin(tempo * 18) : 1); }
  // bola de neve do gol
  const B = M.bola; { const d = Math.hypot(B.x - x, B.z - z), m = carro ? 3 : 2.1; if (d < m && d > .01 && y < B.y + 2) { const nx = (B.x - x) / d, nz = (B.z - z) / d, vx = carro ? carro.vx : J.vx, vz = carro ? carro.vz : J.vz, f = Math.max(0, (vx - B.vx) * nx + (vz - B.vz) * nz) * 1.35 + 1; B.vx += nx * f; B.vz += nz * f; if (f > 6) { B.vy += f * .28; Som.toca('pulo'); } B.x = x + nx * m; B.z = z + nz * m; } }
};
const move = (b, a, v, dt, vira = 4) => { b.yaw += angDiff(b.yaw, a) * Math.min(1, dt * vira); b.vel = damp(b.vel, v, 3.5, dt); b.vx = Math.sin(b.yaw) * b.vel; b.vz = Math.cos(b.yaw) * b.vel; b.x += b.vx * dt; b.z += b.vz * dt; b.y = relevo(b.x, b.z); colide(b, b.tipo === 'urso' ? .85 : .45); };
const poe = (b, dt, o) => { b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.yaw; const d = 1.1; b.g.rotation.order = 'YXZ'; b.g.rotation.x = -Math.atan2(relevo(b.x + Math.sin(b.yaw) * d, b.z + Math.cos(b.yaw) * d) - relevo(b.x - Math.sin(b.yaw) * d, b.z - Math.cos(b.yaw) * d), 2 * d); b.anima(dt, o); };
function larga(n, x, z) { const f = carro ? 8 : 3.4; const l = caixas.filter(c => !c.ativo && !c.levada).slice(0, n); l.forEach(c => { const w = Math.random() * TAU; Object.assign(c, { ativo: true, x, z, y: 1.2, vy: 8, vx: Math.cos(w) * f, vz: Math.sin(w) * f }); pegos--; total--; }); if (l.length) objetivo(); return l.length; }
let proxRaposa = 25, viuUrso = 0, viuRaposa = 0;
function bichos(dt, x, z, jogando) {
  const andando = Math.hypot(J.vx, J.vz), emF1 = jogando && fase === 0 && etapa === 'coleta' && !livre, protegido = Esc.t > 0, vP = carro ? Math.hypot(carro.vx, carro.vz) : andando;
  // urso: dorme no canto dele. Correr ou chegar de carro perto acorda; andar devagar, não.
  ursos.forEach((u, i) => {
    const d = Math.hypot(x - u.x, z - u.z), dc = Math.hypot(x - u.cx, z - u.cz), dir = Math.atan2(x - u.x, z - u.z); u.t -= dt; zonas[i].material.opacity = damp(zonas[i].material.opacity, jogando && dc < 26 && u.est !== 'volta' ? .55 : 0, 4, dt); zonas[i].material.color.set(u.est === 'segue' ? '#ff4a30' : u.alerta > .02 ? '#ff9a2e' : '#ffd447');
    if (jogando && dc < (carro ? 28 : 17) && !viuUrso) { viuUrso = 1; aviso(carro ? (mao() ? 'Urso dormindo! O motor acorda ele. Toque em Escudo antes de entrar no círculo.' : 'Urso dormindo! O motor acorda ele. Use o escudo com <kbd>Q</kbd> antes de entrar no círculo.') : mao() ? 'Urso dormindo! No círculo, ande sem Correr ou ligue o Escudo.' : 'Urso dormindo! No círculo, ande sem <kbd>Shift</kbd> ou use o escudo com <kbd>Q</kbd>', 6); }
    if (u.est === 'calmo') { const barulho = jogando && !protegido && d < 9 ? (carro ? (vP > 3 ? 1.5 : 0) : vP > 7 ? .95 : d < 2.6 ? .8 : 0) : 0; u.alerta = clamp((u.alerta || 0) + (barulho ? barulho : -.35) * dt, 0, 1); u.vel = damp(u.vel, 0, 5, dt); u.y = relevo(u.x, u.z); u.diz(u.alerta > .05 ? '?' : 'z'); if (u.alerta >= 1) { u.est = 'segue'; u.t = 5; Som.toca('urso'); aviso('O urso acordou! Afaste-se ou ligue o escudo.', 2.6); } poe(u, dt, { dorme: u.alerta < .35 }); }
    else if (u.est === 'segue') { u.diz('!'); if (protegido && d < (carro ? 4.4 : 3.2)) { u.est = 'volta'; u.t = 22; aviso('O escudo segurou. O urso voltou a dormir.', 2.6); } else if (u.t < 0 || dc > 19) { u.est = 'volta'; u.t = 18; } else if (d < (carro ? 2.6 : 1.7) && J.y < u.y + 2) { u.est = 'volta'; u.t = 22; if (carro) { carro.vx *= .2; carro.vz *= .2; Som.toca('batida'); } else { const nx = (x - u.x) / (d || 1), nz = (z - u.z) / (d || 1); tomba(nx, nz, 6); } const n = emF1 ? larga(Math.min(1, pegos), x, z) : 0; aviso(n ? 'Que susto! Um presente caiu ali perto.' : 'Que susto! O urso só queria sossego.', 3); } move(u, dir, carro ? 9.5 : 6.2, dt); poe(u, dt); }
    else { u.diz(null); u.alerta = 0; const h = Math.hypot(u.cx - u.x, u.cz - u.z); if (h > 1) { move(u, Math.atan2(u.cx - u.x, u.cz - u.z), 2.6, dt); poe(u, dt); } else { u.vel = 0; u.y = relevo(u.x, u.z); poe(u, dt, { dorme: true }); if (u.t < 0) u.est = 'calmo'; } }
    u.sin.position.set(u.x + Math.sin(u.yaw) * 1.3, u.y + (u.est === 'segue' ? 3 : 1.9) + Math.sin(tempo * 2) * .1, u.z + Math.cos(u.yaw) * 1.3); u.sin.scale.setScalar(u.est === 'segue' ? 1.1 : .75); if (d > 45) u.sin.visible = false;
  });
  // raposa: só aparece quando a mochila está cheia; pega um presente, foge e larga mais adiante
  { const f = raposa, d = Math.hypot(x - f.x, z - f.z); f.t -= dt; if (emF1) proxRaposa -= dt * (carro ? 2 : 1); f.diz(null);
    if (f.est === 'calmo') { if (Math.hypot(f.ax - f.x, f.az - f.z) < 1.5 || f.t < 0) { const w = Math.random() * TAU; f.ax = f.cx + Math.cos(w) * 9; f.az = f.cz + Math.sin(w) * 9; f.t = 8; } move(f, Math.atan2(f.ax - f.x, f.az - f.z), 1.4, dt); if (emF1 && pegos >= 3 && proxRaposa < 0 && ursos.every(u => u.est !== 'segue')) { f.est = 'espreita'; f.t = 13; if (carro || d > 24) { const w = carro ? carro.yaw + .35 : camYaw + 2.4, q = carro ? 30 : 20; f.x = x + Math.sin(w) * q; f.z = z + Math.cos(w) * q; } if (!viuRaposa) aviso(mao() ? 'Uma raposa está de olho nos seus presentes. Ligue o Escudo!' : 'Uma raposa está de olho nos seus presentes. Escudo no <kbd>Q</kbd>!', 4.5); else aviso('A raposa voltou!', 2); viuRaposa = 1; } }
    else if (f.est === 'espreita') { f.diz('!'); if (protegido && d < (carro ? 5.4 : 3.6)) { f.est = 'foge'; f.leva = 0; f.t = 4; f.fug = Math.atan2(f.x - x, f.z - z); aviso('A raposa desistiu. Boa defesa!', 2.4); } else if (!emF1 || f.t < 0) { f.est = 'foge'; f.leva = 0; f.t = 3; f.fug = Math.atan2(f.x - x, f.z - z); } else if (d < (carro ? 2.8 : 1.3)) { f.leva = Math.min(1, pegos); if (f.leva) { pegos--; total--; objetivo(); f.pres = caixas.find(c => !c.ativo); f.pres.levada = true; } f.est = 'foge'; f.t = 3.4; f.fug = Math.atan2(f.x - x, f.z - z) + (Math.random() - .5); Som.toca('ops'); aviso('A raposa levou um presente! Ela vai largar logo ali.', 3.4); } move(f, Math.atan2(x - f.x, z - f.z), carro ? 10 : 6.6, dt, 6); }
    else { move(f, f.fug, 8.5, dt, 5); if (f.t < 0) { if (f.leva && f.pres) Object.assign(f.pres, { ativo: true, levada: false, x: f.x, z: f.z, y: .6, vy: 3, vx: 0, vz: 0 }); f.leva = 0; f.est = 'calmo'; f.t = 0; f.cx = clamp(f.x, -112, -48); f.cz = clamp(f.z, -44, 30); proxRaposa = 40; } }
    poe(f, dt); f.sin.position.set(f.x, f.y + 1.7, f.z); f.sin.scale.setScalar(.8); }
  // renas e coelhos: vivem a vida deles e saem de perto
  for (const b of [...renas, ...coelhos]) { const c = b.tipo === 'coelho', d = Math.hypot(x - b.x, z - b.z); if (d > 75) { b.g.visible = false; continue; } b.g.visible = true; b.t -= dt; if (estado !== 'titulo' && estado !== 'escolha' && d < (c ? 6 : 5) + vP * .35) { b.medo = 1.6; } b.medo -= dt; if (b.medo > 0) { move(b, Math.atan2(b.x - x, b.z - z) + Math.sin(tempo + b.cx) * .4, c ? 6.5 : 8, dt, 5); b.t = 2; } else { if (b.t < 0) { b.t = 3 + Math.random() * 6; const w = Math.random() * TAU, q = Math.random() * 7; b.ax = b.cx + Math.cos(w) * q; b.az = b.cz + Math.sin(w) * q; } const h = Math.hypot(b.ax - b.x, b.az - b.z); move(b, h > .6 ? Math.atan2(b.ax - b.x, b.az - b.z) : b.yaw, h > .6 ? (c ? 2.2 : 1.3) : 0, dt, 3); } poe(b, dt, { come: b.vel < .25 && Math.sin(tempo * .3 + b.cx) > -.2 }); }
  // renas atravessando a serra: freie ou use o escudo para abrir caminho
  for (const b of travessia) { const d = Math.hypot(x - b.x, z - b.z); if (d > 90 || estado === 'titulo' || estado === 'escolha') { b.g.visible = false; continue; } b.g.visible = true; const u = Math.sin(tempo * .32 + b.fase), dv = Math.cos(tempo * .32 + b.fase), ax = b.x, az = b.z; b.x = b.px + b.nx * u * 9; b.z = b.pz + b.nz * u * 9; b.y = relevo(b.x, b.z); b.vel = Math.abs(dv) * 2.9; b.yaw += angDiff(b.yaw, Math.atan2(b.nx * dv, b.nz * dv)) * Math.min(1, dt * 4); poe(b, dt, { come: Math.abs(dv) < .15 }); if (carro && d < 2.3 && carro.y < b.y + 1.6 && !(b.nao > tempo)) { b.nao = tempo + 2; if (Esc.t > 0) aviso('Escudo ligado: a rena abriu caminho.', 1.8); else { carro.vx *= .25; carro.vz *= .25; Som.toca('ops'); aviso('Renas na pista! Freie ou use o escudo.', 2.6); } } }
  for (const f of focas) { const k = Math.sin(tempo * .5 + f.i * 1.9), d = Math.hypot(x - f.x, z - f.z), h = d < 6 ? 0 : ss(.1, .7, k); f.g.position.set(f.x, GELO - 1.5 + h * 1.35, f.z); f.g.visible = h > .02; f.g.rotation.y = Math.sin(tempo * .4 + f.i) * 1.4 + f.i; }
}
function vida(dt) { // tudo que se mexe mesmo sem o jogador
  const x = px(), z = pz(), jogando = estado === 'jogo' && !pausa;
  const B = M.bola, K = CAMPO, r = 1.7; B.vy -= 20 * dt; B.y += B.vy * dt; if (B.y < r) { B.y = r; B.vy = B.vy < -2 ? -B.vy * .6 : 0; } B.vx *= 1 - .45 * dt; B.vz *= 1 - .45 * dt; B.x += B.vx * dt; B.z += B.vz * dt;
  if (Math.abs(B.z - K.z) > K.d - r) { B.z = K.z + Math.sign(B.z - K.z) * (K.d - r); B.vz *= -.75; } const boca = Math.abs(B.z - K.z) < 3.4 && B.y < 3.6;
  if (Math.abs(B.x - K.x) > K.w - r && !boca) { B.x = K.x + Math.sign(B.x - K.x) * (K.w - r); B.vx *= -.75; }
  if (Math.abs(B.x - K.x) > K.w + .4) { golos++; M.faisca(B.x, 2, B.z, 200, 13, ['#ffd84a', '#ff5265', '#7fe3ff', '#8dff8a', '#ff5fb8'], 8, 1.7); Som.toca('fase'); if (estado === 'jogo') faixa('Goool!', golos === 1 ? 'Primeiro gol na neve' : golos + ' gols na neve', 2600); Object.assign(B, { x: K.x, z: K.z, y: 9, vx: 0, vz: 0, vy: 0 }); }
  const bm = B.m; bm.position.set(B.x, B.y, B.z); const bv = Math.hypot(B.vx, B.vz); if (bv > .05) { bm.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(B.vz / bv, 0, -B.vx / bv), bv * dt / r)); }
  bichos(dt, x, z, jogando);
  // pinguins
  const ALC = carro ? 5 : 3.4;
  for (const p of pings) {
    const dj = Math.hypot(x - p.x, z - p.z), ativo = jogando && fase === 1 && etapa === 'coleta' && !livre && p.tem; p.caixa.visible = p.tem && (fase >= 1 || estado !== 'jogo'); if (fase > 1 || livre) p.caixa.visible = false; let a, v;
    const passeia = () => { if (Math.hypot(p.ax - p.x, p.az - p.z) < 1.5) { const w = Math.random() * TAU, d = Math.sqrt(Math.random()) * 27; p.ax = LAG.x + Math.cos(w) * d; p.az = LAG.z + Math.sin(w) * d; } a = Math.atan2(p.ax - p.x, p.az - p.z); v = 1.6; };
    if (ativo && dj < 11) { p.corre = (p.corre || 0) + dt; if (p.corre < 2.2) { a = Math.atan2(p.x - x, p.z - z) + Math.sin(tempo * 1.7 + p.cx0) * .5; v = 4.4; } else { a = Math.atan2(x - p.x, z - p.z); v = 0; if (p.corre > 9) p.corre = 0; } } // foge um pouco, cansa e espera
    else passeia();
    p.luz.visible = p.aro.visible = ativo; if (ativo) { const k = dj < ALC ? 1 : .5 + .3 * Math.sin(tempo * 4); p.aro.material.opacity = k; p.aro.material.color.set(p.corre > 2.2 ? '#4dff9a' : '#ffd447'); }
    const rx = p.x - LAG.x, rz = p.z - LAG.z, rl = Math.hypot(rx, rz); if (rl > 26) { const w = Math.atan2(-rx, -rz); a += angDiff(a, w) * ss(26, 32, rl) * .85; }
    for (const [bx, bz, br] of BURACOS) { const dx = p.x - bx, dz = p.z - bz, d = Math.hypot(dx, dz); if (d < br + 2) a += angDiff(a, Math.atan2(dx, dz)) * (1 - ss(br, br + 2, d)); }
    if (dj > 16) p.corre = 0;
    p.yaw += angDiff(p.yaw, a) * Math.min(1, dt * 7); p.vel = damp(p.vel, v, 4, dt); p.x += Math.sin(p.yaw) * p.vel * dt; p.z += Math.cos(p.yaw) * p.vel * dt; p.g.position.set(p.x, GELO, p.z); p.g.rotation.y = p.yaw; p.anima(dt);
    if (ativo && dj < ALC && J.queda <= 0) { p.tem = false; const g = criaPresente('#b3202f', '#e8c56a', .55); cena.add(g.g); voando.push({ g: g.g, t: 0, a: [p.x, 1.7, p.z], segue: 1, h: 2.2, e: .55 }); ganha(p.x, 2, p.z); if (pegos < 7) aviso(`O pinguim entregou o presente! ${7 - pegos === 1 ? 'Falta 1' : 'Faltam ' + (7 - pegos)}.`, 2); }
  }
}
pings.forEach((p, i) => { p.cx0 = i * 1.3; p.tem = true; });

// ───────────── MAPAS ─────────────
const W2 = 1100, pm = v => (v + 145) / 290 * W2, fundo = document.createElement('canvas'); fundo.width = fundo.height = W2;
function pintaFundo() {
  const c = fundo.getContext('2d'), r = semente(3), g = c.createRadialGradient(550, 550, 100, 550, 550, 760); g.addColorStop(0, '#fdfeff'); g.addColorStop(.75, '#e3efff'); g.addColorStop(1, '#a9c9f5'); c.fillStyle = g; c.fillRect(0, 0, W2, W2);
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, d = 560 + r() * 50, x = 550 + Math.cos(a) * d, y = 550 + Math.sin(a) * d, s = 50 + r() * 45; c.fillStyle = '#8fb0e6'; c.beginPath(); c.moveTo(x - s, y + s * .7); c.lineTo(x, y - s); c.lineTo(x + s, y + s * .7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * .42, y - s * .28); c.lineTo(x, y - s); c.lineTo(x + s * .42, y - s * .28); c.lineTo(x + s * .12, y - s * .42); c.lineTo(x - s * .1, y - s * .2); c.fill(); }
  const cam2 = (pts, w, cor) => { c.strokeStyle = cor; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](pm(p.x), pm(p.z))); c.stroke(); };
  for (const v of M.CAM) cam2(v.getPoints(60), 13, '#cfa983');
  const est = estrada.getPoints(140); cam2(est, 46, '#fff'); cam2(est, 34, '#8089ab'); c.setLineDash([14, 16]); cam2(est, 4, '#ffe28a'); c.setLineDash([]);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(pm(LAG.x), pm(LAG.z), 150, 0, TAU); c.fill(); c.fillStyle = '#79d0f3'; c.beginPath(); c.arc(pm(LAG.x), pm(LAG.z), 136, 0, TAU); c.fill(); c.fillStyle = '#1d6fb5'; for (const [x, z, a] of BURACOS) { c.beginPath(); c.arc(pm(x), pm(z), a * 4, 0, TAU); c.fill(); }
  c.fillStyle = '#ffd6ee'; c.fillRect(pm(CAMPO.x - 21), pm(CAMPO.z - 13.5), 160, 102); c.strokeStyle = '#ff5fb8'; c.lineWidth = 6; c.strokeRect(pm(CAMPO.x - 21), pm(CAMPO.z - 13.5), 160, 102);
  c.fillStyle = '#efd3ae'; c.beginPath(); c.arc(550, 550, 72, 0, TAU); c.fill();
  for (const [x, z, s] of [...M.arvores].sort((a, b) => a[1] - b[1])) { const X = pm(x), Y = pm(z), k = 13 * s; if (X < 10 || Y < 10 || X > 1090 || Y > 1090) continue; c.fillStyle = '#1b8054'; c.beginPath(); c.moveTo(X, Y - k * 1.7); c.lineTo(X + k * .8, Y + k * .5); c.lineTo(X - k * .8, Y + k * .5); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X, Y - k * 1.7); c.lineTo(X + k * .34, Y - k * .75); c.lineTo(X - k * .34, Y - k * .75); c.fill(); }
  const casas = [['#f2545b', .42], ['#ffc24b', .78], ['#45b8ac', 1.72], ['#ff8fab', 2.18], ['#6c8cf5', 2.66], ['#ffa552', -2.62], ['#8bd06a', -2.14], ['#c58bf2', -1.18], ['#58c4f0', -.34]]; for (const [k, a] of casas) { const X = pm(Math.sin(a) * 32), Y = pm(Math.cos(a) * 32); c.fillStyle = k; c.fillRect(X - 13, Y - 6, 26, 20); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X - 19, Y - 4); c.lineTo(X, Y - 23); c.lineTo(X + 19, Y - 4); c.fill(); c.strokeStyle = '#8a5a78'; c.lineWidth = 2.5; c.stroke(); }
}
const txt = (c, s, x, y, t = 34, cor = '#fff', b = '#3b2148') => { c.font = `${t}px "Lilita One",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = t * .3; c.lineJoin = 'round'; c.strokeStyle = b; c.strokeText(s, x, y); c.fillStyle = cor; c.fillText(s, x, y); };
const imEu = new Image();
function desenhaMapa() {
  const c = $('mapaC').getContext('2d'); c.drawImage(fundo, 0, 0);
  // rota: vila → floresta → lago → serra → árvore
  const linha = l => { c.setLineDash([3, 19]); c.lineCap = 'round'; for (const [w, k] of [[13, '#fff'], [8, '#c8202f']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); l.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](pm(p.x), pm(p.z))); c.stroke(); } c.setLineDash([]); };
  linha(new T.CatmullRomCurve3([[0, 62], [-2, 44], [-18, 20], [-40, 0], [-76, -4], [-60, 26], [-14, 34], [22, 24], [52, 22], [74, 30], [60, 4], [30, -14], [6, -34], [2, -46]].map(p => new T.Vector3(p[0], 0, p[1]))).getPoints(160)); linha([...estrada.getPoints(150), new T.Vector3(ARV.x + 8, 0, ARV.z)]);
  c.fillStyle = '#d9d3cb'; c.beginPath(); c.arc(pm(ARV.x), pm(ARV.z), 58, 0, TAU); c.fill(); for (const r of RAMPAS) { const X = pm(r.x), Y = pm(r.z); c.save(); c.translate(X, Y); c.rotate(PI - r.yaw); c.fillStyle = '#ff7d1a'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -16); c.lineTo(13, 11); c.lineTo(-13, 11); c.closePath(); c.stroke(); c.fill(); c.restore(); }
  { const X = pm(ARV.x), Y = pm(ARV.z) + 8; c.fillStyle = '#5f4028'; c.fillRect(X - 7, Y + 18, 14, 18); [[54, 26, -24], [43, -4, -48], [30, -32, -72]].forEach(([w, b, t]) => { c.fillStyle = '#1d7a4c'; c.beginPath(); c.moveTo(X, Y + t); c.lineTo(X + w, Y + b); c.quadraticCurveTo(X, Y + b + 12, X - w, Y + b); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(X + w, Y + b); c.quadraticCurveTo(X, Y + b + 12, X - w, Y + b); c.stroke(); }); c.fillStyle = '#ffc42e'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - PI / 2, r = i % 2 ? 9 : 21; c.lineTo(X + Math.cos(a) * r, Y - 80 + Math.sin(a) * r); } c.fill(); }
  const rot = [], f = livre ? 3 : fase, selo = (n, x, z, nome, cor, feito) => { const X = pm(x), Y = pm(z); c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y, 35, 0, TAU); c.fill(); c.fillStyle = feito ? '#38b54f' : cor; c.beginPath(); c.arc(X, Y, 28, 0, TAU); c.fill(); if (feito) { c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.moveTo(X - 12, Y); c.lineTo(X - 3, Y + 10); c.lineTo(X + 14, Y - 10); c.stroke(); } else txt(c, n, X, Y + 2, 34, '#fff', '#0000'); rot.push([nome, X, Y + 58, 34]); };
  selo('1', -80, -8, 'Floresta', '#e8263c', f > 0); selo('2', 74, 33, 'Lago Congelado', '#e8263c', f > 1); selo('3', 52, -74, 'Estrada da Serra', '#e8263c', f > 2);
  txt(c, 'Gol de Neve', pm(CAMPO.x), pm(CAMPO.z), 28, '#fff', '#a02b78'); txt(c, 'Morro do Salto', pm(MORRO.x + 4), pm(MORRO.z + 12), 28, '#fff', '#8a4300'); txt(c, 'Vila', 550, 552, 30, '#fff', '#5b4030');
  const bol = (s, x, y, cor) => { c.font = '32px "Lilita One",sans-serif'; const w = c.measureText(s).width + 40; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - w / 2 - 5, y - 31, w + 10, 62, 31); c.fill(); c.fillStyle = cor; c.beginPath(); c.roundRect(x - w / 2, y - 26, w, 52, 26); c.fill(); txt(c, s, x, y + 2, 32, '#fff', '#0000'); };
  
  for (const k of cartas) { const X = pm(k.x), Y = pm(k.z); c.globalAlpha = k.lida ? 1 : .95; c.fillStyle = k.lida ? '#ffc42e' : '#fff'; c.strokeStyle = '#a8620a'; c.lineWidth = 3; c.beginPath(); c.roundRect(X - 15, Y - 11, 30, 22, 4); c.fill(); c.stroke(); if (k.lida) { c.beginPath(); c.moveTo(X - 13, Y - 9); c.lineTo(X, Y + 2); c.lineTo(X + 13, Y - 9); c.stroke(); } else txt(c, '?', X, Y + 1, 20, '#a8620a', '#0000'); c.globalAlpha = 1; }
  rot.forEach(r => txt(c, ...r)); bol('Começo: Vila da Largada', pm(-4), pm(82), '#2f6fd0'); bol('Fim: Grande Árvore', pm(ARV.x + 6), pm(ARV.z + 23), '#c97a08');
  const X = pm(px()), Y = pm(pz()); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 20, Y - 40); c.lineTo(X + 20, Y - 40); c.fill(); c.beginPath(); c.arc(X, Y - 62, 39, 0, TAU); c.fill(); c.save(); c.beginPath(); c.arc(X, Y - 62, 33, 0, TAU); c.fillStyle = eu.p.cor; c.fill(); c.clip(); if (imEu.complete && imEu.naturalWidth) c.drawImage(imEu, X - 34, Y - 96, 68, 68); c.restore();
}
function mini() {
  const c = $('mini').getContext('2d'), z = 1.5; c.save(); c.clearRect(0, 0, 256, 256); c.beginPath(); c.arc(128, 128, 127, 0, TAU); c.clip(); c.fillStyle = '#a9c9f5'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.rotate(camYaw - PI); c.scale(.62 * z, .62 * z); c.drawImage(fundo, -pm(px()), -pm(pz()));
  const pto = (x, y, cor, r) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(pm(x) - pm(px()), pm(y) - pm(pz()), r + 5, 0, TAU); c.fill(); c.fillStyle = cor; c.beginPath(); c.arc(pm(x) - pm(px()), pm(y) - pm(pz()), r, 0, TAU); c.fill(); };
  for (const k of cartas) if (!k.lida) pto(k.x, k.z, '#ffb000', 7); if (!livre) { if (fase === 0 && etapa === 'coleta') caixas.forEach(k => k.ativo && pto(k.x, k.z, '#e8263c', 9)); if (fase === 1 && etapa === 'coleta') pings.forEach(k => k.tem && pto(k.x, k.z, '#e8263c', 9)); } pto(ARV.x, ARV.z, '#1f9a5c', 13); if (meu && meu !== carro) pto(meu.x, meu.z, eu.p.cor, 9); c.restore();
  const a = alvo(); if (a) { const w = Math.atan2(a[0] - px(), a[1] - pz()) - camYaw, d = Math.hypot(a[0] - px(), a[1] - pz()); if (d > 24) { c.save(); c.translate(128, 128); c.rotate(-w); c.fillStyle = '#ffc42e'; c.strokeStyle = '#8d5203'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -122); c.lineTo(17, -94); c.lineTo(-17, -94); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
  c.save(); c.translate(128, 128); c.rotate(camYaw - (carro ? carro.yaw : J.yaw)); c.fillStyle = eu.p.cor; c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -20); c.lineTo(14, 15); c.lineTo(0, 7); c.lineTo(-14, 15); c.closePath(); c.stroke(); c.fill(); c.restore();
}
function alvo() {
  if (livre || !eu) return null; if (etapa === 'carro') return [meu.x, meu.z]; if (etapa === 'entrega') return [ARV.x, ARV.z]; if (etapa !== 'coleta') return null; const x = px(), z = pz(), perto = l => l.reduce((m, k) => { const d = Math.hypot(k.x - x, k.z - z); return d < m[1] ? [k, d] : m; }, [null, 1e9])[0];
  const k = fase === 0 ? perto(caixas.filter(c => c.ativo)) : fase === 1 ? perto(pings.filter(p => p.tem)) : M.arcos[pegos]; return k ? [k.x, k.z] : null;
}

// ───────────── CÂMERA E LAÇO ─────────────
const alvoCam = new T.Vector3(0, 6, 0), posCam = new T.Vector3(0, 6, 34), foco = new T.Vector3(); let fov = 55, W = 0, Hh = 0, tMini = 0, antCam = '';
function qualidade(n) { nivel = clamp(n, 0, 5); const q = NIVEIS[nivel]; dpr = Math.min(devicePixelRatio || 1, q[0]); if (q[0] < 1) dpr = q[0] * Math.min(devicePixelRatio || 1, 1.3); Cine.amostras(q[1]); Cine.liga = !!q[3]; try { localStorage.setItem('nivel2', nivel); } catch { } tamanho(); }
function tamanho() { W = innerWidth; Hh = innerHeight; R.setPixelRatio(dpr); R.setSize(W, Hh, false); cam.aspect = W / Hh; Cine.tamanho(R.domElement.width, R.domElement.height); }
addEventListener('resize', tamanho);
function camera(dt) {
  const ret = W / Hh < .8, a = new T.Vector3(), p = new T.Vector3(); let k = 5, f = ret ? 68 : 55;
  if (estado === 'titulo') { const s = Math.sin(tempo * .13); p.set(-1 + s * 3.2, relevo(0, 45) + 2.3, ret ? 49 : 45.5); a.set(.6 + s * .5, ret ? 5 : 4.3, 22); k = 3; f = ret ? 62 : 50; }
  else if (estado === 'escolha') { p.set(.75, 1.75, PAL[1] + (ret ? 5.6 : 5.4)); a.set(ret ? .15 : .55, ret ? .55 : .62, PAL[1]); k = 5; f = ret ? 52 : 44; }
  else if (estado === 'jogo') { let d = carro ? 9.6 : 7.4; const y = py() + (carro ? 1.7 : 1.75), v = carro ? Math.hypot(carro.vx, carro.vz) : 0; for (let q = 1.5; q < d; q += .5) { const X = px() - Math.sin(camYaw) * Math.cos(camInc) * q, Z = pz() - Math.cos(camYaw) * Math.cos(camInc) * q; if (y + Math.sin(camInc) * q < relevo(X, Z) + 6 && SOLIDOS.some(s => s.r > 2.2 && Math.hypot(s.x - X, s.z - Z) < s.r + .5)) { d = Math.max(2.4, q - .3); break; } }
    M.vis.value = congela > 0 ? 0 : d + .7; let x = px() - Math.sin(camYaw) * Math.cos(camInc) * d, z = pz() - Math.cos(camYaw) * Math.cos(camInc) * d, yy = y + Math.sin(camInc) * d; if (congela > 0) { const dx = px() - ARV.x, dz = pz() - ARV.z, l = Math.hypot(dx, dz) || 1; a.set(ARV.x + dx * .3, ARV.y + 7.5, ARV.z + dz * .3); p.set(ARV.x + dx / l * 27, ARV.y + 7, ARV.z + dz / l * 27); p.y = Math.max(p.y, chaoEm(p.x, p.z) + 2); k = 2; } else { a.set(px() + Math.sin(camYaw) * 2, y + .35, pz() + Math.cos(camYaw) * 2); p.set(x, Math.max(yy, chaoEm(x, z) + 1), z); k = carro ? 9 : 11; } f += clamp((v - 14) * 1.1, 0, 15); arrasto -= dt; if (arrasto <= 0) camInc = damp(camInc, Math.hypot(px() - FLO.x, pz() - FLO.z) < FLO.r ? .5 : .3, 1, dt); }
  else if (estado === 'final') { const t = tFim, g = ss(0, 7, t); p.set(Math.sin(lerp(1.1, 0, g)) * lerp(17, 30, g), lerp(3, 5.5, g), Math.cos(lerp(1.1, 0, g)) * lerp(17, 30, g)); a.set(0, lerp(14, 7.6, g), 0); k = 3; if (ret) p.multiplyScalar(1.2); p.add(ARV); a.add(ARV); }
  else if (estado === 'abraco') { const g = ss(0, 3.5, tHug), y = chaoEm(HUG.x, HUG.z), d = lerp(ret ? 11 : 10, ret ? 6.6 : 5.2, g); p.set(HUG.x + Math.sin(tempo * .3) * .35, y + lerp(3, 1.75, g), HUG.z + d); a.set(HUG.x, y + lerp(3.2, ret ? 1.9 : 1.95, g), HUG.z); k = 4; f = ret ? 52 : 46; }
  else { p.set(Math.sin(tempo * .2) * .8, ret ? 8.4 : 6.2, ret ? 32 : 26.4); a.set(0, ret ? 2.6 : 1.9, 12); k = 2.4; p.add(ARV); a.add(ARV); }
  if (estado !== 'jogo') M.vis.value = 0;
  if (estado !== antCam) { if (estado === 'escolha' || estado === 'final' || (estado === 'jogo' && antCam !== 'abrir')) { posCam.copy(p); alvoCam.copy(a); fov = f; } antCam = estado; }
  posCam.lerp(p, 1 - Math.exp(-k * dt)); alvoCam.lerp(a, 1 - Math.exp(-k * 1.2 * dt)); fov = damp(fov, f, 4, dt); cam.position.copy(posCam); if (treme > 0) { treme = Math.max(0, treme - dt * 1.3); cam.position.x += (Math.random() - .5) * treme * .8; cam.position.y += (Math.random() - .5) * treme * .8; } for (const g of M.portais) g.visible = Math.hypot(cam.position.x - g.position.x, cam.position.z - g.position.z) > 6.5 || cam.position.y < g.position.y + 2.6; cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(alvoCam);
}
function passo(dt) {
  tempo += dt; const jogo = estado === 'jogo';
  if (jogo) {
    ent.x = clamp((tec.d || 0) - (tec.e || 0) + mv.x, -1, 1); ent.y = clamp((tec.c || 0) - (tec.b || 0) + mv.y, -1, 1); ent.turbo = !!(tec.t || tb); ent.segura = !!(tec.p || pb); if (JOGO.piloto) JOGO.piloto(ent);
    if (!pausa) {
      hora = (hora + dt / 170) % 1;
      if (congela > 0) { congela -= dt; ent.x = ent.y = 0; ent.turbo = ent.pulo = false; if (carro) { poeCarro(carro, dt); eu.anima(dt, 0, false, true); Som.motor(0); } else { eu.g.rotation.set(0, Math.atan2(ARV.x - J.x, ARV.z - J.z), 0); eu.anima(dt, 0, false, false, true); } } else { if (carro) { andaCarro(dt); if (sair && carro.chao && !carro.cap) usaCarro(); } else { andaPe(dt); Som.motor(0); } regras(dt); }
      ent.pulo = false;
    } else { eu.anima(dt, 0, false, !!carro); if (!carro) { eu.g.position.set(J.x, J.y + .05, J.z); eu.g.rotation.set(0, J.yaw, 0); } Som.motor(0); }
    const da = Math.hypot(amanda.g.position.x - px(), amanda.g.position.z - pz()); if (da < 16 && !amanda.oi) { amanda.acena(3); amanda.oi = 1; } if (da > 22) amanda.oi = 0; if (da < 60) amanda.anima(dt, 0, false, false, congela > 0);
    etqs.forEach(e => { e.visible = Math.hypot(e.parent.position.x - px(), e.parent.position.z - pz()) < 13 && congela <= 0; });
  } else {
    if (estado === 'final' || estado === 'abrir' || estado === 'abraco') { hora = damp(hora > .9 || hora < .5 ? .6 : hora, .76, 1.6, dt); tFim += dt; fogT -= dt; if (fogT < 0 && tFim > 1.6) { fogT = estado === 'final' ? .42 : estado === 'abraco' ? .7 : 1.5; const a = Math.random() * TAU, x = Math.sin(a) * 17, z = -9 - Math.random() * 13, k = [['#ff5265', '#ffd84a'], ['#7fe3ff', '#ffffff'], ['#ff5fb8', '#ffd84a'], ['#8dff8a', '#ffffff']][Math.random() * 4 | 0]; M.faisca(ARV.x + x, ARV.y + 17 + Math.random() * 8, ARV.z + z, 80, 13, k, 1, 1.5); if (estado !== 'abrir') Som.toca('fogos'); } if (tFim > 8.5 && estado === 'final') chegamPresentes(); }
    const hug = estado === 'abraco', festa = estado === 'final' || hug; if (hug) { tHug += dt; eu.abraca(dt, 1); amanda.abraca(dt, -1); balao(); } gente.forEach(o => { if (!hug || o !== eu) o.anima(dt, 0, false, false, festa); }); if (!hug) amanda.anima(dt, 0, false, false, festa); if (estado === 'titulo') hora = .525; if (estado === 'escolha') { hora = .36; gente[quem].g.rotation.y = .1 + Math.sin(tempo * .5) * .22; }
  }
  for (const f of finais) { if (!f.chao) { f.vy -= 24 * dt; f.g.position.y += f.vy * dt; if (f.g.position.y <= ARV.y + .14) { f.g.position.y = ARV.y + .14; if (f.vy < -4) { f.vy *= -.35; Som.toca('pulo'); } else f.chao = true; } } else if (!f.aberto) { const o = f.ouro && finais.every(k => k.aberto || k.ouro) ? 1 : .35; f.g.position.y = ARV.y + .14 + Math.max(0, Math.sin(tempo * 4 + f.i * .9)) * .22 * o; } else { f.ta += dt; const k = ss(0, .7, f.ta); f.tampa.position.set(k * .95, .8 + Math.sin(k * PI) * 1.4 - k * .62, -k * .45); f.tampa.rotation.set(0, 0, -k * 1.9); const b = f.brinde; if (b) { const e = ss(.1, .9, f.ta) * f.esc; b.scale.setScalar(Math.max(.01, e)); b.position.y = f.g.position.y + .5 + ss(.1, .9, f.ta) * (f.ouro ? 2.1 : .75) + Math.sin(tempo * 2 + f.i) * .08; b.rotation.y = f.ouro ? tempo : Math.sin(tempo + f.i) * .5; } } }
  for (let i = voando.length - 1; i >= 0; i--) { const v = voando[i]; v.t += dt * 1.05; if (v.t < 0) continue; if (v.segue) v.b = [px(), py() + 1.2, pz()]; const k = Math.min(1, v.t); v.g.visible = true; v.g.position.set(lerp(v.a[0], v.b[0], k), lerp(v.a[1], v.b[1], k) + Math.sin(k * PI) * (v.h ?? 7), lerp(v.a[2], v.b[2], k)); v.g.rotation.set(v.t * 5, v.t * 6, 0); v.g.scale.setScalar((v.e ?? .8) * (1 - ss(.8, 1, k) * .8)); if (k >= 1) { cena.remove(v.g); voando.splice(i, 1); M.faisca(...v.b, 26, 6, ['#ffd84a', '#ffffff', '#ff5265'], 2); Som.toca('arco'); } }
  if (!pausa || estado !== 'jogo') { vida(dt); Obj.atualiza(dt, tempo, px(), pz()); } cartas.forEach(c => { c.e.visible = c.b.visible = !c.lida; c.e.rotation.y = tempo * 1.4; c.e.position.y = 3.3 + Math.sin(tempo * 2 + c.x) * .16; });
  alvoCarro.visible = jogo && etapa === 'carro' && !carro; if (alvoCarro.visible) alvoCarro.position.set(meu.x, meu.y + 3.4 + Math.sin(tempo * 4) * .25, meu.z);
  const a = jogo && !pausa && congela <= 0 ? alvo() : null; seta.visible = !!a; if (a) { const w = Math.atan2(a[0] - px(), a[1] - pz()), h = carro ? 4 : 3.05; seta.position.set(px() + Math.sin(w) * .2, py() + h + Math.sin(tempo * 5) * .1, pz() + Math.cos(w) * .2); seta.rotation.y = w; seta.scale.setScalar(carro ? 1.15 : .8); seta.visible = Math.hypot(a[0] - px(), a[1] - pz()) > 4; }
  if (carro) { farol.intensity = 170 * M.noite; const s = Math.sin(carro.yaw), c = Math.cos(carro.yaw); farol.position.set(carro.x + s * 1.8, carro.y + 1.4, carro.z + c * 1.8); farol.target.position.set(carro.x + s * 16, carro.y - 1, carro.z + c * 16); } else farol.intensity = 0;
  if (jogo) { hud(); if (tempo > tAviso) $('aviso').classList.remove('on'); tMini -= dt; if (tMini < 0) { tMini = .1; mini(); } }
  camera(dt); { const f = estado === 'final' || estado === 'abrir' || estado === 'abraco'; foco.set(jogo ? px() : f ? ARV.x : 0, jogo ? py() : f ? ARV.y : 0, jogo ? pz() : f ? ARV.z + 8 : estado === 'titulo' ? 30 : 12); } Cine.noite.value = M.noite || 0; M.atualiza(hora, dt, tempo, foco, R.domElement.height);
}
const vBal = new T.Vector3();
function balao() { cam.updateMatrixWorld(); amanda.cabeca.getWorldPosition(vBal); vBal.y += .62; vBal.project(cam); const b = $('balao'), w = b.offsetWidth, h = b.offsetHeight, x = clamp((vBal.x + 1) / 2 * W, w * .3 + 10, W - w * .72 - 10), y = clamp((1 - vBal.y) / 2 * Hh, h + 40, Hh); b.style.left = x + 'px'; b.style.top = y + 'px'; }
const pd = meu => Math.hypot(meu.x - J.x, meu.z - J.z); let hudAnt = '';
$('bTroca').onclick = () => $('bDeNovo').onclick();
function hud() {
  const perto = !carro && pd(meu) < 5.5, k = [carro ? 'Descer' : perto ? 'Entrar' : 'Chamar', carro ? 'Turbo' : 'Correr', perto && !pausa, Esc.t > 0].join(); $('bTurbo').style.setProperty('--p', carro ? turbo : 1); $('bEsc').style.setProperty('--p', Esc.t > 0 ? Esc.t / Esc.dur : 1 - Esc.rec / Esc.espera); $('bEsc').classList.toggle('vazio', Esc.t <= 0 && Esc.rec > 0);
  $('bTroca').hidden = !livre; if (perto && etapa === 'carro') $('aviso').classList.remove('on');
  if (k === hudAnt) return; hudAnt = k; q('#bCarro b').textContent = carro ? 'Descer' : perto ? 'Entrar' : 'Chamar'; q('#bTurbo b').textContent = carro ? 'Turbo' : 'Correr'; $('agir').hidden = !perto; $('bEsc').classList.toggle('on', Esc.t > 0);
}
const JOGO = self.JOGO = { cena, mede, qualidade, get nivel() { return nivel; }, passo, piloto: null, get s() { return { estado, fase, etapa, pegos, total, corrida, carro, J, x: px(), z: pz(), y: py(), alvo: alvo(), camYaw, hora, tJogo, finais, cartas, ursos, raposa, caixas, pings, congela, turbo, renas, travessia }; }, hora: h => hora = h, usaCarro, tp(x, z, y) { if (carro) Object.assign(carro, { x, z, y: chaoEm(x, z), vx: 0, vz: 0, yaw: y ?? carro.yaw }); else Object.assign(J, { x, z, y: chaoEm(x, z), yaw: y ?? J.yaw }); if (y !== undefined) camYaw = y; }, usaEscudo, final, Obj, Esc, capota: () => carro && capota(carro, 7), abreProximo, cam, qualidade, get nivel() { return nivel; }, pinta: () => { R.shadowMap.needsUpdate = true; Cine.render(cena, cam); }, R, manual: false };
let ant = 0, dtS = .016, nq = 0, soma = 0, cont = [], ruins = 0;
// qualidade automática: desce quando pesa, sobe quando sobra, e não se engana com janela em segundo plano ou navegador limitado
let teto = 0, bons = 0, antes = 0, de = 0, fixo = false, subiu = 0;
function mede(real) {
  if (real > 1500 || document.hidden || !document.hasFocus()) { soma = 0; cont = []; ruins = bons = 0; return; }
  soma += real; if (cont.push(real) < 45 && !(soma > 1800 && cont.length > 3)) return;
  const m = cont.sort((a, b) => a - b)[cont.length >> 1]; soma = 0; cont = [];
  if (fixo) { if (m < antes * 1.6) return; fixo = false; }
  if (m > 20.5) {
    bons = 0; if (++ruins <= (m > 34 ? 0 : 1)) return; ruins = 0;
    if (nivel >= 5) { if (antes && m > antes * .9) { fixo = true; antes = m; qualidade(de); } return; } // baixar não ajudou: o limite é do navegador, volta ao bonito
    if (!antes) { antes = m; de = nivel; } if (subiu) teto = Math.max(teto, nivel + 1); subiu = 0; qualidade(nivel + (m > 90 ? 3 : m > 50 ? 2 : 1));
  } else { ruins = antes = 0; if (++bons >= 5) { bons = 0; if (subiu) { subiu = 0; } else if (nivel > teto) { subiu = 1; qualidade(nivel - 1); } } }
}
function laco(t) {
  requestAnimationFrame(laco); if (JOGO.manual) return; const real = t - ant; ant = t; const bruto = Math.min(.05, real / 1000 || .016); dtS = Math.abs(bruto - dtS) > .02 ? bruto : lerp(dtS, bruto, .2); // passo suavizado: menos tremida
  const n = dtS > .024 ? 2 : 1; for (let i = 0; i < n; i++) passo(dtS / n); const cada = NIVEIS[nivel][2]; if (cada && nq++ % cada === 0) R.shadowMap.needsUpdate = true; Cine.render(cena, cam);
  mede(real);
}
// desenha tudo uma vez antes de começar, para nada engasgar ao aparecer pela primeira vez
function aquece() { const v = []; cena.traverse(o => { v.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); R.shadowMap.needsUpdate = true; cam.position.set(0, 60, 90); cam.lookAt(0, 0, 0); Cine.render(cena, cam); for (const [o, a, b] of v) { o.visible = a; o.frustumCulled = b; } R.shadowMap.needsUpdate = true; }
q('#carga i').style.width = '70%';
const pronto = () => { pintaFundo(); arrumaVitrine(); qualidade(nivel); aquece(); q('#carga i').style.width = '100%'; $('carga').hidden = true; $('bJogar').hidden = false; requestAnimationFrame(laco); $('bJogar').focus({ preventScroll: true }); };
const op = $('bSou').onclick; $('bSou').onclick = () => { imEu.src = retrato[TIME[quem].id]; op(); };
// quem recarregar no meio volta para a mesma fase
self.claude?.hot?.snapshot?.(() => estado === 'jogo' && jaComecou ? { quem, fase, livre, lidas: cartas.map(c => c.lida) } : {});
const volta = d => { pronto(); if (d && d.fase !== undefined && !d.livre) { escolhe(d.quem); $('bSou').onclick(); fase = d.fase; cartas.forEach((c, i) => c.lida = !!d.lidas?.[i]); total = [0, 10, 17][fase]; if (fase) etapa = 'coleta'; objetivo(); } };
if (self.claude?.hot?.ready) self.claude.hot.ready(volta); else volta({});
}
