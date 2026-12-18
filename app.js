/* Il cuore dell'app: schermate, scrittura, cielo, ricerca. */

const App = (() => {
  const $ = (s) => document.querySelector(s);
  const modulo = $("#modulo"), testo = $("#testo"), data = $("#data"), lucido = $("#lucido");
  let scelte = new Set();      // etichette scelte
  let emozione = "";
  let inModifica = null;       // id del sogno che stai modificando
  let schermata = "scrivi";

  /* ---------- Giove ---------- */
  const giove = Giove.crea($("#posto-giove"), { alTocco: () => parla(frasi(FRASI_TOCCO)) });
  const gioveCielo = Giove.crea($("#posto-giove-cielo"), { alTocco: () => avviso(nomeFase(CieloSogni.fase) + " stanotte 🌙") });
  const gioveTemi = Giove.crea($("#posto-giove-temi"));

  const FRASI_TOCCO = ["Ehi, fa il solletico! 🪐", "Sono il pianeta più grande, ma anche il più coccoloso", "Le mie quattro lune ti salutano!", "Ho una tempesta sulla guancia da 300 anni 😳", "Racconta, racconta!", "Un giorno su di me dura solo 10 ore!"];
  const FRASI_EMOZIONE = {
    gioia: "Che bello! Un sogno felice ☀️",
    paura: "Brr… ora sei sveglio, sei al sicuro 💜",
    tristezza: "Ti abbraccio con i miei anelli 🫂",
    rabbia: "Grrr! Scrivilo e lascialo andare",
    stupore: "Woooow! Racconta tutto!",
    calma: "Mmm, che pace…",
    confusione: "I sogni sono strani, eh? 🌀"
  };
  function frasi(l) { return l[Math.floor(Math.random() * l.length)]; }

  function saluto() {
    const h = new Date().getHours();
    if (h < 5) return "Sei sveglio di notte? Scrivilo prima che svanisca 🌙";
    if (h < 12) return "Buongiorno! Cosa hai sognato stanotte?";
    if (h < 18) return "Ciao! Ti ricordi un sogno di stanotte?";
    return "Buonasera! Domattina ti aspetto qui ✨";
  }

  let timerParla;
  function parla(t) {
    const f = $("#fumetto");
    f.classList.remove("compare");
    void f.offsetWidth;
    f.textContent = t;
    f.classList.add("compare");
    clearTimeout(timerParla);
  }

  /* ---------- Avvisi ---------- */
  let timerAvviso;
  function avviso(t) {
    const a = $("#avviso");
    a.textContent = t;
    a.classList.add("visibile");
    clearTimeout(timerAvviso);
    timerAvviso = setTimeout(() => a.classList.remove("visibile"), 2600);
  }

  /* ---------- Navigazione ---------- */
  function vai(nome) {
    if (nome === schermata) return;
    schermata = nome;
    document.querySelectorAll(".schermata").forEach((s) => s.classList.toggle("attiva", s.id === nome));
    document.querySelectorAll(".barra button").forEach((b) => {
      const si = b.dataset.vai === nome;
      b.classList.toggle("attiva", si);
      if (si) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    if (nome === "cielo") { aggiornaCielo(); CieloSogni.accendi(); } else CieloSogni.spegni();
    if (nome === "temi") Temi.disegna();
    if (nome === "cerca") cerca();
    scrollTo(0, 0);
  }
  document.querySelectorAll(".barra button").forEach((b) => b.addEventListener("click", () => vai(b.dataset.vai)));

  /* ---------- Scrivi ---------- */
  function disegnaEtichette() {
    const box = $("#etichette");
    const tutte = Dati.tutteLeEtichette();
    // prima quelle che usi di più
    const uso = {};
    Dati.sogni.forEach((s) => s.etichette.forEach((e) => { uso[e] = (uso[e] || 0) + 1; }));
    tutte.sort((a, b) => (uso[b] || 0) - (uso[a] || 0));
    scelte.forEach((e) => { if (!tutte.includes(e)) tutte.unshift(e); });
    box.innerHTML = tutte.map((e) => `<button type="button" class="pastiglia" aria-pressed="${scelte.has(e)}" data-e="${esc(e)}">${esc(e)}</button>`).join("");
  }
  $("#etichette").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-e]");
    if (!b) return;
    const e = b.dataset.e;
    if (scelte.has(e)) scelte.delete(e); else { scelte.add(e); b.classList.add("pop"); }
    b.setAttribute("aria-pressed", scelte.has(e));
    salvaBozza();
  });
  function aggiungiEtichetta() {
    const campo = $("#nuova-etichetta");
    const nome = campo.value.trim().toLowerCase().slice(0, 24);
    if (!nome) return;
    Dati.aggiungiEtichetta(nome);
    scelte.add(nome);
    campo.value = "";
    disegnaEtichette();
    salvaBozza();
  }
  $("#aggiungi-etichetta").addEventListener("click", aggiungiEtichetta);
  $("#nuova-etichetta").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); aggiungiEtichetta(); } });

  function disegnaEmozioni() {
    $("#emozioni").innerHTML = EMOZIONI.map((e) => `
      <button type="button" role="radio" aria-checked="${emozione === e.id}" data-emo="${e.id}" style="--c:${e.colore}">
        <span class="emoji" aria-hidden="true">${e.emoji}</span><span>${e.nome}</span>
      </button>`).join("");
  }
  $("#emozioni").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-emo]");
    if (!b) return;
    emozione = emozione === b.dataset.emo ? "" : b.dataset.emo;
    document.querySelectorAll("#emozioni button").forEach((x) => x.setAttribute("aria-checked", x.dataset.emo === emozione));
    giove.setUmore(emozione || "neutro");
    if (emozione) { giove.reagisci(emozione === "paura" ? "trema" : emozione === "gioia" || emozione === "stupore" ? "salta" : "annuisci"); parla(FRASI_EMOZIONE[emozione]); if (giove.box.getBoundingClientRect().bottom < 0) avviso("🪐 " + FRASI_EMOZIONE[emozione]); }
    salvaBozza();
  });

  lucido.addEventListener("change", () => {
    if (lucido.checked) { Giove.scintille(giove, 8, ["✧", "✦"]); parla("Un sogno lucido! Sei un mago dei sogni 🔮"); }
    salvaBozza();
  });

  let timerScrivi;
  testo.addEventListener("input", () => {
    contatore();
    salvaBozza();
    giove.ultimoTocco = Date.now();
    if (giove.dorme) giove.sveglia();
    // mentre scrivi Giove annuisce ogni tanto
    clearTimeout(timerScrivi);
    timerScrivi = setTimeout(() => { if (testo.value.length > 20 && Math.random() < .5) giove.reagisci("annuisci"); }, 900);
  });
  data.addEventListener("change", salvaBozza);

  function contatore() {
    const n = testo.value.trim() ? testo.value.trim().split(/\s+/).length : 0;
    $("#contatore").textContent = n ? `${n} ${n === 1 ? "parola" : "parole"}` : "";
  }

  function salvaBozza() {
    if (inModifica) return; // la bozza vale solo per i sogni nuovi
    Dati.salvaBozza({ testo: testo.value, data: data.value, etichette: [...scelte], emozione, lucido: lucido.checked });
  }

  function svuota() {
    inModifica = null;
    testo.value = "";
    data.value = oggi();
    data.max = oggi();
    scelte = new Set();
    emozione = "";
    lucido.checked = false;
    $("#annulla").hidden = true;
    $("#modifica-segno").hidden = true;
    $("#salva").textContent = "Salva il sogno ✦";
    giove.setUmore("neutro");
    disegnaEtichette();
    disegnaEmozioni();
    contatore();
  }

  function riempi(s) {
    testo.value = s.testo || "";
    data.value = s.data || oggi();
    scelte = new Set(s.etichette || []);
    emozione = s.emozione || "";
    lucido.checked = !!s.lucido;
    giove.setUmore(emozione || "neutro");
    disegnaEtichette();
    disegnaEmozioni();
    contatore();
  }

  function modifica(id) {
    const s = Dati.trova(id);
    if (!s) return;
    chiudiFogli();
    vai("scrivi");
    riempi(s);
    inModifica = id;
    $("#annulla").hidden = false;
    $("#modifica-segno").hidden = false;
    $("#salva").textContent = "Salva le modifiche ✦";
    parla("Sistemiamo questo sogno ✏️");
    testo.focus();
  }
  $("#annulla").addEventListener("click", () => {
    svuota();
    const b = Dati.bozza();
    if (b) riempi(b);
    parla(saluto());
  });

  modulo.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!testo.value.trim()) {
      giove.reagisci("trema");
      parla("Scrivi almeno una parola, anche solo «non ricordo» 😅");
      testo.focus();
      return;
    }
    const vecchio = inModifica ? Dati.trova(inModifica) : null;
    const sogno = {
      id: inModifica || undefined,
      data: data.value || oggi(),
      testo: testo.value.trim(),
      etichette: [...scelte],
      emozione,
      lucido: lucido.checked,
      creato: vecchio ? vecchio.creato : new Date().toISOString()
    };
    try {
      await Dati.salva(sogno);
    } catch (e) {
      giove.reagisci("trema");
      parla("Ops, non sono riuscito a salvarlo. Riprova!");
      return;
    }
    scrollTo({ top: 0, behavior: "smooth" }); // così vedi Giove che festeggia
    const eraModifica = !!inModifica;
    if (!eraModifica) Dati.cancellaBozza();
    svuota();
    giove.setUmore("gioia");
    giove.reagisci("festa");
    const n = Dati.sogni.length;
    parla(eraModifica ? "Fatto! Sogno aggiornato ✨" : n === 1 ? "Il tuo primo sogno! Una stella si è accesa nel cielo ✦" : `Salvato! Hai ${n} stelle nel tuo cielo ✦`);
    setTimeout(() => { if (!emozione) giove.setUmore("neutro"); }, 2500);
  });

  /* ---------- Dettaglio di un sogno ---------- */
  function dataBella(d) {
    const [a, m, g] = d.split("-").map(Number);
    const giorno = new Date(a, m - 1, g).toLocaleDateString("it-IT", { weekday: "long" });
    return `${giorno[0].toUpperCase() + giorno.slice(1)} ${g} ${MESI_LUNGHI[m - 1]} ${a}`;
  }
  function apriSogno(s) {
    const e = EMOZIONE[s.emozione];
    $("#foglio-contenuto").innerHTML = `
      <p class="foglio-data">${dataBella(s.data)}</p>
      <h2 id="foglio-titolo" class="foglio-titolo">${e ? `<span class="pallino grande" style="background:${e.colore}"></span>${e.emoji} ${e.nome}` : "Sogno"}${s.lucido ? ` <span class="lucido-segno">✧ lucido</span>` : ""}</h2>
      <div class="foglio-testo">${esc(s.testo).replace(/\n/g, "<br>")}</div>
      ${s.etichette.length ? `<div class="pastiglie">${s.etichette.map((x) => `<span class="pastiglia piccola">${esc(x)}</span>`).join("")}</div>` : ""}
      <div class="azioni">
        <button class="secondario pericolo" id="cancella-sogno">Cancella</button>
        <button class="principale" id="modifica-sogno">Modifica</button>
      </div>`;
    $("#modifica-sogno").onclick = () => modifica(s.id);
    $("#cancella-sogno").onclick = async (ev) => {
      const b = ev.currentTarget;
      if (!b.dataset.sicuro) { b.dataset.sicuro = "1"; b.textContent = "Tocca ancora per cancellare"; return; }
      await Dati.cancella(s.id);
      chiudiFogli();
      avviso("Sogno cancellato");
      aggiornaTutto();
    };
    apriFoglio($("#foglio"));
  }

  function apriFoglio(f) {
    $("#velo").hidden = false;
    f.hidden = false;
    requestAnimationFrame(() => { $("#velo").classList.add("su"); f.classList.add("su"); });
  }
  function chiudiFogli() {
    $("#velo").classList.remove("su");
    document.querySelectorAll(".foglio").forEach((f) => f.classList.remove("su"));
    setTimeout(() => {
      $("#velo").hidden = true;
      document.querySelectorAll(".foglio").forEach((f) => { if (!f.classList.contains("su")) f.hidden = true; });
    }, 300);
  }
  $("#velo").addEventListener("click", chiudiFogli);
  addEventListener("keydown", (e) => { if (e.key === "Escape") chiudiFogli(); });
  // trascina in giù per chiudere
  document.querySelectorAll(".foglio").forEach((f) => {
    let y0 = null;
    f.addEventListener("touchstart", (e) => { if (f.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    f.addEventListener("touchmove", (e) => { if (y0 !== null && e.touches[0].clientY - y0 > 0) f.style.transform = `translateY(${e.touches[0].clientY - y0}px)`; }, { passive: true });
    f.addEventListener("touchend", (e) => {
      if (y0 === null) return;
      const d = e.changedTouches[0].clientY - y0;
      f.style.transform = "";
      y0 = null;
      if (d > 90) chiudiFogli();
    });
  });

  /* ---------- Cielo ---------- */
  function aggiornaCielo() {
    const n = Dati.sogni.length;
    const mese = Dati.sogni.filter((s) => s.data.startsWith(oggi().slice(0, 7))).length;
    $("#cielo-info").innerHTML = n ? `<strong>${n}</strong> ${n === 1 ? "stella" : "stelle"} · ${mese} questo mese` : "";
    $("#luna-info").textContent = nomeFase(CieloSogni.fase);
    $("#cielo-vuoto").hidden = n > 0;
    $("#legenda").innerHTML = EMOZIONI.map((e) => `<span><span class="pallino" style="background:${e.colore}"></span>${e.nome}</span>`).join("");
    gioveCielo.setUmore(n ? "calma" : "tristezza");
    CieloSogni.aggiorna();
  }
  CieloSogni.alTocco(apriSogno);

  function mostraCostellazione(et) {
    CieloSogni.costellazione(et);
    $("#nome-costellazione").textContent = et;
    $("#costellazione").hidden = false;
    vai("cielo");
    gioveCielo.reagisci("salta");
  }
  $("#chiudi-costellazione").addEventListener("click", () => {
    CieloSogni.costellazione(null);
    $("#costellazione").hidden = true;
  });

  /* ---------- Cerca ---------- */
  let filtroEmo = "", filtroEt = "";
  function disegnaFiltri() {
    $("#filtro-emozioni").innerHTML = EMOZIONI.map((e) => `<button class="pastiglia piccola" aria-pressed="${filtroEmo === e.id}" data-fe="${e.id}"><span class="pallino" style="background:${e.colore}"></span>${e.nome}</button>`).join("");
    const usate = [...new Set(Dati.sogni.flatMap((s) => s.etichette))].sort();
    $("#filtro-etichette").innerHTML = usate.map((e) => `<button class="pastiglia piccola" aria-pressed="${filtroEt === e}" data-ft="${esc(e)}">#${esc(e)}</button>`).join("");
  }
  $("#filtro-emozioni").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-fe]");
    if (!b) return;
    filtroEmo = filtroEmo === b.dataset.fe ? "" : b.dataset.fe;
    cerca();
  });
  $("#filtro-etichette").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-ft]");
    if (!b) return;
    filtroEt = filtroEt === b.dataset.ft ? "" : b.dataset.ft;
    cerca();
  });

  // toglie gli accenti, così "perche" trova anche "perché"
  const semplice = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  function evidenzia(t, parola) {
    if (!parola) return esc(t);
    const s = semplice(t), p = semplice(parola);
    let out = "", i = 0, k;
    while ((k = s.indexOf(p, i)) !== -1) {
      out += esc(t.slice(i, k)) + "<mark>" + esc(t.slice(k, k + p.length)) + "</mark>";
      i = k + p.length;
    }
    return out + esc(t.slice(i));
  }
  function anteprima(t, parola) {
    if (t.length <= 220) return t;
    if (!parola) return t.slice(0, 200) + "…";
    const k = semplice(t).indexOf(semplice(parola));
    if (k < 80) return t.slice(0, 200) + "…";
    return "…" + t.slice(k - 70, k + 130) + "…";
  }

  function cerca() {
    disegnaFiltri();
    const parola = $("#parola").value.trim();
    const p = semplice(parola);
    const lista = Dati.sogni.filter((s) =>
      (!filtroEmo || s.emozione === filtroEmo) &&
      (!filtroEt || s.etichette.includes(filtroEt)) &&
      (!p || semplice(s.testo).includes(p) || s.etichette.some((e) => semplice(e).includes(p))));
    const filtri = parola || filtroEmo || filtroEt;
    $("#risultati-conto").textContent = !Dati.sogni.length ? "" : filtri ? `${lista.length} ${lista.length === 1 ? "sogno trovato" : "sogni trovati"}` : `Tutti i tuoi ${lista.length} sogni`;
    if (!Dati.sogni.length) {
      $("#risultati").innerHTML = `<p class="vuoto">Qui troverai i tuoi sogni. Scrivi il primo da «Scrivi» 🪐</p>`;
      return;
    }
    $("#risultati").innerHTML = lista.slice(0, 200).map((s, i) => {
      const e = EMOZIONE[s.emozione];
      return `<button class="scheda" data-id="${s.id}" style="--c:${e ? e.colore : "#f2eeff"};--i:${Math.min(i, 12)}">
        <span class="scheda-testa"><span class="pallino" style="background:${e ? e.colore : "#f2eeff"}"></span>${dataBella(s.data)}${s.lucido ? " · ✧" : ""}</span>
        <span class="scheda-testo">${evidenzia(anteprima(s.testo, parola), parola)}</span>
        ${s.etichette.length ? `<span class="scheda-etichette">${s.etichette.map((x) => `#${evidenzia(x, parola)}`).join(" ")}</span>` : ""}
      </button>`;
    }).join("") || `<p class="vuoto">Nessun sogno con queste parole. Giove ha cercato ovunque! 🔭</p>`;
  }
  let timerCerca;
  $("#parola").addEventListener("input", () => { clearTimeout(timerCerca); timerCerca = setTimeout(cerca, 150); });
  $("#risultati").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-id]");
    if (b) apriSogno(Dati.trova(b.dataset.id));
  });

  /* ---------- Menu e copie ---------- */
  $("#apri-menu").addEventListener("click", () => {
    const n = Dati.sogni.length;
    $("#info-conto").textContent = `Hai ${n} ${n === 1 ? "sogno" : "sogni"} salvati.`;
    apriFoglio($("#menu"));
  });
  $("#chiudi-menu").addEventListener("click", chiudiFogli);
  $("#esporta").addEventListener("click", () => {
    if (!Dati.sogni.length) return avviso("Non ci sono ancora sogni da copiare");
    Dati.esporta();
    avviso("Copia scaricata ✓");
  });
  $("#ripristina").addEventListener("change", async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    try {
      const n = await Dati.ripristina(f);
      chiudiFogli();
      aggiornaTutto();
      avviso(`Ripristinati ${n} sogni ✓`);
      giove.reagisci("festa");
    } catch (e) {
      avviso(e.message || "Non sono riuscito a leggere la copia");
    }
  });

  function aggiornaTutto() {
    disegnaEtichette();
    if (schermata === "cielo") aggiornaCielo();
    if (schermata === "temi") Temi.disegna();
    if (schermata === "cerca") cerca();
  }

  /* ---------- Avvio ---------- */
  async function avvia() {
    try { await Dati.carica(); }
    catch (e) { avviso("Non riesco ad aprire i sogni salvati"); }
    svuota();
    const b = Dati.bozza();
    if (b && (b.testo || (b.etichette && b.etichette.length))) { riempi(b); parla("Ho tenuto da parte quello che stavi scrivendo ✍️"); }
    else parla(saluto());
    giove.reagisci("saluta");
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  avvia();

  return { mostraCostellazione, gioveTemi };
})();
