/* Giove, la mascotte di Sogni.
   È un disegno (SVG) fatto in codice: fasce che scorrono, occhi che sbattono
   e seguono il dito, quattro lune che gli girano intorno, espressioni diverse
   per ogni emozione, salti, giravolte e un pisolino se lo lasci stare. */

const Giove = (() => {
  const NS = "http://www.w3.org/2000/svg";
  let contatore = 0;
  const tutti = [];
  const fermo = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Colori delle fasce (dal crema al terracotta)
  const FASCE = ["#fbe6c8", "#efc394", "#f7dab4", "#d99460", "#f3d2a6", "#c97c4e", "#f8e1bf", "#e0a571", "#f5d7ae", "#cf8657", "#fae4c4"];

  // Bocche e sopracciglia per ogni umore
  const BOCCHE = {
    neutro:     "M88 128 Q100 138 112 128",
    gioia:      "M84 124 Q100 146 116 124 Q100 132 84 124 Z",
    paura:      "M92 132 Q96 126 100 132 Q104 126 108 132",
    tristezza:  "M88 134 Q100 124 112 134",
    rabbia:     "M88 134 Q100 127 112 134",
    stupore:    "M100 125 m-7 0 a7 9 0 1 0 14 0 a7 9 0 1 0 -14 0",
    calma:      "M88 127 Q100 137 112 127",
    confusione: "M88 130 Q94 125 100 130 Q106 135 112 128",
    dorme:      "M95 130 Q100 134 105 130"
  };
  const CIGLIA = {
    rabbia:     ["M72 92 L90 99", "M128 92 L110 99"],
    tristezza:  ["M74 98 L90 92", "M126 98 L110 92"],
    paura:      ["M74 94 L90 90", "M126 94 L110 90"],
    confusione: ["M74 93 L90 95", "M110 91 L126 97"],
    stupore:    ["M74 88 Q82 84 90 88", "M110 88 Q118 84 126 88"]
  };

  function el(nome, attr = {}, padre) {
    const e = document.createElementNS(NS, nome);
    for (const k in attr) e.setAttribute(k, attr[k]);
    if (padre) padre.appendChild(e);
    return e;
  }

  // Fasce ondulate: due copie una accanto all'altra, così scorrono senza scatti
  function disegnaFasce(g) {
    const alt = 150 / FASCE.length;
    for (let copia = 0; copia < 2; copia++) {
      FASCE.forEach((colore, i) => {
        const y = 25 + i * alt;
        const onda = 2 + (i % 3);
        let d = `M${copia * 200 + 0} ${y}`;
        for (let x = 0; x <= 200; x += 10) d += ` L${copia * 200 + x} ${(y + Math.sin((x / 200) * Math.PI * 4 + i) * onda).toFixed(1)}`;
        d += ` L${copia * 200 + 200} ${y + alt + 6} L${copia * 200} ${y + alt + 6} Z`;
        el("path", { d, fill: colore }, g);
      });
      // piccoli vortici chiari
      el("ellipse", { cx: copia * 200 + 40, cy: 78, rx: 9, ry: 3, fill: "#fff3df", opacity: .7 }, g);
      el("ellipse", { cx: copia * 200 + 150, cy: 112, rx: 7, ry: 2.5, fill: "#fff3df", opacity: .6 }, g);
      el("ellipse", { cx: copia * 200 + 95, cy: 150, rx: 10, ry: 3, fill: "#b86a40", opacity: .35 }, g);
    }
  }

  function crea(contenitore, opzioni = {}) {
    const n = ++contatore;
    const id = (s) => `g${n}-${s}`;
    const box = document.createElement("div");
    box.className = "giove";
    const svg = el("svg", { viewBox: "0 0 240 240", role: "img", "aria-label": "Giove, la mascotte" });
    box.appendChild(svg);

    const defs = el("defs", {}, svg);
    const ombra = el("radialGradient", { id: id("ombra"), cx: "38%", cy: "34%", r: "70%" }, defs);
    el("stop", { offset: "55%", "stop-color": "#000", "stop-opacity": 0 }, ombra);
    el("stop", { offset: "100%", "stop-color": "#2a0f3d", "stop-opacity": .55 }, ombra);
    const luce = el("radialGradient", { id: id("luce"), cx: "35%", cy: "28%", r: "35%" }, defs);
    el("stop", { offset: "0%", "stop-color": "#fff", "stop-opacity": .55 }, luce);
    el("stop", { offset: "100%", "stop-color": "#fff", "stop-opacity": 0 }, luce);
    const alone = el("radialGradient", { id: id("alone") }, defs);
    el("stop", { offset: "60%", "stop-color": "#ffcf8a", "stop-opacity": .35 }, alone);
    el("stop", { offset: "100%", "stop-color": "#ffcf8a", "stop-opacity": 0 }, alone);
    const taglio = el("clipPath", { id: id("taglio") }, defs);
    el("circle", { cx: 100, cy: 100, r: 70 }, taglio);
    const metaSotto = el("clipPath", { id: id("sotto") }, defs);
    el("rect", { x: -20, y: 100, width: 240, height: 140 }, metaSotto);

    // tutto è spostato di 20, così c'è spazio intorno per anelli e lune
    const radice = el("g", { transform: "translate(20 20)" }, svg);
    const tutto = el("g", { class: "g-corpo-tutto" }, radice);
    el("circle", { cx: 100, cy: 100, r: 92, fill: `url(#${id("alone")})`, class: "g-alone" }, tutto);

    const luneDietro = el("g", {}, tutto);
    // anello: metà dietro
    const anello = { cx: 100, cy: 104, rx: 96, ry: 20, transform: "rotate(-12 100 104)", fill: "none" };
    el("ellipse", { ...anello, stroke: "#e9d6ff", "stroke-width": 5, opacity: .35 }, tutto);

    const corpo = el("g", { class: "g-corpo" }, tutto);
    el("circle", { cx: 100, cy: 100, r: 70, fill: "#efc394" }, corpo);
    const dentro = el("g", { "clip-path": `url(#${id("taglio")})` }, corpo);
    const fasce = el("g", { class: "g-fasce" }, dentro);
    disegnaFasce(fasce);
    el("circle", { cx: 100, cy: 100, r: 70, fill: `url(#${id("ombra")})` }, dentro);
    el("circle", { cx: 100, cy: 100, r: 70, fill: `url(#${id("luce")})` }, dentro);

    // anello: metà davanti (solo la parte bassa passa sopra il pianeta)
    const anelloDavanti = el("g", { "clip-path": `url(#${id("sotto")})` }, tutto);
    el("ellipse", { ...anello, stroke: "#e9d6ff", "stroke-width": 5, opacity: .55 }, anelloDavanti);
    el("ellipse", { ...anello, rx: 88, ry: 17, stroke: "#fff", "stroke-width": 1.5, opacity: .35 }, anelloDavanti);

    // Faccia
    const faccia = el("g", { class: "g-faccia" }, corpo);
    el("ellipse", { cx: 70, cy: 120, rx: 10, ry: 6, fill: "#ff8fa3", opacity: .55, class: "g-guancia" }, faccia);
    // la Grande Macchia Rossa fa da guancia destra
    el("ellipse", { cx: 131, cy: 121, rx: 12, ry: 7.5, fill: "#d9573f", opacity: .85, class: "g-guancia" }, faccia);
    el("ellipse", { cx: 131, cy: 121, rx: 7, ry: 4, fill: "#e8735a", opacity: .9 }, faccia);

    const occhi = [];
    for (const x of [82, 118]) {
      const og = el("g", { class: "g-occhio" }, faccia);
      og.style.transformOrigin = `${x}px 106px`;
      el("ellipse", { cx: x, cy: 106, rx: 9, ry: 11, fill: "#2b1640" }, og);
      const pupilla = el("g", {}, og);
      el("circle", { cx: x + 3, cy: 101, r: 3.6, fill: "#fff" }, pupilla);
      el("circle", { cx: x - 3, cy: 110, r: 1.6, fill: "#fff", opacity: .8 }, pupilla);
      occhi.push({ og, pupilla });
    }
    // occhi chiusi (per calma e pisolino)
    const chiusi = el("g", { class: "g-chiusi" }, faccia);
    el("path", { d: "M74 107 Q82 113 90 107", stroke: "#2b1640", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, chiusi);
    el("path", { d: "M110 107 Q118 113 126 107", stroke: "#2b1640", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, chiusi);

    const ciglia = el("g", { class: "g-ciglia" }, faccia);
    const c1 = el("path", { stroke: "#5a2f2a", "stroke-width": 3, "stroke-linecap": "round", fill: "none" }, ciglia);
    const c2 = el("path", { stroke: "#5a2f2a", "stroke-width": 3, "stroke-linecap": "round", fill: "none" }, ciglia);
    const bocca = el("path", { class: "g-bocca", stroke: "#4a1d2c", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" }, faccia);
    const lacrima = el("path", { class: "g-lacrima", d: "M76 116 q-4 7 0 10 q4 -3 0 -10 Z", fill: "#8fd3ff" }, faccia);

    const luneDavanti = el("g", {}, tutto);
    // Io, Europa, Ganimede, Callisto
    const lune = [
      { r: 4.5, colore: "#ffe27a", vel: 1.6, fase: 0, rx: 104, ry: 26 },
      { r: 4, colore: "#e7f0ff", vel: 1.1, fase: 2, rx: 112, ry: 30 },
      { r: 6, colore: "#cfc4e8", vel: .75, fase: 4, rx: 118, ry: 34 },
      { r: 5, colore: "#9e8db8", vel: .5, fase: 5.2, rx: 112, ry: 40 }
    ].map((l) => ({ ...l, nodo: el("circle", { r: l.r, fill: l.colore, class: "g-luna" }, luneDavanti) }));

    // cose che spuntano (zeta, punto di domanda, stelline)
    const extra = document.createElement("div");
    extra.className = "giove-extra";
    box.appendChild(extra);

    contenitore.appendChild(box);

    const g = {
      box, svg, occhi, lune, luneDietro, luneDavanti, bocca, c1, c2, extra,
      umore: "neutro", dorme: false, ultimoTocco: Date.now(), guardaX: 0, guardaY: 0,
      fermo: opzioni.fermo || false,
      setUmore(u) {
        if (!BOCCHE[u]) u = "neutro";
        this.umore = u;
        box.dataset.umore = u;
        bocca.setAttribute("d", BOCCHE[u]);
        bocca.setAttribute("fill", u === "gioia" || u === "stupore" ? "#7a2a3b" : "none");
        const cg = CIGLIA[u];
        c1.setAttribute("d", cg ? cg[0] : "");
        c2.setAttribute("d", cg ? cg[1] : "");
        extra.querySelectorAll(".g-domanda").forEach((x) => x.remove());
        if (u === "confusione") spunta(this, "?", "g-domanda", true);
      },
      reagisci(tipo) { reagisci(this, tipo); },
      sveglia() { sveglia(this); }
    };
    g.setUmore(opzioni.umore || "neutro");
    box.addEventListener("click", () => {
      if (g.dorme) return sveglia(g);
      const mosse = ["salta", "gira", "ride", "saluta"];
      reagisci(g, mosse[Math.floor(Math.random() * mosse.length)]);
      if (opzioni.alTocco) opzioni.alTocco();
    });
    tutti.push(g);
    return g;
  }

  // Fa comparire qualcosa sopra Giove (zeta, stelline, cuori...)
  function spunta(g, testo, classe, resta) {
    const s = document.createElement("span");
    s.className = "g-spunta " + (classe || "");
    s.textContent = testo;
    s.style.setProperty("--dx", (Math.random() * 60 - 30).toFixed(0) + "px");
    s.style.left = (45 + Math.random() * 20) + "%";
    g.extra.appendChild(s);
    if (!resta) setTimeout(() => s.remove(), 1600);
    return s;
  }

  function scintille(g, quante = 10, simboli = ["✦", "✧", "⋆", "★"]) {
    for (let i = 0; i < quante; i++) {
      const s = document.createElement("span");
      s.className = "g-scintilla";
      s.textContent = simboli[i % simboli.length];
      const ang = (i / quante) * Math.PI * 2;
      const dist = 60 + Math.random() * 40;
      s.style.setProperty("--x", Math.cos(ang) * dist + "px");
      s.style.setProperty("--y", Math.sin(ang) * dist + "px");
      s.style.animationDelay = Math.random() * .15 + "s";
      g.extra.appendChild(s);
      setTimeout(() => s.remove(), 1300);
    }
  }

  function reagisci(g, tipo) {
    g.ultimoTocco = Date.now();
    if (g.dorme) sveglia(g);
    const b = g.box;
    b.classList.remove("salta", "gira", "ride", "saluta", "festa", "trema", "annuisci");
    void b.offsetWidth; // fa ripartire l'animazione
    b.classList.add(tipo);
    if (tipo === "festa") { scintille(g, 14); spunta(g, "♥", "g-cuore"); }
    if (tipo === "ride") { spunta(g, "hi hi", "g-risata"); }
    if (tipo === "salta") scintille(g, 6);
    if (tipo === "saluta") spunta(g, "ciao!", "g-risata");
    const prima = g.umore;
    if (tipo === "ride" || tipo === "festa") {
      g.setUmore("gioia");
      setTimeout(() => { if (g.umore === "gioia") g.setUmore(prima === "gioia" ? "gioia" : prima); }, 1400);
    }
    setTimeout(() => b.classList.remove(tipo), 1500);
  }

  function addormenta(g) {
    if (g.dorme || g.fermo) return;
    g.dorme = true;
    g.box.classList.add("dorme");
    g.umoreSveglio = g.umore;
    g.bocca.setAttribute("d", BOCCHE.dorme);
    g.bocca.setAttribute("fill", "none");
    g.zeta = setInterval(() => spunta(g, "z", "g-zeta"), 1100);
  }
  function sveglia(g) {
    if (!g.dorme) return;
    g.dorme = false;
    clearInterval(g.zeta);
    g.box.classList.remove("dorme");
    g.setUmore(g.umoreSveglio || "neutro");
    g.ultimoTocco = Date.now();
    reagisci(g, "trema");
    spunta(g, "!", "g-risata");
  }

  // Gli occhi seguono il dito
  function guarda(x, y) {
    for (const g of tutti) {
      const r = g.box.getBoundingClientRect();
      if (!r.width) continue;
      const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const forza = Math.min(1, d / 200);
      g.guardaX = (dx / d) * 3.5 * forza;
      g.guardaY = (dy / d) * 3 * forza;
    }
  }
  addEventListener("pointermove", (e) => guarda(e.clientX, e.clientY), { passive: true });
  addEventListener("pointerdown", (e) => { guarda(e.clientX, e.clientY); for (const g of tutti) g.ultimoTocco = Date.now(); }, { passive: true });
  addEventListener("keydown", () => { for (const g of tutti) g.ultimoTocco = Date.now(); });

  // Le lune girano, passando davanti e dietro al pianeta
  let tempo = 0, prima = performance.now();
  function ciclo(ora) {
    const dt = Math.min(.05, (ora - prima) / 1000);
    prima = ora;
    if (!fermo) tempo += dt;
    for (const g of tutti) {
      if (!g.box.isConnected || !g.box.offsetParent) continue;
      for (const l of g.lune) {
        const a = tempo * l.vel + l.fase;
        const x = 100 + Math.cos(a) * l.rx, y = 104 + Math.sin(a) * l.ry - Math.cos(a) * 18;
        l.nodo.setAttribute("cx", x.toFixed(1));
        l.nodo.setAttribute("cy", y.toFixed(1));
        const davanti = Math.sin(a) > 0;
        const padre = davanti ? g.luneDavanti : g.luneDietro;
        if (l.nodo.parentNode !== padre) padre.appendChild(l.nodo);
      }
      const gx = g.dorme ? 0 : g.guardaX, gy = g.dorme ? 0 : g.guardaY;
      for (const o of g.occhi) o.pupilla.setAttribute("transform", `translate(${gx.toFixed(1)} ${gy.toFixed(1)})`);
      if (Date.now() - g.ultimoTocco > 25000) addormenta(g);
    }
    requestAnimationFrame(ciclo);
  }
  requestAnimationFrame(ciclo);

  // Sbatte le palpebre ogni tanto, a volte due volte di fila
  function sbatti() {
    for (const g of tutti) {
      if (g.dorme || Math.random() < .3) continue;
      g.box.classList.remove("sbatte");
      void g.box.offsetWidth;
      g.box.classList.add("sbatte");
      if (Math.random() < .25) setTimeout(() => { g.box.classList.remove("sbatte"); void g.box.offsetWidth; g.box.classList.add("sbatte"); }, 260);
    }
    setTimeout(sbatti, 2200 + Math.random() * 2600);
  }
  setTimeout(sbatti, 1500);

  return { crea, scintille };
})();
