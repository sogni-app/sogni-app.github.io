/* La pagina "Temi": grafico dei sogni mese per mese,
   i temi che tornano di più e le emozioni. */

const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const MESI_LUNGHI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

function esc(t) {
  return String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const Temi = (() => {
  let periodo = "mese";
  let meseScelto = null;

  function ultimi12() {
    const d = new Date();
    const lista = [];
    for (let i = 11; i >= 0; i--) {
      const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
      lista.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`);
    }
    return lista;
  }

  function sogniDelPeriodo() {
    const tutti = Dati.sogni;
    if (periodo === "sempre") return tutti;
    const d = new Date();
    const mesi = periodo === "mese" ? 1 : 3;
    const inizio = new Date(d.getFullYear(), d.getMonth() - (mesi - 1), 1);
    const da = `${inizio.getFullYear()}-${String(inizio.getMonth() + 1).padStart(2, "0")}-01`;
    return tutti.filter((s) => s.data >= da);
  }

  function grafico() {
    const mesi = ultimi12();
    const conti = mesi.map((m) => Dati.sogni.filter((s) => s.data.startsWith(m)).length);
    const max = Math.max(4, ...conti);
    const W = 340, H = 170, basso = 140, alto = 18, passo = (W - 16) / 12, larg = passo - 8;
    const tacche = [0, Math.round(max / 2), max];
    let svg = `<svg viewBox="0 0 ${W} ${H}" class="grafico-svg" role="img" aria-label="Sogni scritti negli ultimi 12 mesi">`;
    for (const t of tacche) {
      const y = basso - (t / max) * (basso - alto);
      svg += `<line x1="0" x2="${W - 14}" y1="${y}" y2="${y}" class="griglia"/><text x="${W}" y="${y + 3}" class="tacca" text-anchor="end">${t}</text>`;
    }
    mesi.forEach((m, i) => {
      const n = conti[i];
      const hBar = (n / max) * (basso - alto);
      const x = i * passo + 4;
      const ora = i === 11;
      const sel = meseScelto === m;
      if (n > 0) {
        // barra con angoli arrotondati solo in alto
        const r = Math.min(4, hBar, larg / 2);
        const y = basso - hBar;
        svg += `<path d="M${x} ${basso} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + larg - r} Q${x + larg} ${y} ${x + larg} ${y + r} V${basso} Z" class="colonna${ora ? " ora" : ""}${sel ? " scelta" : ""}"/>`;
        if (sel || ora) svg += `<text x="${x + larg / 2}" y="${y - 5}" class="valore" text-anchor="middle">${n}</text>`;
      }
      const [anno, mm] = m.split("-");
      svg += `<text x="${x + larg / 2}" y="${basso + 15}" class="mese${ora ? " ora" : ""}" text-anchor="middle">${MESI[+mm - 1]}</text>`;
      if (mm === "01" || i === 0) svg += `<text x="${x + larg / 2}" y="${basso + 27}" class="anno" text-anchor="middle">${anno.slice(2)}</text>`;
      // zona da toccare, più grande della barra
      svg += `<rect x="${i * passo}" y="0" width="${passo}" height="${H}" fill="transparent" data-mese="${m}" class="tocco"><title>${MESI_LUNGHI[+mm - 1]} ${anno}: ${n} ${n === 1 ? "sogno" : "sogni"}</title></rect>`;
    });
    svg += "</svg>";
    return { svg, mesi, conti };
  }

  function dettaglioMese(m) {
    if (!m) return `<p class="suggerimento">Tocca un mese per vedere i dettagli.</p>`;
    const [anno, mm] = m.split("-");
    const lista = Dati.sogni.filter((s) => s.data.startsWith(m));
    const top = classifica(lista).slice(0, 3).map(([e]) => `<span class="pastiglia piccola">${esc(e)}</span>`).join(" ");
    return `<p class="dettaglio-mese"><strong>${MESI_LUNGHI[+mm - 1]} ${anno}</strong>: ${lista.length} ${lista.length === 1 ? "sogno" : "sogni"}${top ? ` · temi: ${top}` : ""}</p>`;
  }

  function classifica(lista) {
    const c = {};
    lista.forEach((s) => s.etichette.forEach((e) => { c[e] = (c[e] || 0) + 1; }));
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function frase(lista, top) {
    if (!lista.length) return "Non ci sono ancora sogni in questo periodo. Domattina scrivine uno!";
    if (!top.length) return `Hai scritto ${lista.length} ${lista.length === 1 ? "sogno" : "sogni"}. Aggiungi qualche etichetta e ti dirò quali temi tornano!`;
    const [nome, n] = top[0];
    const quando = periodo === "mese" ? "questo mese" : periodo === "tre" ? "negli ultimi 3 mesi" : "da quando hai iniziato";
    let f = `«${nome}» torna in ${n} ${n === 1 ? "sogno" : "sogni"} su ${lista.length} ${quando}.`;
    const lucidi = lista.filter((s) => s.lucido).length;
    if (lucidi) f += ` E ${lucidi === 1 ? "uno era lucido" : lucidi + " erano lucidi"}! ✨`;
    return f;
  }

  function disegna() {
    const box = document.getElementById("temi-contenuto");
    const lista = sogniDelPeriodo();
    const top = classifica(lista);
    const g = grafico();
    const emo = EMOZIONI.map((e) => ({ ...e, n: lista.filter((s) => (s.emozioni || []).includes(e.id)).length })).filter((e) => e.n).sort((a, b) => b.n - a.n);
    const maxTop = top.length ? top[0][1] : 1;
    const maxEmo = emo.length ? emo[0].n : 1;

    document.getElementById("frase-giove").textContent = frase(lista, top);
    if (App.gioveTemi) App.gioveTemi.setUmore(emo.length ? emo[0].id : "neutro");

    box.innerHTML = `
      <div class="riquadro">
        <h2>Sogni mese per mese</h2>
        <div id="grafico">${g.svg}</div>
        <div id="dettaglio-mese">${dettaglioMese(meseScelto)}</div>
      </div>
      <div class="riquadro">
        <h2>Temi che tornano</h2>
        ${top.length ? `<ol class="classifica">${top.slice(0, 8).map(([e, n], i) => `
          <li style="--i:${i}"><button class="voce" data-etichetta="${esc(e)}"><span class="nome">${esc(e)}</span>
          <span class="traccia"><span class="riempi" style="--w:${(n / maxTop * 100).toFixed(0)}%"></span></span>
          <span class="conto">${n}</span></button></li>`).join("")}</ol>
          <p class="suggerimento">Tocca un tema per vedere la sua costellazione nel cielo.</p>`
          : `<p class="vuoto">Ancora nessuna etichetta in questo periodo.</p>`}
      </div>
      <div class="riquadro">
        <h2>Emozioni</h2>
        ${emo.length ? `<ul class="classifica emo">${emo.map((e, i) => `
          <li style="--i:${i}"><span class="voce"><span class="nome"><span class="pallino" style="background:${e.colore}"></span>${e.emoji} ${e.nome}</span>
          <span class="traccia"><span class="riempi" style="--w:${(e.n / maxEmo * 100).toFixed(0)}%;background:${e.colore}"></span></span>
          <span class="conto">${e.n}</span></span></li>`).join("")}</ul>`
          : `<p class="vuoto">Nessuna emozione segnata in questo periodo.</p>`}
      </div>`;

    box.querySelectorAll(".tocco").forEach((r) => r.addEventListener("click", () => {
      meseScelto = meseScelto === r.dataset.mese ? null : r.dataset.mese;
      disegna();
    }));
    box.querySelectorAll("[data-etichetta]").forEach((b) => b.addEventListener("click", () => App.mostraCostellazione(b.dataset.etichetta)));
  }

  document.querySelectorAll("#periodi button").forEach((b) => b.addEventListener("click", () => {
    periodo = b.dataset.periodo;
    document.querySelectorAll("#periodi button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    disegna();
  }));

  return { disegna };
})();
