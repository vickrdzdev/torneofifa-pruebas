/* Módulo 🎲 LCR (Left, Center, Right): SOLO PRUEBAS (ejercicio). Para quitarlo, borrar la carpeta lcr/ y volver a copiar index.html.
   Cada quien empieza con 3 monedas y tira tantos dados como monedas tenga (máximo 3).
   I = una moneda al de la izquierda, C = una al bote, D = una al de la derecha, • = se la queda.
   Quien se queda sin monedas no tira, pero sigue en juego. El último con monedas se lleva todo. */
(function () {
  "use strict";
  const START = 3, FACES = ["I", "C", "D", "•", "•", "•"];
  const MAXP = 15;
  const COLORS = ["#3ecb71", "#ffd23f", "#4ea1ff", "#ff6b81", "#b57bff", "#ff9f43", "#2dd4bf", "#f472b6", "#a3e635", "#f87171", "#60a5fa", "#fbbf24", "#c084fc", "#34d399", "#fb7185"];
  let g = null, ac = null, muted = false;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rnd = n => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // Los jugadores se escriben en la pantalla de inicio; se recuerdan aunque la app se redibuje.
  const pick = { names: ["", "", "", ""] };
  const rowsHtml = () => pick.names.map((n, i) => `<div class="lcr-row"><span class="num">${i + 1}</span>
      <input type="text" data-i="${i}" value="${esc(n)}" placeholder="Jugador ${i + 1}" maxlength="18" autocomplete="off" enterkeyhint="next">
      ${pick.names.length > 3 ? `<button type="button" class="lcr-del" data-i="${i}" aria-label="Quitar">✕</button>` : ""}</div>`).join("");
  function redrawRows(focusIdx) {
    const box = document.querySelector(".lcr-names");
    if (!box) return;
    box.innerHTML = rowsHtml();
    if (focusIdx != null) { const el = box.querySelector(`input[data-i="${focusIdx}"]`); if (el) el.focus(); }
  }
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.closest && el.closest(".lcr-names") && el.dataset.i != null) pick.names[+el.dataset.i] = el.value;
  });
  document.addEventListener("click", e => {
    if (!e.target.closest) return;
    if (e.target.closest(".lcr-add")) { if (pick.names.length < MAXP) { pick.names.push(""); redrawRows(pick.names.length - 1); } }
    const del = e.target.closest(".lcr-del");
    if (del && pick.names.length > 3) { pick.names.splice(+del.dataset.i, 1); redrawRows(); }
  });
  document.addEventListener("keydown", e => {
    const el = e.target;
    if (e.key !== "Enter" || !el.closest || !el.closest(".lcr-names")) return;
    e.preventDefault();
    const i = +el.dataset.i;
    if (i + 1 < pick.names.length) { const nx = document.querySelector(`.lcr-names input[data-i="${i + 1}"]`); if (nx) nx.focus(); }
    else if (pick.names.length < MAXP && el.value.trim()) { pick.names.push(""); redrawRows(i + 1); }
    else el.blur();
  });
  function introHtml() {
    return `<div class="card lcr-intro">
        <div class="lcr-ic">🎲🎲🎲</div>
        <h3>Izquierda · Centro · Derecha</h3>
        <p class="lcr-rules"><b>Solo pruebas.</b> Cada quien empieza con <b>🪙 3</b> y tira tantos dados como monedas tenga (máx. 3).
          <b>I</b> = una moneda al de tu izquierda · <b>C</b> = una al bote · <b>D</b> = una al de tu derecha · <b>•</b> = te la quedas.
          Sin monedas no tiras, pero sigues en juego. <b>El último con monedas se lleva todo.</b></p>
        <p class="lcr-lbl">¿Quiénes juegan?</p>
        <div class="lcr-names">${rowsHtml()}</div>
        <button type="button" class="lcr-add">+ Agregar jugador</button>
        <button class="btn-primary lcr-start" data-action="open-lcr">Jugar</button>
        <p class="lcr-err"></p>
        <p class="lcr-tip">📱 Tip: pon el celular en horizontal para ver la mesa y los dados más grandes.</p>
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

  /* ---------- partida guardada ---------- */
  // La partida se guarda en el celular después de cada tiro: si se bloquea la pantalla y el
  // navegador recarga la página, al volver la mesa se reabre sola donde iba.
  const SAVE_KEY = "tf_lcr_partida";
  function saveGame(st) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, at: Date.now(), names: g.names, players: st.players, pot: st.pot, turn: st.turn, msg: st.msg || "" })); } catch (e) { }
  }
  function loadGame() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!d || d.v !== 1 || !Array.isArray(d.players) || d.players.length < 3 || Date.now() - d.at > 24 * 3600 * 1000) return null;
      if (d.players.filter(p => p.chips > 0).length < 2) return null;
      return d;
    } catch (e) { return null; }
  }
  function clearGame() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  // Pantalla encendida mientras la mesa está abierta (donde el navegador lo permite).
  let wake = null;
  async function keepAwake() {
    try { if (g && "wakeLock" in navigator && document.visibilityState === "visible" && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (e) { wake = null; }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && g) keepAwake(); });

  /* ---------- mesa ---------- */
  // Asientos en círculo empezando abajo, en el sentido de las manecillas del reloj.
  // Sentado viendo al centro, tu izquierda es el siguiente asiento: I = i+1, D = i-1. Los turnos van hacia la izquierda.
  // Si la mesa es ovalada (celular en horizontal), los asientos se reparten a la misma distancia
  // a lo largo de la orilla para que no se amontonen en las curvas.
  function seatPos(i, n) {
    const r = n >= 12 ? 44 : n >= 9 ? 42.5 : 41;
    const W = g && g.table ? g.table.clientWidth : 1, H = g && g.table ? g.table.clientHeight : 1;
    if (!W || !H || Math.abs(W - H) < 8) {
      const a = Math.PI / 2 + (i * 2 * Math.PI) / n;
      return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) };
    }
    const key = n + ":" + W + "x" + H;
    if (!g.ring || g.ring.key !== key) {
      const rx = W * r / 100, ry = H * r / 100, S = 720, pts = [], len = [0];
      for (let k = 0; k <= S; k++) { const a = Math.PI / 2 + k * 2 * Math.PI / S; pts.push([Math.cos(a), Math.sin(a)]); }
      for (let k = 1; k <= S; k++) len.push(len[k - 1] + Math.hypot((pts[k][0] - pts[k - 1][0]) * rx, (pts[k][1] - pts[k - 1][1]) * ry));
      const total = len[S], out = [];
      let k = 0;
      for (let j = 0; j < n; j++) { const want = total * j / n; while (k < S && len[k + 1] < want) k++; out.push({ x: 50 + r * pts[k][0], y: 50 + r * pts[k][1] }); }
      g.ring = { key, out };
    }
    return g.ring.out[i];
  }
  function placeSeats() {
    if (!g || !g.seatEls) return;
    g.seatEls.forEach((el, i) => { const p = seatPos(i, g.players.length); el.style.left = p.x + "%"; el.style.top = p.y + "%"; });
  }
  const left = i => (i + 1) % g.players.length;
  const right = i => (i - 1 + g.players.length) % g.players.length;
  function initials(n) { const w = n.trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : n.slice(0, 2)).toUpperCase(); }

  function drawSeats() {
    g.players.forEach((p, i) => {
      const el = g.seatEls[i];
      el.classList.toggle("turn", i === g.turn && !g.over);
      el.classList.toggle("out", p.chips === 0);
      el.querySelector(".ch").textContent = "🪙 " + p.chips;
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

  /* ---------- dados 3D ---------- */
  // Caras del cubo: f0 frente, f1 atrás, f2 derecha, f3 izquierda, f4 arriba, f5 abajo.
  const CUBE = ["I", "•", "C", "•", "D", "•"];
  const FACE_ROT = [[0, 0], [0, 180], [0, -90], [0, 90], [-90, 0], [90, 0]];
  function dieHtml() {
    return `<div class="lcr-dmov"><div class="lcr-dshadow"></div><div class="lcr-cube">${CUBE.map((f, i) => `<div class="lcr-face f${i} ${f === "•" ? "dot" : f}">${f === "•" ? "" : f}</div>`).join("")}</div></div>`;
  }
  function slots(n, W, H, dz) {
    const gap = n > 1 ? Math.min(dz * 1.35, (W - dz * 1.6) / (n - 1)) : 0;
    const x0 = W / 2 - gap * (n - 1) / 2;
    return Array.from({ length: n }, (_, k) => ({ x: x0 + gap * k + (Math.random() - .5) * dz * .15, y: H * .52 + (Math.random() - .5) * H * .16 }));
  }
  const finalRot = f => { const opts = CUBE.map((c, i) => c === f ? i : -1).filter(i => i >= 0); return FACE_ROT[opts[rnd(opts.length)]]; };
  // Dados quietos (al empezar): caras de punto, un poco chuecos.
  function restDice(n) {
    g.tray.innerHTML = Array.from({ length: n }, dieHtml).join("");
    const W = g.tray.clientWidth, H = g.tray.clientHeight, dz = g.tray.querySelector(".lcr-dmov").offsetWidth;
    slots(n, W, H, dz).forEach((pt, k) => {
      const d = g.tray.children[k];
      d.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
      const [x, y] = FACE_ROT[1];
      d.querySelector(".lcr-cube").style.transform = `rotateZ(${(Math.random() - .5) * 30}deg) rotateX(${x}deg) rotateY(${y}deg)`;
    });
  }
  // Al girar el celular cambia el tamaño de la charola: los dados se reacomodan sin cambiar su cara.
  function reflowDice() {
    if (!g || g.busy) return;
    const ds = [...g.tray.querySelectorAll(".lcr-dmov")];
    if (!ds.length) return;
    const W = g.tray.clientWidth, H = g.tray.clientHeight, dz = ds[0].offsetWidth;
    slots(ds.length, W, H, dz).forEach((pt, k) => { ds[k].getAnimations().forEach(a => a.cancel()); ds[k].style.transform = `translate(${pt.x}px, ${pt.y}px)`; });
  }
  let reflowT = null;
  window.addEventListener("resize", () => { clearTimeout(reflowT); reflowT = setTimeout(() => { placeSeats(); reflowDice(); }, 150); });
  function throwDice(res, ms) {
    const n = res.length;
    g.tray.innerHTML = Array.from({ length: n }, dieHtml).join("");
    const W = g.tray.clientWidth, H = g.tray.clientHeight, dz = g.tray.querySelector(".lcr-dmov").offsetWidth;
    const fromRight = Math.random() < .5;
    slots(n, W, H, dz).forEach((end, k) => {
      const d = g.tray.children[k], cube = d.querySelector(".lcr-cube");
      // Sale de fuera de la charola (abajo a un lado), vuela alto y rebota dos veces antes de asentarse.
      const sx = fromRight ? W + dz * (1.2 + Math.random()) : -dz * (1.2 + Math.random()), sy = H + dz * (.4 + Math.random() * .6);
      const lerp = (a, b, t) => a + (b - a) * t;
      const P = t => ({ x: lerp(sx, end.x, t), y: lerp(sy, end.y, t) });
      const b1 = P(.62), b2 = P(.88), m1 = P(.3), m2 = P(.76);
      const tr = (p, sc, dy) => `translate(${p.x}px, ${p.y - (dy || 0)}px) scale(${sc})`;
      const delay = k * 70;
      d.animate([
        { transform: tr(P(0), 1.5), offset: 0, easing: "cubic-bezier(.2,.6,.5,1)" },
        { transform: tr(m1, 1.55, dz * .9), offset: .22, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: tr(b1, 1), offset: .48, easing: "cubic-bezier(.2,.6,.5,1)" },
        { transform: tr(m2, 1.15, dz * .45), offset: .64, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: tr(b2, 1), offset: .8, easing: "cubic-bezier(.2,.6,.5,1)" },
        { transform: tr(P(.95), 1.04, dz * .12), offset: .89, easing: "ease-in" },
        { transform: tr(end, 1), offset: 1 }
      ], { duration: ms - delay, delay, fill: "both" });
      d.querySelector(".lcr-dshadow").animate([{ opacity: .2 }, { opacity: .25, offset: .22 }, { opacity: 1, offset: .48 }, { opacity: .5, offset: .64 }, { opacity: 1, offset: .8 }, { opacity: 1 }], { duration: ms - delay, delay, fill: "both" });
      const [fx, fy] = finalRot(res[k]);
      const dir = () => (Math.random() < .5 ? -1 : 1);
      const ex = fx + dir() * 360 * (2 + rnd(2)), ey = fy + dir() * 360 * (2 + rnd(2)), fz = (Math.random() - .5) * 30, ez = fz + dir() * 360;
      const rot = (z, x, y) => `rotateZ(${z}deg) rotateX(${x}deg) rotateY(${y}deg)`;
      cube.animate([
        { transform: rot(ez + dir() * 180, ex + dir() * 200, ey + dir() * 160) },
        { transform: rot(lerp(ez, fz, .55), lerp(ex, fx, .6), lerp(ey, fy, .6)), offset: .48 },
        { transform: rot(lerp(ez, fz, .85), lerp(ex, fx, .9), lerp(ey, fy, .9)), offset: .8 },
        { transform: rot(fz, fx, fy) }
      ], { duration: ms - delay, delay, fill: "both", easing: "cubic-bezier(.25,.6,.35,1)" });
    });
  }
  function throwSound(n, ms) {
    if (!audio()) return;
    const t0 = ac.currentTime + 0.01, d = ms / 1000;
    // Traqueteo en el aire (los dados chocando entre sí) y golpes en cada rebote.
    let t = 0; while (t < d * .45) { clack(t0 + t, 0.28); t += 0.05 + Math.random() * 0.05; }
    for (let k = 0; k < n; k++) {
      const off = k * 0.07;
      [[.48, .95], [.8, .7], [.89, .4], [1, .3]].forEach(([p, v]) => { const at = t0 + off + (d - off) * p; clack(at, v); clack(at + 0.012, v * .6); });
      for (let r = 0; r < 4; r++) clack(t0 + off + (d - off) * (.9 + r * .025), 0.15);
    }
  }

  async function doRoll() {
    if (!g || g.busy || g.over) return;
    g.busy = true; g.btn.disabled = true;
    audio();
    const me = g.turn, p = g.players[me], n = Math.min(START, p.chips);
    const res = Array.from({ length: n }, () => FACES[rnd(6)]);
    // El resultado se guarda de una vez (antes de la animación): si el celular se bloquea a media tirada, no se pierde ni se repite.
    {
      const after = g.players.map(x => ({ name: x.name, chips: x.chips }));
      let pot = g.pot;
      res.forEach(f => { if (f === "•") return; after[me].chips--; if (f === "C") pot++; else after[f === "I" ? left(me) : right(me)].chips++; });
      const alive = after.filter(x => x.chips > 0).length;
      if (alive <= 1) clearGame();
      else { let nx = left(me); while (after[nx].chips === 0) nx = left(nx); saveGame({ players: after, pot, turn: nx, msg: `Turno de <b>${esc(after[nx].name)}</b> · tira ${Math.min(START, after[nx].chips)}` }); }
    }
    // Los dados se lanzan a la charola: vuelan, giran, rebotan y caen en su cara.
    const THROW = 1500;
    throwDice(res, THROW);
    throwSound(res.length, THROW);
    if (navigator.vibrate) navigator.vibrate([20, 40, 20, 40, 20]);
    await sleep(THROW + 150);
    g.tray.querySelectorAll(".lcr-dmov").forEach((d, k) => { if (res[k] !== "•") d.classList.add("hit"); });
    // Mover las monedas, una por dado.
    const parts = [];
    for (const f of res) {
      if (f === "•") { keepSound(); continue; }
      const to = f === "I" ? left(me) : f === "D" ? right(me) : "pot";
      p.chips--; flash(me, "lost");
      await flyCoin(me, to);
      if (to === "pot") { g.pot++; g.potEl.classList.remove("bump"); void g.potEl.offsetWidth; g.potEl.classList.add("bump"); }
      else { g.players[to].chips++; flash(to, "got"); }
      coin(to === "pot");
      drawSeats();
      await sleep(120);
    }
    const counts = { I: 0, C: 0, D: 0, "•": 0 }; res.forEach(f => counts[f]++);
    if (counts.I) parts.push(`⬅ ${counts.I} a ${esc(g.players[left(me)].name)}`);
    if (counts.D) parts.push(`➡ ${counts.D} a ${esc(g.players[right(me)].name)}`);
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
    clearGame();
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
    setupTable(order.map(name => ({ name, chips: START })), 0, rnd(order.length));
    saveGame({ players: g.players, pot: g.pot, turn: g.turn });
  }
  function setupTable(players, pot, turn, msg) {
    const order = players.map(p => p.name);
    g.players = players.map(p => ({ name: p.name, chips: p.chips }));
    g.pot = pot; g.over = false; g.busy = false; g.turn = turn; g.ring = null;
    g.table.querySelectorAll(".lcr-seat, .lcr-fly").forEach(e => e.remove());
    // Con muchos jugadores los asientos se hacen más chicos para que quepan alrededor de la mesa.
    g.table.classList.toggle("many", order.length >= 9 && order.length < 12);
    g.table.classList.toggle("crowd", order.length >= 12);
    g.seatEls = g.players.map((p, i) => {
      const el = document.createElement("div");
      const pos = seatPos(i, g.players.length);
      el.className = "lcr-seat"; el.style.left = pos.x + "%"; el.style.top = pos.y + "%";
      el.style.setProperty("--seat", COLORS[i % COLORS.length]);
      el.innerHTML = `<div class="av">${esc(initials(p.name))}</div><div class="nm">${esc(p.name)}</div><span class="ch"></span>`;
      g.table.appendChild(el);
      return el;
    });
    restDice(Math.min(START, g.players[g.turn].chips));
    g.winEl.classList.remove("on");
    g.btn.disabled = false;
    drawSeats(); turnMsg();
    if (msg) setMsg(msg);
  }

  function open(saved) {
    if (g) return;
    let all;
    if (saved && saved.players) all = saved.names || saved.players.map(p => p.name);
    else {
      saved = null;
      const intro = document.querySelector(".lcr-intro");
      const seen = new Set();
      all = [];
      pick.names.map(x => x.trim()).filter(Boolean).forEach(n => { if (!seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); all.push(n); } });
      const err = intro && intro.querySelector(".lcr-err");
      if (all.length < 3) { if (err) err.textContent = "Escribe al menos 3 jugadores."; return; }
      if (err) err.textContent = "";
    }
    audio();
    if ("speechSynthesis" in window) { try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } }
    const layer = document.createElement("div");
    layer.className = "lcr-layer";
    layer.innerHTML = `<div class="lcr-top"><h2>🎲 LCR</h2><button class="lcr-mute" aria-label="Sonido">${muted ? "🔇" : "🔊"}</button><button class="lcr-x" aria-label="Cerrar">✕</button></div>
      <div class="lcr-tablewrap"><div class="lcr-table"><div class="lcr-felt"></div><div class="lcr-pot"><div class="lbl">Bote</div><div class="n">0</div><div class="coin-pile"></div></div></div></div>
      <div class="lcr-side"><div class="lcr-msg"></div><div class="lcr-tray"></div><button class="lcr-roll">🎲 Lanzar</button></div>
      <div class="lcr-win"><div class="tro">🏆</div><div class="who"></div><div class="pay"></div>
        <div class="btns"><button class="again">🔁 Otra vez</button><button class="leave">Salir</button></div></div>
      <canvas class="lcr-canvas"></canvas>`;
    document.body.appendChild(layer);
    g = { layer, table: layer.querySelector(".lcr-table"), potEl: layer.querySelector(".lcr-pot"), msg: layer.querySelector(".lcr-msg"), tray: layer.querySelector(".lcr-tray"),
      btn: layer.querySelector(".lcr-roll"), winEl: layer.querySelector(".lcr-win"), canvas: layer.querySelector(".lcr-canvas"), names: all, raf: 0 };
    g.btn.addEventListener("click", doRoll);
    layer.querySelector(".lcr-x").addEventListener("click", () => { if (g.over || confirm("¿Terminar la partida? Se pierde el juego en curso.")) { clearGame(); close(); } });
    layer.querySelector(".leave").addEventListener("click", () => { clearGame(); close(); });
    layer.querySelector(".again").addEventListener("click", () => { cancelAnimationFrame(g.raf); g.canvas.getContext("2d").clearRect(0, 0, g.canvas.width, g.canvas.height); newGame(g.names); });
    layer.querySelector(".lcr-mute").addEventListener("click", e => { muted = !muted; e.currentTarget.textContent = muted ? "🔇" : "🔊"; if (muted && "speechSynthesis" in window) speechSynthesis.cancel(); });
    if (saved) { setupTable(saved.players, saved.pot, saved.turn, saved.msg ? saved.msg + "<br><small>↩️ Partida recuperada</small>" : "↩️ Partida recuperada"); }
    else newGame(all);
    keepAwake();
  }
  function close() {
    if (!g) return;
    cancelAnimationFrame(g.raf);
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (wake) { try { wake.release(); } catch (e) { } wake = null; }
    g.layer.remove(); g = null;
  }
  // Al abrir la app: si había una partida a medias (p. ej. se recargó al desbloquear el celular), se reabre sola.
  function resume() { const d = loadGame(); if (d && !g) open(d); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", resume); else resume();
  window.TFLcr = { introHtml, open, close };
})();
