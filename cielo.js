/* Il cielo: lo sfondo stellato di tutta l'app
   e il "Cielo dei sogni", dove ogni sogno è una stella. */

const fermoCielo = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Numero "a caso" ma sempre uguale per lo stesso testo: così ogni stella resta al suo posto
function hash(testo) {
  let h = 2166136261;
  for (let i = 0; i < testo.length; i++) { h ^= testo.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}

// Fase della luna (0 = nuova, 0.5 = piena)
function faseLuna(data = new Date()) {
  const ciclo = 29.530588853;
  const nuova = Date.UTC(2000, 0, 6, 18, 14);
  const giorni = (data.getTime() - nuova) / 86400000;
  return ((giorni % ciclo) + ciclo) % ciclo / ciclo;
}
function nomeFase(f) {
  if (f < .03 || f > .97) return "Luna nuova";
  if (f < .22) return "Luna crescente";
  if (f < .28) return "Primo quarto";
  if (f < .47) return "Gibbosa crescente";
  if (f < .53) return "Luna piena";
  if (f < .72) return "Gibbosa calante";
  if (f < .78) return "Ultimo quarto";
  return "Luna calante";
}

// Disegna la luna con la sua fase
function disegnaLuna(ctx, x, y, r, fase) {
  ctx.save();
  const alone = ctx.createRadialGradient(x, y, r * .8, x, y, r * 3);
  alone.addColorStop(0, "rgba(230,225,255,.25)");
  alone.addColorStop(1, "rgba(230,225,255,0)");
  ctx.fillStyle = alone;
  ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
  // parte in ombra
  ctx.fillStyle = "rgba(40,30,80,.85)";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  // parte illuminata
  const crescente = fase < .5;
  const k = Math.cos(fase * 2 * Math.PI); // 1 nuova, -1 piena
  ctx.fillStyle = "#f2eeff";
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !crescente);
  ctx.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, (k > 0) !== crescente ? false : true);
  ctx.fill();
  // crateri
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgba(180,170,220,.35)";
  [[-.3, -.25, .18], [.25, .2, .14], [-.1, .4, .1], [.35, -.35, .08]].forEach(([a, b, c]) => { ctx.beginPath(); ctx.arc(x + a * r, y + b * r, c * r, 0, Math.PI * 2); ctx.fill(); });
  ctx.restore();
}

/* ---------- Sfondo con stelline che tremolano ---------- */
const Sfondo = (() => {
  const tela = document.getElementById("sfondo");
  const ctx = tela.getContext("2d");
  let stelle = [], w = 0, h = 0, dpr = 1;
  function misura() {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    tela.width = w * dpr; tela.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = hash("sfondo");
    stelle = Array.from({ length: Math.round(w * h / 5000) }, () => ({ x: r() * w, y: r() * h, s: r() * 1.3 + .3, f: r() * 6, v: .5 + r() * 1.5 }));
  }
  function disegna(t) {
    ctx.clearRect(0, 0, w, h);
    for (const s of stelle) {
      const a = .35 + .45 * (fermoCielo ? .5 : (Math.sin(t / 1000 * s.v + s.f) + 1) / 2);
      ctx.fillStyle = `rgba(235,228,255,${a.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, Math.PI * 2); ctx.fill();
    }
    if (!fermoCielo && !document.hidden) requestAnimationFrame(disegna);
  }
  addEventListener("resize", misura);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) requestAnimationFrame(disegna); });
  misura();
  requestAnimationFrame(disegna);
})();

/* ---------- Il cielo dei sogni ---------- */
const CieloSogni = (() => {
  const tela = document.getElementById("tela-cielo");
  const ctx = tela.getContext("2d");
  let w = 0, h = 0, dpr = 1, punti = [], attivo = false, scelta = null, cadente = null, prossimaCadente = 0;
  let alTocco = () => {};
  const fase = faseLuna();

  function misura() {
    const r = tela.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    w = r.width; h = r.height;
    tela.width = w * dpr; tela.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    posiziona();
  }

  function posiziona() {
    const meseOra = oggi().slice(0, 7);
    punti = Dati.sogni.map((s) => {
      const r = hash(s.id);
      const lunghezza = Math.min(1, s.testo.length / 900);
      return {
        s,
        x: 24 + r() * (w - 48),
        y: 175 + r() * (h - 290),
        raggio: 2.2 + lunghezza * 3.2 + (s.lucido ? 1 : 0),
        colore: (EMOZIONE[s.emozione] || { colore: "#f2eeff" }).colore,
        recente: s.data.slice(0, 7) === meseOra,
        fase: r() * 6.28,
        vel: .6 + r() * 1.2
      };
    });
  }

  function stella(x, y, r, colore, luce) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
    g.addColorStop(0, colore);
    g.addColorStop(.25, colore + "88");
    g.addColorStop(1, colore + "00");
    ctx.globalAlpha = luce;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 5, 0, Math.PI * 2); ctx.fill();
    // le quattro punte
    ctx.strokeStyle = colore;
    ctx.lineWidth = .8;
    ctx.beginPath();
    ctx.moveTo(x - r * 3.2, y); ctx.lineTo(x + r * 3.2, y);
    ctx.moveTo(x, y - r * 3.2); ctx.lineTo(x, y + r * 3.2);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(x, y, r * .7, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function disegna(t) {
    if (!attivo) return;
    ctx.clearRect(0, 0, w, h);
    disegnaLuna(ctx, w - 56, 128, 24, fase);

    // costellazione: unisce i sogni con l'etichetta scelta
    if (scelta) {
      const uniti = punti.filter((p) => p.s.etichette.includes(scelta)).sort((a, b) => a.s.data.localeCompare(b.s.data));
      ctx.strokeStyle = "rgba(220,205,255,.45)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      uniti.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const p of punti) {
      const tremolio = fermoCielo ? 1 : .75 + .25 * Math.sin(t / 1000 * p.vel + p.fase);
      let luce = (p.recente ? 1 : .55) * tremolio;
      if (scelta && !p.s.etichette.includes(scelta)) luce *= .2;
      stella(p.x, p.y, p.raggio, p.colore, luce);
    }

    // stella cadente ogni tanto
    if (!fermoCielo) {
      if (!cadente && t > prossimaCadente) {
        cadente = { x: Math.random() * w * .7, y: 70 + Math.random() * h * .3, t0: t };
        prossimaCadente = t + 6000 + Math.random() * 9000;
      }
      if (cadente) {
        const k = (t - cadente.t0) / 900;
        if (k > 1) cadente = null;
        else {
          const x = cadente.x + k * 220, y = cadente.y + k * 90;
          const g = ctx.createLinearGradient(x - 70, y - 28, x, y);
          g.addColorStop(0, "rgba(255,255,255,0)");
          g.addColorStop(1, `rgba(255,255,255,${(1 - k).toFixed(2)})`);
          ctx.strokeStyle = g; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x - 70, y - 28); ctx.lineTo(x, y); ctx.stroke();
        }
      }
    }
    requestAnimationFrame(disegna);
  }

  tela.addEventListener("click", (e) => {
    const r = tela.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let vicino = null, dist = 26;
    for (const p of punti) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < dist) { dist = d; vicino = p; }
    }
    if (vicino) alTocco(vicino.s);
  });
  addEventListener("resize", () => { if (attivo) misura(); });

  return {
    fase,
    accendi() { attivo = true; misura(); requestAnimationFrame(disegna); },
    spegni() { attivo = false; },
    aggiorna() { if (attivo) posiziona(); },
    costellazione(et) { scelta = et; },
    alTocco(fn) { alTocco = fn; }
  };
})();
