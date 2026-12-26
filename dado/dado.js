/* Módulo 🎲 Dado: SOLO PRUEBAS (ejercicio). Para quitarlo, borrar la carpeta dado/ y volver a copiar index.html.
   Agitar el celular (o tocar el dado) lo lanza. Par = 🎁 REGALO, impar = NADA. */
(function () {
  "use strict";
  const ROLL_MS = 1700;
  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  // Giro del cubo que deja cada cara al frente (1 frente, 6 atrás, 3 derecha, 4 izquierda, 2 arriba, 5 abajo).
  const FACE_ROT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
  let z = null, ac = null;

  function introHtml() {
    return `<div class="card dz-intro">
        <div class="dz-ic">🎲</div>
        <p><strong>Solo pruebas.</strong> Agita el celular para lanzar el dado (o tócalo).<br>Si sale <strong>par</strong>: 🎁 <strong>REGALO</strong>. Si sale <strong>impar</strong>: <strong>NADA</strong>.</p>
        <button class="btn-primary" data-action="open-dado">Jugar</button>
      </div>`;
  }

  /* ---------- audio (Web Audio, sin archivos) ---------- */
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === "suspended") ac.resume();
    return ac;
  }
  let noiseBuf = null;
  function noise() {
    if (noiseBuf) return noiseBuf;
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.25, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  // Golpecito de dado contra la mesa: ruido filtrado muy corto + un "toc" grave.
  function clack(t, vol) {
    const src = ac.createBufferSource(); src.buffer = noise();
    const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800 + Math.random() * 2400; bp.Q.value = 6;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(bp).connect(g).connect(ac.destination); src.start(t); src.stop(t + 0.06);
    const o = ac.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(240 + Math.random() * 80, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.06);
    const g2 = ac.createGain(); g2.gain.setValueAtTime(vol * 0.6, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g2).connect(ac.destination); o.start(t); o.stop(t + 0.08);
  }
  // Mientras gira: traqueteo rápido que se va frenando, con los rebotes del salto.
  function rollSound() {
    if (!audio()) return;
    const t0 = ac.currentTime + 0.02, dur = ROLL_MS / 1000;
    let t = 0;
    while (t < dur * 0.92) {
      const p = t / dur;
      clack(t0 + t, 0.5 * (1 - p * 0.6));
      t += 0.035 + 0.16 * p * p + Math.random() * 0.02;
    }
    // Rebotes contra la mesa (coinciden con la animación del salto).
    [0.45, 0.78, 0.98].forEach((p, i) => { clack(t0 + dur * p, 0.9 - i * 0.2); clack(t0 + dur * p + 0.012, 0.6 - i * 0.15); });
  }
  function tone(type, f, t, len, vol, f2) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
    return o;
  }
  // Premio: fanfarria que sube + acorde brillante + destellos.
  function winSound() {
    if (!audio()) return;
    const t = ac.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { tone("square", f, t + i * 0.09, 0.18, 0.12); tone("triangle", f, t + i * 0.09, 0.22, 0.2); });
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(f => {
      const o = tone("sawtooth", f, t + 0.4, 1.3, 0.05);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 7; lg.gain.value = 6; lfo.connect(lg).connect(o.frequency); lfo.start(t + 0.4); lfo.stop(t + 1.75);
      tone("triangle", f, t + 0.4, 1.3, 0.12);
    });
    for (let i = 0; i < 14; i++) tone("sine", 2000 + Math.random() * 2500, t + 0.45 + i * 0.07, 0.12, 0.07);
  }
  // Triste: "wah wah wah waaah" de trombón.
  function loseSound() {
    if (!audio()) return;
    const t = ac.currentTime + 0.02;
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.connect(ac.destination);
    [[311.13, 0, 0.42], [293.66, 0.48, 0.42], [277.18, 0.96, 0.42], [261.63, 1.44, 1.3]].forEach(([f, s, len], i) => {
      const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f, t + s);
      if (i === 3) {
        const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 5; lg.gain.value = 9;
        lfo.connect(lg).connect(o.frequency); lfo.start(t + s + 0.2); lfo.stop(t + s + len);
        o.frequency.linearRampToValueAtTime(f * 0.94, t + s + len);
      }
      const g = ac.createGain(); g.gain.setValueAtTime(0, t + s); g.gain.linearRampToValueAtTime(0.32, t + s + 0.06);
      g.gain.setValueAtTime(0.32, t + s + len - 0.12); g.gain.linearRampToValueAtTime(0, t + s + len);
      o.connect(g).connect(lp); o.start(t + s); o.stop(t + s + len + 0.02);
    });
  }
  /* ---------- voz ---------- */
  function voice(text, pitch, rate) {
    if (!("speechSynthesis" in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const vs = speechSynthesis.getVoices();
      const v = vs.find(x => /es[-_]MX/i.test(x.lang)) || vs.find(x => /^es/i.test(x.lang));
      if (v) u.voice = v;
      u.lang = v ? v.lang : "es-MX"; u.pitch = pitch; u.rate = rate; u.volume = 1;
      speechSynthesis.speak(u);
    } catch (e) { /* sin voz */ }
  }
  // En iPhone la voz y el audio solo se desbloquean con un toque: se "despiertan" al abrir.
  function unlock() {
    audio();
    if ("speechSynthesis" in window) { try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } }
  }

  /* ---------- confeti / lluvia ---------- */
  function particles(kind) {
    const cv = z.canvas, ctx = cv.getContext("2d");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = innerWidth, H = innerHeight, ps = [];
    if (kind === "win") {
      const cols = ["#ff3b3b", "#ffd23f", "#3ecb71", "#4ea1ff", "#b57bff", "#ff8fd8", "#ffffff"];
      for (let i = 0; i < 220; i++) {
        const a = Math.random() * Math.PI * 2, s = 6 + Math.random() * 12;
        ps.push({ x: W / 2, y: H * 0.56, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: 4 + Math.random() * 6, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, e: Math.random() < .25 ? "🎁" : null });
      }
    } else {
      for (let i = 0; i < 140; i++) ps.push({ x: Math.random() * W, y: -Math.random() * H, vx: -1.5, vy: 9 + Math.random() * 6, len: 12 + Math.random() * 14, e: Math.random() < .08 ? "💧" : null });
    }
    const start = performance.now();
    cancelAnimationFrame(z.raf);
    const step = now => {
      const el = now - start;
      ctx.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (kind === "win") { p.vy += 0.28; p.vx *= 0.99; p.rot += p.vr;
          if (p.e) { ctx.font = "22px serif"; ctx.fillText(p.e, p.x, p.y); }
          else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); }
        } else {
          if (p.y > H) { p.y = -20; p.x = Math.random() * W; }
          if (p.e) { ctx.font = "20px serif"; ctx.fillText(p.e, p.x, p.y); }
          else { ctx.strokeStyle = "rgba(170,190,220,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 2, p.y + p.len); ctx.stroke(); }
        }
      });
      if (el < 3200) z.raf = requestAnimationFrame(step); else ctx.clearRect(0, 0, W, H);
    };
    z.raf = requestAnimationFrame(step);
  }

  /* ---------- lanzamiento ---------- */
  function setStatus(main, sub) { z.status.innerHTML = main + (sub ? `<small>${sub}</small>` : ""); }
  function idleStatus() { setStatus(z.motion ? "Agita el celular 📳" : "Toca el dado 👆", z.motion ? "o toca el dado" : "tu celular no deja usar el sensor de movimiento"); }
  function roll() {
    if (!z || z.busy) return;
    z.busy = true;
    clearTimeout(z.resetT);
    z.layer.classList.remove("win", "lose", "flash");
    z.banner.className = "dz-banner"; z.banner.innerHTML = "";
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    const r = new Uint32Array(1); crypto.getRandomValues(r);
    const n = 1 + (r[0] % 6);
    const [tx, ty] = FACE_ROT[n];
    // Varias vueltas completas hacia adelante y luego cae en la cara que salió.
    const spin = (cur, target, turns) => { let v = cur + turns * 360; v += ((target - v) % 360 + 360) % 360; return v; };
    z.rx = spin(z.rx, tx, 3 + (r[0] >> 3) % 2); z.ry = spin(z.ry, ty, 2 + (r[0] >> 5) % 2);
    z.cube.classList.remove("idle");
    z.hop.classList.remove("rolling"); z.shadow.classList.remove("rolling");
    void z.hop.offsetWidth;
    z.hop.classList.add("rolling"); z.shadow.classList.add("rolling");
    z.cube.style.transform = `rotateX(${z.rx}deg) rotateY(${z.ry}deg)`;
    setStatus("🎲 ¡Rodando…!");
    rollSound();
    if (navigator.vibrate) navigator.vibrate([30, 60, 30, 60, 30]);
    setTimeout(() => result(n), ROLL_MS + 60);
  }
  function result(n) {
    if (!z) return;
    const win = n % 2 === 0;
    z.layer.classList.add(win ? "win" : "lose");
    if (win) z.layer.classList.add("flash");
    z.banner.innerHTML = win
      ? `<span class="big">🎁 ¡REGALO!</span><span class="sub">Salió ${n} · par</span>`
      : `<span class="big">¡NADA!</span><span class="sub">Salió ${n} · impar 😭</span>`;
    z.banner.className = "dz-banner " + (win ? "win" : "lose");
    particles(win ? "win" : "lose");
    if (win) { winSound(); setTimeout(() => voice("¡Regalo!", 1.4, 0.9), 650); if (navigator.vibrate) navigator.vibrate([90, 50, 90, 50, 350]); }
    else { loseSound(); setTimeout(() => voice("¡Nada!", 0.5, 0.7), 300); if (navigator.vibrate) navigator.vibrate([500]); }
    setStatus(win ? "¡Felicidades! 🥳" : "Ni modo… 🥲", "Agita o toca para tirar otra vez");
    z.resetT = setTimeout(() => { if (z) z.busy = false; }, 2200);
  }

  /* ---------- agitar ---------- */
  function onMotion(e) {
    const a = e.accelerationIncludingGravity || e.acceleration;
    if (!a || a.x == null) return;
    z.motion = true;
    const now = Date.now();
    if (z.last) {
      const d = Math.abs(a.x - z.last.x) + Math.abs(a.y - z.last.y) + Math.abs(a.z - z.last.z);
      if (d > 22 && now - z.lastShake > 900) { z.lastShake = now; roll(); }
    }
    z.last = { x: a.x, y: a.y, z: a.z };
    if (!z.busy && !z.shownMotion) { z.shownMotion = true; idleStatus(); }
  }
  function open() {
    if (z) return;
    unlock();
    const layer = document.createElement("div");
    layer.className = "dz-layer";
    const faces = [1, 2, 3, 4, 5, 6].map(f => `<div class="dz-face f${f}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[f].includes(i) ? "on" : ""}"></i>`).join("")}</div>`).join("");
    layer.innerHTML = `<div class="dz-rays"></div><div class="dz-gloom"></div>
      <div class="dz-banner"></div>
      <div class="dz-stage"><div class="dz-shadow"></div><div class="dz-hop"><div class="dz-cube idle">${faces}</div></div></div>
      <canvas class="dz-canvas"></canvas>
      <div class="dz-status"></div>
      <button class="dz-close" aria-label="Cerrar">✕</button>`;
    document.body.appendChild(layer);
    z = { layer, cube: layer.querySelector(".dz-cube"), hop: layer.querySelector(".dz-hop"), shadow: layer.querySelector(".dz-shadow"), banner: layer.querySelector(".dz-banner"),
      status: layer.querySelector(".dz-status"), canvas: layer.querySelector(".dz-canvas"), rx: -20, ry: 25, busy: false, motion: false, last: null, lastShake: 0, raf: 0 };
    z.cube.style.transform = `rotateX(${z.rx}deg) rotateY(${z.ry}deg)`;
    layer.addEventListener("pointerdown", e => { if (!e.target.closest(".dz-close")) { e.preventDefault(); audio(); roll(); } });
    layer.querySelector(".dz-close").addEventListener("click", close);
    idleStatus();
    // iPhone pide permiso para el sensor de movimiento (tiene que ser dentro del toque de "Jugar").
    const DME = window.DeviceMotionEvent;
    const listen = () => { window.addEventListener("devicemotion", onMotion); };
    if (DME && typeof DME.requestPermission === "function") {
      DME.requestPermission().then(s => { if (s === "granted") { z && (z.motion = true); listen(); idleStatus(); } }).catch(() => {});
    } else if (DME) {
      listen();
    }
  }
  function close() {
    if (!z) return;
    window.removeEventListener("devicemotion", onMotion);
    cancelAnimationFrame(z.raf); clearTimeout(z.resetT);
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    z.layer.remove(); z = null;
  }
  window.TFDado = { introHtml, open, close };
})();
