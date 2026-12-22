// Sons e músicas feitos na hora pelo navegador. Melodias natalinas tradicionais, em domínio público.
const Som = (() => {
  let ac, mestre, musica, ligado = true, timer, prox = 0, i = 0, faixa = 0, motor, mg;
  const N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const F = [
    { bpm: 200, s: "e1 e1 e2 e1 e1 e2 e1 g1 c1.5 d.5 e4 f1 f1 f1.5 f.5 f1 e1 e1 e.5 e.5 e1 d1 d1 e1 d2 g2 e1 e1 e2 e1 e1 e2 e1 g1 c1.5 d.5 e4 f1 f1 f1.5 f.5 f1 e1 e1 e.5 e.5 g1 g1 f1 d1 c4" },
    { bpm: 176, s: "g1.5 f.5 e1 d1 c1 d1 e1 c1 d.5 e.5 f.5 d.5 e1.5 d.5 c1 b-1 c2 g1.5 f.5 e1 d1 c1 d1 e1 c1 d.5 e.5 f.5 d.5 e1.5 d.5 c1 b-1 c2 d1.5 e.5 f1 d1 e1.5 f.5 g1 d1 e.5 f#.5 g1 a.5 b.5 c+1 b1 a1 g2 g1.5 f.5 e1 d1 c1 d1 e1 c1 a.5 a.5 a.5 a.5 g1.5 f.5 e1 d1 c2" },
    { bpm: 104, s: "g1.5 a.5 g1 e3 g1.5 a.5 g1 e3 d+2 d+1 b3 c+2 c+1 g3 a2 a1 c+1.5 b.5 a1 g1.5 a.5 g1 e3 a2 a1 c+1.5 b.5 a1 g1.5 a.5 g1 e3 d+2 d+1 f+1.5 d+.5 b1 c+3 e+3 c+1.5 g.5 e1 g1.5 f.5 d1 c3 r3" }
  ].map(f => ({ bpm: f.bpm, n: f.s.split(' ').map(t => { const m = t.match(/^([a-gr])(#?)([+-]?)([\d.]+)$/); return [m[1] === 'r' ? null : N[m[1]] + (m[2] ? 1 : 0) + (m[3] === '+' ? 12 : m[3] === '-' ? -12 : 0), +m[4]]; }) }));
  const hz = n => 523.25 * 2 ** (n / 12);
  function nota(f, t, d, v, tipo = 'triangle', saida = mestre, f2) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(saida); o.start(t); o.stop(t + d + .05);
  }
  function chiado(t, d, v, freq) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let k = 0; k < n; k++) x[k] = (Math.random() * 2 - 1) * (1 - k / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f).connect(g).connect(mestre); s.start(t); }
  function agenda() {
    if (!ac || ac.state !== 'running') return; if (prox < ac.currentTime) prox = ac.currentTime + .1;
    while (prox < ac.currentTime + .5) {
      const m = F[faixa], [n, d] = m.n[i], b = 60 / m.bpm;
      if (n !== null) { nota(hz(n), prox, 1.1, .11, 'sine', musica); nota(hz(n) * 2, prox, .7, .045, 'triangle', musica); nota(hz(n) * 4.01, prox, .25, .015, 'sine', musica); nota(hz(n) / 2, prox, d * b * .9, .05, 'triangle', musica); }
      for (let q = 0; q < d; q++) { const t = prox + q * b; const s = ac.createOscillator(); s.disconnect; nota(5200, t, .05, .008, 'square', musica); }
      prox += d * b; i++; if (i >= m.n.length) { i = 0; faixa = (faixa + 1) % F.length; prox += 1; }
    }
  }
  const S = {
    inicia() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } mestre = ac.createGain(); mestre.gain.value = ligado ? .8 : 0; mestre.connect(ac.destination); musica = ac.createGain(); musica.gain.value = .55; musica.connect(mestre); motor = ac.createOscillator(); motor.type = 'triangle'; mg = ac.createGain(); mg.gain.value = 0; const lp = ac.createBiquadFilter(); lp.frequency.value = 420; motor.connect(lp).connect(mg).connect(mestre); motor.start(); timer = setInterval(agenda, 120); ac.resume?.(); },
    alterna() { ligado = !ligado; if (mestre) mestre.gain.value = ligado ? .8 : 0; return ligado; },
    motor(v, turbo) { if (!ac) return; motor.frequency.setTargetAtTime(48 + v * 5 + (turbo ? 40 : 0), ac.currentTime, .08); mg.gain.setTargetAtTime(v < .2 ? 0 : .045 + (turbo ? .04 : 0), ac.currentTime, .1); },
    toca(q) {
      if (!ac || ac.state !== 'running') return; const t = ac.currentTime;
      ({
        presente: () => [0, 4, 7, 12].forEach((n, k) => nota(hz(n + 5), t + k * .06, .35, .12)),
        pulo: () => nota(300, t, .18, .09, 'sine', mestre, 640),
        carta: () => [7, 12, 16, 19].forEach((n, k) => nota(hz(n), t + k * .11, .9, .1, 'sine')),
        arco: () => [12, 19].forEach((n, k) => nota(hz(n), t + k * .07, .5, .13)),
        fase: () => [0, 4, 7, 12, 7, 12, 16].forEach((n, k) => nota(hz(n), t + k * .13, .7, .13)),
        ops: () => { nota(420, t, .3, .1, 'sine', mestre, 190); },
        agua: () => { chiado(t, .5, .5, 900); nota(500, t, .3, .1, 'sine', mestre, 120); },
        turbo: () => chiado(t, .5, .3, 1500),
        abre: () => { chiado(t, .25, .25, 3000);[0, 7, 12, 16, 19, 24].forEach((n, k) => nota(hz(n), t + .08 + k * .07, .8, .1)); },
        fogos: () => { nota(300, t, .5, .03, 'sine', mestre, 1500); chiado(t + .5, .7, .35, 700); },
        batida: () => { chiado(t, .35, .7, 260); nota(95, t, .3, .25, 'sine', mestre, 45); },
        quebra: () => { chiado(t, .22, .5, 1100); nota(190, t, .14, .12, 'square', mestre, 80); },
        queda: () => { chiado(t, .25, .4, 380); nota(110, t, .2, .16, 'sine', mestre, 55); },
        passo: () => chiado(t, .09, .1, 1900 + Math.random() * 700), gelo: () => chiado(t, .06, .07, 3800),
        escudo: () => { nota(320, t, .7, .1, 'sine', mestre, 900); nota(480, t + .05, .7, .07, 'sine', mestre, 1350); },
        ops2: () => nota(700, t, .35, .06, 'sine', mestre, 300),
        urso: () => { for (let k = 0; k < 3; k++) nota(88 - k * 9, t + k * .1, .55, .13, 'sawtooth', mestre, 52); chiado(t, .6, .22, 300); },
        clique: () => nota(700, t, .09, .08, 'sine', mestre, 950)
      })[q]?.();
    }
  };
  return S;
})();
