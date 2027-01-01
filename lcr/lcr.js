/* Módulo 🎲 LCR (Left, Center, Right): SOLO PRUEBAS (ejercicio). Para quitarlo, borrar la carpeta lcr/ y volver a copiar index.html.
   Cada quien empieza con 3 monedas y tira tantos dados como monedas tenga (máximo 3).
   L = una moneda al de la izquierda, C = una al bote, R = una al de la derecha, • = se la queda.
   Quien se queda sin monedas no tira, pero sigue en juego. El último con monedas se lleva todo. */
(function () {
  "use strict";
  const START = 3, FACES = ["L", "C", "R", "•", "•", "•"];
  const COLORS = ["#3ecb71", "#ffd23f", "#4ea1ff", "#ff6b81", "#b57bff", "#ff9f43", "#2dd4bf", "#f472b6", "#a3e635", "#f87171", "#60a5fa", "#fbbf24"];
  let g = null, ac = null, muted = false;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rnd = n => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // Lo elegido en la pantalla de inicio se recuerda aunque la app se redibuje.
  const pick = { off: new Set(), guests: "" };
  document.addEventListener("input", e => {
    if (!e.target.closest || !e.target.closest(".lcr-intro")) return;
    if (e.target.classList.contains("lcr-guests")) pick.guests = e.target.value;
    else if (e.target.type === "checkbox") { if (e.target.checked) pick.off.delete(e.target.value); else pick.off.add(e.target.value); }
  });
  function introHtml(names) {
    return `<div class="card lcr-intro">
        <div class="lcr-ic">🎲🎲🎲</div>
        <h3>Left · Center · Right</h3>
        <p class="lcr-rules"><b>Solo pruebas.</b> Cada quien empieza con <b>🪙 3</b> y tira tantos dados como monedas tenga (máx. 3).
          <b>L</b> = una moneda al de tu izquierda · <b>C</b> = una al bote · <b>R</b> = una al de tu derecha · <b>•</b> = te la quedas.
          Sin monedas no tiras, pero sigues en juego. <b>El último con monedas se lleva todo.</b></p>
        <div class="lcr-pick">${names.map(n => `<label><input type="checkbox" value="${esc(n)}" ${pick.off.has(n) ? "" : "checked"}>${esc(n)}</label>`).join("")}</div>
        <input class="lcr-guests" type="text" placeholder="Invitados (separados por coma)" autocomplete="off" value="${esc(pick.guests)}">
        <button class="btn-primary lcr-start" data-action="open-lcr">Jugar</button>
        <p class="lcr-err"></p>
      </div>`;
  }

  /* ---------- sonido ---------- */
  function audio() {
    if (muted) return null;
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === "suspended") ac.resume();
    return ac;
  }
  let nb = null;
  function noise() {
    if (nb) return nb;
    nb = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
    const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return nb;
  }
  function clack(t, v) {
    const s = ac.createBufferSource(); s.buffer = noise();
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1600 + Math.random() * 2600; f.Q.value = 5;
    const gn = ac.createGain(); gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    s.connect(f).connect(gn).connect(ac.destination); s.start(t); s.stop(t + 0.05);
  }
  function rattle(ms) {
    if (!audio()) return;
    const t0 = ac.currentTime + 0.01, d = ms / 1000; let t = 0;
    while (t < d) { clack(t0 + t, 0.45); clack(t0 + t + 0.008, 0.3); t += 0.03 + Math.random() * 0.03 + 0.08 * (t / d) ** 2; }
    clack(t0 + d, 0.9); clack(t0 + d + 0.02, 0.6);
  }
  function tone(type, f, t, len, v) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    const gn = ac.createGain(); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(v, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
  }
  function coin(toPot) {
    if (!audio()) return;
    const t = ac.currentTime + 0.01;
    if (toPot) { tone("triangle", 1320, t, 0.12, 0.18); tone("triangle", 990, t + 0.06, 0.2, 0.16); }
    else { tone("sine", 2093, t, 0.15, 0.16); tone("sine", 2637, t + 0.05, 0.22, 0.14); }
  }
  function keepSound() { if (audio()) tone("sine", 660, ac.currentTime + 0.01, 0.12, 0.08); }
  function winSound() {
    if (!audio()) return;
    const t = ac.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => { tone("square", f, t + i * 0.12, 0.2, 0.1); tone("triangle", f, t + i * 0.12, 0.25, 0.18); });
    [523.25, 659.25, 783.99, 1046.5].forEach(f => tone("triangle", f, t + 0.75, 1.4, 0.12));
    for (let i = 0; i < 16; i++) tone("sine", 2200 + Math.random() * 2200, t + 0.8 + i * 0.07, 0.12, 0.06);
  }
  function say(text) {
    if (muted || !("speechSynthesis" in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const vs = speechSynthesis.getVoices();
      const v = vs.find(x => /es[-_]MX/i.test(x.lang)) || vs.find(x => /^es/i.test(x.lang));
      if (v) u.voice = v; u.lang = v ? v.lang : "es-MX"; u.pitch = 1.2; u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (e) { }
  }

  /* ---------- mesa ---------- */
  // Asientos en círculo empezando abajo, en el sentido de las manecillas del reloj.
  // Sentado viendo al centro, tu izquierda es el siguiente asiento: L = i+1, R = i-1. Los turnos van hacia la izquierda.
  function seatPos(i, n) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / n;
    return { x: 50 + 41 * Math.cos(a), y: 50 + 41 * Math.sin(a) };
  }
  const left = i => (i + 1) % g.players.length;
  const right = i => (i - 1 + g.players.length) % g.players.length;
  function initials(n) { const w = n.trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : n.slice(0, 2)).toUpperCase(); }

  function drawSeats() {
    g.players.forEach((p, i) => {
      const el = g.seatEls[i];
      el.classList.toggle("turn", i === g.turn && !g.over);
      el.classList.toggle("out", p.chips === 0);
      el.querySelector(".ch").textContent = p.chips ? "🪙 " + p.chips : "sin monedas";
    });
    g.potEl.querySelector(".n").textContent = g.pot;
    g.potEl.querySelector(".coin-pile").textContent = "🪙".repeat(Math.min(g.pot, 8)) + (g.pot > 8 ? "…" : "");
  }
  function setMsg(html) { g.msg.innerHTML = html; }
  function turnMsg() {
    const p = g.players[g.turn], n = Math.min(START, p.chips);
    setMsg(`Turno de <b>${esc(p.name)}</b> · tira ${n} ${n === 1 ? "dado" : "dados"}`);
    g.btn.textContent = `🎲 Lanzar (${esc(p.name)})`;
  }
  function flyCoin(from, to) {
    const a = from === "pot" ? { x: 50, y: 50 } : seatPos(from, g.players.length);
    const b = to === "pot" ? { x: 50, y: 50 } : seatPos(to, g.players.length);
    const el = document.createElement("div");
    el.className = "lcr-fly"; el.textContent = "🪙";
    el.style.left = a.x + "%"; el.style.top = a.y + "%";
    g.table.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.left = b.x + "%"; el.style.top = b.y + "%"; el.style.transform = "rotate(540deg) scale(1.2)"; }));
    return sleep(620).then(() => el.remove());
  }
  function flash(i, cls) { const el = g.seatEls[i]; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 400); }

  async function doRoll() {
    if (!g || g.busy || g.over) return;
    g.busy = true; g.btn.disabled = true;
    audio();
    const me = g.turn, p = g.players[me], n = Math.min(START, p.chips);
    const res = Array.from({ length: n }, () => FACES[rnd(6)]);
    // Dados girando (caras al azar) con sonido mientras ruedan.
    g.dice.innerHTML = res.map(() => `<div class="lcr-die rolling"></div>`).join("");
    const dEls = [...g.dice.children];
    const ROLL = 1000;
    rattle(ROLL);
    if (navigator.vibrate) navigator.vibrate([20, 40, 20, 40, 20]);
    const spin = setInterval(() => dEls.forEach(d => { const f = FACES[rnd(6)]; d.className = "lcr-die rolling " + (f === "•" ? "dot" : f); d.textContent = f === "•" ? "" : f; }), 70);
    await sleep(ROLL);
    clearInterval(spin);
    dEls.forEach((d, k) => { const f = res[k]; d.className = "lcr-die land " + (f === "•" ? "dot" : f); d.textContent = f === "•" ? "" : f; });
    // Mover las monedas, una por dado.
    const parts = [];
    for (const f of res) {
      if (f === "•") { keepSound(); continue; }
      const to = f === "L" ? left(me) : f === "R" ? right(me) : "pot";
      p.chips--; flash(me, "lost");
      await flyCoin(me, to);
      if (to === "pot") { g.pot++; g.potEl.classList.remove("bump"); void g.potEl.offsetWidth; g.potEl.classList.add("bump"); }
      else { g.players[to].chips++; flash(to, "got"); }
      coin(to === "pot");
      drawSeats();
      await sleep(120);
    }
    const counts = { L: 0, C: 0, R: 0, "•": 0 }; res.forEach(f => counts[f]++);
    if (counts.L) parts.push(`⬅ ${counts.L} a ${esc(g.players[left(me)].name)}`);
    if (counts.R) parts.push(`➡ ${counts.R} a ${esc(g.players[right(me)].name)}`);
    if (counts.C) parts.push(`⬇ ${counts.C} al bote`);
    if (counts["•"]) parts.push(`se queda ${counts["•"]}`);
    const summary = `<b>${esc(p.name)}</b>: ${parts.join(" · ")}`;
    drawSeats();
    // ¿Queda solo uno con monedas?
    const alive = g.players.map((x, i) => i).filter(i => g.players[i].chips > 0);
    if (alive.length <= 1) { await sleep(500); return finish(alive[0]); }
    // Siguiente turno hacia la izquierda, saltando a quien no tiene monedas.
    let nx = left(me); while (g.players[nx].chips === 0) nx = left(nx);
    g.turn = nx;
    await sleep(350);
    drawSeats();
    setMsg(summary + `<br>Ahora: <b>${esc(g.players[nx].name)}</b> · tira ${Math.min(START, g.players[nx].chips)}`);
    g.btn.textContent = `🎲 Lanzar (${esc(g.players[nx].name)})`;
    g.busy = false; g.btn.disabled = false;
  }
  async function finish(wi) {
    g.over = true;
    const w = g.players[wi], total = g.players.length * START;
    // El ganador recibe el bote.
    for (let k = 0; k < Math.min(g.pot, 6); k++) { flyCoin("pot", wi); await sleep(90); }
    await sleep(500);
    w.chips += g.pot; g.pot = 0; drawSeats(); coin(false);
    g.winEl.querySelector(".who").textContent = "¡Ganó " + w.name + "!";
    g.winEl.querySelector(".pay").textContent = "Se lleva todo: 🪙 " + total;
    g.winEl.classList.add("on");
    winSound(); setTimeout(() => say("¡Ganó " + w.name + "!"), 700);
    if (navigator.vibrate) navigator.vibrate([100, 60, 100, 60, 400]);
    confetti();
    g.busy = false;
  }
  function confetti() {
    const cv = g.canvas, ctx = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = innerWidth, H = innerHeight, cols = ["#ff3b3b", "#ffd23f", "#3ecb71", "#4ea1ff", "#b57bff", "#ffffff"], ps = [];
    for (let i = 0; i < 200; i++) { const a = Math.random() * Math.PI * 2, s = 5 + Math.random() * 11;
      ps.push({ x: W / 2, y: H * 0.35, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, r: 4 + Math.random() * 5, c: cols[i % cols.length], rot: 0, vr: (Math.random() - .5) * .4, e: Math.random() < .2 }); }
    const t0 = performance.now();
    const step = now => {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.vx *= .99; p.rot += p.vr;
        if (p.e) { ctx.font = "22px serif"; ctx.fillText("🪙", p.x, p.y); }
        else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); } });
      if (now - t0 < 3500 && g) g.raf = requestAnimationFrame(step); else ctx.clearRect(0, 0, W, H);
    };
    g.raf = requestAnimationFrame(step);
  }

  function newGame(names) {
    // Lugares y primer turno al azar.
    const order = names.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = rnd(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    g.players = order.map(name => ({ name, chips: START }));
    g.pot = 0; g.over = false; g.busy = false; g.turn = rnd(order.length);
    g.table.querySelectorAll(".lcr-seat, .lcr-fly").forEach(e => e.remove());
    g.seatEls = g.players.map((p, i) => {
      const el = document.createElement("div");
      const pos = seatPos(i, g.players.length);
      el.className = "lcr-seat"; el.style.left = pos.x + "%"; el.style.top = pos.y + "%";
      el.style.setProperty("--seat", COLORS[i % COLORS.length]);
      el.innerHTML = `<div class="av">${esc(initials(p.name))}</div><div class="nm">${esc(p.name)}</div><span class="ch"></span>`;
      g.table.appendChild(el);
      return el;
    });
    g.dice.innerHTML = [0, 1, 2].map(() => `<div class="lcr-die dot"></div>`).join("");
    g.winEl.classList.remove("on");
    g.btn.disabled = false;
    drawSeats(); turnMsg();
  }

  function open() {
    if (g) return;
    const intro = document.querySelector(".lcr-intro");
    const names = [...(intro ? intro.querySelectorAll(".lcr-pick input:checked") : [])].map(x => x.value);
    const guests = intro ? intro.querySelector(".lcr-guests").value.split(",").map(s => s.trim()).filter(Boolean) : [];
    const all = [...new Set(names.concat(guests))].slice(0, 12);
    const err = intro && intro.querySelector(".lcr-err");
    if (all.length < 3) { if (err) err.textContent = "Se necesitan al menos 3 jugadores."; return; }
    if (err) err.textContent = "";
    audio();
    if ("speechSynthesis" in window) { try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } }
    const layer = document.createElement("div");
    layer.className = "lcr-layer";
    layer.innerHTML = `<div class="lcr-top"><h2>🎲 LCR</h2><button class="lcr-mute" aria-label="Sonido">${muted ? "🔇" : "🔊"}</button><button class="lcr-x" aria-label="Cerrar">✕</button></div>
      <div class="lcr-table"><div class="lcr-felt"></div><div class="lcr-pot"><div class="lbl">Bote</div><div class="n">0</div><div class="coin-pile"></div></div></div>
      <div class="lcr-bottom"><div class="lcr-msg"></div><div class="lcr-dice"></div><button class="lcr-roll">🎲 Lanzar</button></div>
      <div class="lcr-win"><div class="tro">🏆</div><div class="who"></div><div class="pay"></div>
        <div class="btns"><button class="again">🔁 Otra vez</button><button class="leave">Salir</button></div></div>
      <canvas class="lcr-canvas"></canvas>`;
    document.body.appendChild(layer);
    g = { layer, table: layer.querySelector(".lcr-table"), potEl: layer.querySelector(".lcr-pot"), msg: layer.querySelector(".lcr-msg"), dice: layer.querySelector(".lcr-dice"),
      btn: layer.querySelector(".lcr-roll"), winEl: layer.querySelector(".lcr-win"), canvas: layer.querySelector(".lcr-canvas"), names: all, raf: 0 };
    g.btn.addEventListener("click", doRoll);
    layer.querySelector(".lcr-x").addEventListener("click", close);
    layer.querySelector(".leave").addEventListener("click", close);
    layer.querySelector(".again").addEventListener("click", () => { cancelAnimationFrame(g.raf); g.canvas.getContext("2d").clearRect(0, 0, g.canvas.width, g.canvas.height); newGame(g.names); });
    layer.querySelector(".lcr-mute").addEventListener("click", e => { muted = !muted; e.currentTarget.textContent = muted ? "🔇" : "🔊"; if (muted && "speechSynthesis" in window) speechSynthesis.cancel(); });
    newGame(all);
  }
  function close() {
    if (!g) return;
    cancelAnimationFrame(g.raf);
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    g.layer.remove(); g = null;
  }
  window.TFLcr = { introHtml, open, close };
})();
