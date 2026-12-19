/* Il cuore dell'app: schermate, scrittura, cielo, ricerca. */

const App = (() => {
  const $ = (s) => document.querySelector(s);
  const modulo = $("#modulo"), testo = $("#testo"), data = $("#data"), lucido = $("#lucido");
  let scelte = new Set();      // etichette scelte
  let emozioni = new Set();    // emozioni scelte (anche più di una)
  let inModifica = null;       // id del sogno che stai modificando
  let gestione = false;        // stai eliminando etichette?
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
    confusione: "I sogni sono strani, eh? 🌀",
    ansia: "Respira con me… dentro… fuori… 🌬️",
    amore: "Awww, che sogno dolce 💕",
    nostalgia: "Certi ricordi tornano a trovarci di notte 🌙",
    vergogna: "Tranquillo, resta tra noi due 🤫",
    disgusto: "Bleah! Per fortuna era solo un sogno",
    solitudine: "Ci sono io qui con te, e anche le mie lune 🪐",
    curiosita: "Ooh, e poi? Voglio sapere tutto!",
    liberta: "Che leggerezza! Come fluttuare nello spazio ✨",
    sollievo: "Fiuuu… è andato tutto bene!"
  };
  // Giove ha 7 facce: le emozioni nuove usano la più simile
  const FACCIA = { ansia: "paura", amore: "gioia", nostalgia: "tristezza", vergogna: "confusione", disgusto: "rabbia", solitudine: "tristezza", curiosita: "stupore", liberta: "gioia", sollievo: "calma" };
  const faccia = (id) => FACCIA[id] || id || "neutro";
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

  /* ---------- Scrivi (come nel diario: testo → Controlla → Salva) ---------- */
  const passoTesto = $("#passo-testo"), passoControlla = $("#passo-controlla");

  function mostraPasso(quale) {
    const controlla = quale === "controlla";
    passoTesto.hidden = controlla;
    passoControlla.hidden = !controlla;
    passoControlla.classList.toggle("entra", controlla);
    passoTesto.classList.toggle("entra", !controlla);
    if (!controlla) fermaDettatura();
  }

  // --- Etichette (con elimina e ricrea) ---
  function disegnaEtichette() {
    const box = $("#etichette");
    const tutte = Dati.tutteLeEtichette();
    const uso = {};
    Dati.sogni.forEach((s) => s.etichette.forEach((e) => { uso[e] = (uso[e] || 0) + 1; }));
    // prima quelle scelte, poi quelle che usi di più
    tutte.sort((a, b) => (scelte.has(b) - scelte.has(a)) || ((uso[b] || 0) - (uso[a] || 0)));
    scelte.forEach((e) => { if (!tutte.includes(e)) tutte.unshift(e); });
    box.classList.toggle("in-gestione", gestione);
    box.innerHTML = tutte.map((e) => gestione
      ? `<button type="button" class="pastiglia togli" data-togli="${esc(e)}" aria-label="Elimina ${esc(e)}">${esc(e)} <span aria-hidden="true">×</span></button>`
      : `<button type="button" class="pastiglia" aria-pressed="${scelte.has(e)}" data-e="${esc(e)}">${esc(e)}</button>`).join("");
    const tolte = Dati.standardTolte();
    const boxTolte = $("#tolte");
    boxTolte.hidden = !gestione || !tolte.length;
    boxTolte.innerHTML = tolte.length ? `<p class="suggerimento">Standard eliminate (tocca per ricrearle):</p>
      <div class="pastiglie">${tolte.map((e) => `<button type="button" class="pastiglia piccola ricrea" data-ricrea="${esc(e)}">+ ${esc(e)}</button>`).join("")}</div>
      <button type="button" class="strumento piccolo" id="ricrea-tutte">↺ Ricrea tutte le standard</button>` : "";
  }
  $("#etichette").addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-togli]");
    if (t) {
      const nome = t.dataset.togli;
      Dati.togliEtichetta(nome);
      scelte.delete(nome);
      disegnaEtichette();
      avviso(`Etichetta «${nome}» eliminata`);
      return;
    }
    const b = ev.target.closest("[data-e]");
    if (!b) return;
    const e = b.dataset.e;
    if (scelte.has(e)) scelte.delete(e); else { scelte.add(e); b.classList.add("pop"); }
    b.setAttribute("aria-pressed", scelte.has(e));
  });
  $("#tolte").addEventListener("click", (ev) => {
    if (ev.target.closest("#ricrea-tutte")) { Dati.ripristinaStandard(); disegnaEtichette(); avviso("Etichette standard ricreate ✓"); return; }
    const b = ev.target.closest("[data-ricrea]");
    if (!b) return;
    Dati.aggiungiEtichetta(b.dataset.ricrea);
    disegnaEtichette();
    avviso(`«${b.dataset.ricrea}» è tornata ✓`);
  });
  $("#gestisci-etichette").addEventListener("click", (ev) => {
    gestione = !gestione;
    ev.currentTarget.setAttribute("aria-pressed", gestione);
    ev.currentTarget.querySelector("span").textContent = gestione ? "Fatto" : "Modifica";
    $("#aiuto-gestione").hidden = !gestione;
    disegnaEtichette();
  });
  function aggiungiEtichetta() {
    const campo = $("#nuova-etichetta");
    const nome = campo.value.trim().toLowerCase().slice(0, 24);
    if (!nome) return;
    const eraTolta = Dati.etichetteTolte().includes(nome);
    Dati.aggiungiEtichetta(nome);
    if (!gestione) scelte.add(nome);
    campo.value = "";
    disegnaEtichette();
    if (eraTolta) avviso(`«${nome}» è tornata ✓`);
  }
  $("#aggiungi-etichetta").addEventListener("click", aggiungiEtichetta);
  $("#nuova-etichetta").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); aggiungiEtichetta(); } });

  // --- Emozioni (più di una) ---
  function disegnaEmozioni() {
    $("#emozioni").innerHTML = EMOZIONI.map((e) => `
      <button type="button" aria-pressed="${emozioni.has(e.id)}" data-emo="${e.id}" style="--c:${e.colore}">
        <span class="emoji" aria-hidden="true">${e.emoji}</span><span>${e.nome}</span>
      </button>`).join("");
  }
  function umoreGiove() {
    const l = [...emozioni];
    giove.setUmore(faccia(l[l.length - 1]));
  }
  $("#emozioni").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-emo]");
    if (!b) return;
    const id = b.dataset.emo;
    if (emozioni.has(id)) emozioni.delete(id); else emozioni.add(id);
    b.setAttribute("aria-pressed", emozioni.has(id));
    umoreGiove();
    if (emozioni.has(id)) {
      const f = faccia(id);
      giove.reagisci(f === "paura" ? "trema" : f === "gioia" || f === "stupore" ? "salta" : "annuisci");
      parla(FRASI_EMOZIONE[id]);
      if (giove.box.getBoundingClientRect().bottom < 0) avviso(`🪐 ${FRASI_EMOZIONE[id]}`);
    }
  });

  lucido.addEventListener("change", () => {
    if (lucido.checked) { Giove.scintille(giove, 8, ["✧", "✦"]); parla("Un sogno lucido! Sei un mago dei sogni 🔮"); }
  });

  // --- Lettura dal vivo: mentre scrivi, sotto compare cosa ho capito ---
  function leggiDalVivo() {
    const riga = $("#lettura-viva");
    const t = testo.value.trim();
    riga.hidden = !t;
    if (!t) return;
    const l = Lettore.leggi(t, Dati.tutteLeEtichette());
    const pezzi = [];
    if (l.emozioni.length) pezzi.push(l.emozioni.map((id) => EMOZIONE[id].emoji + " " + EMOZIONE[id].nome.toLowerCase()).join(", "));
    if (l.etichette.length) pezzi.push(l.etichette.map((e) => "#" + e).join(" "));
    if (l.data) pezzi.push("notte del " + dataBella(l.data).replace(/^\S+ /, ""));
    if (l.lucido) pezzi.push("✧ lucido");
    riga.classList.toggle("incerta", !pezzi.length);
    riga.innerHTML = pezzi.length ? `<span class="spunta">✓</span> Ho letto: ${esc(pezzi.join(" · "))}` : "Racconta ancora un po': per ora non riconosco emozioni o temi.";
  }

  let timerScrivi, timerLettura;
  testo.addEventListener("input", () => {
    if (altroTesto && !testo.value.trim()) altroTesto = "";
    mostraRigaIA();
    salvaBozza();
    clearTimeout(timerLettura);
    timerLettura = setTimeout(leggiDalVivo, 250);
    giove.ultimoTocco = Date.now();
    if (giove.dorme) giove.sveglia();
    clearTimeout(timerScrivi);
    timerScrivi = setTimeout(() => { if (testo.value.length > 20 && Math.random() < .5) giove.reagisci("annuisci"); }, 900);
  });

  // --- Incolla ---
  $("#bottone-incolla").addEventListener("click", async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (!t) return avviso("Non c'è niente da incollare");
      testo.value = testo.value.trim() ? testo.value.trimEnd() + "\n\n" + t : t;
      salvaBozza();
      leggiDalVivo();
      giove.reagisci("salta");
      parla("Incollato! Guarda sotto cosa ho capito 👀");
    } catch (e) {
      testo.focus();
      avviso("Tieni premuto nella casella e scegli Incolla");
    }
  });

  // --- Richiesta da dare a un'AI ---
  $("#bottone-ai").addEventListener("click", async () => {
    const r = Lettore.richiestaPerAI(Dati.tutteLeEtichette());
    try {
      await navigator.clipboard.writeText(r);
      parla("Ho copiato la richiesta! Incollala nell'AI, aggiungi il sogno, poi incolla qui la risposta ✨");
      avviso("Richiesta copiata ✓");
    } catch (e) {
      apriTestoDaCopiare(r);
    }
  });
  function apriTestoDaCopiare(r) {
    $("#foglio-contenuto").innerHTML = `<h2 id="foglio-titolo" class="foglio-titolo">Richiesta per l'AI</h2>
      <p class="suggerimento">Tieni premuto sul testo, scegli «Seleziona tutto» e poi «Copia».</p>
      <textarea class="da-copiare" readonly rows="12">${esc(r)}</textarea>`;
    apriFoglio($("#foglio"));
  }

  // --- Dettatura con la voce (riconoscimento vocale di Chrome) ---
  const Riconoscitore = window.SpeechRecognition || window.webkitSpeechRecognition;
  let ascolta = false, riconoscitore = null, provvisorio = "";
  let inAscolto = false;    // c'è un ascolto ancora aperto (dopo Stop arrivano le ultime parole)
  let allaFine = null;      // cosa fare quando sono arrivate
  let primaDiDettare = "";  // quello che c'era già scritto: non va riscritto
  function aggiungiDettato(frase) {
    frase = frase.trim();
    if (!frase) return;
    frase = frase[0].toUpperCase() + frase.slice(1);
    if (!/[.!?…]$/.test(frase)) frase += ".";
    const prima = testo.value.trimEnd();
    testo.value = prima ? prima + " " + frase : frase;
    testo.scrollTop = testo.scrollHeight;
    salvaBozza();
    leggiDalVivo();
  }
  function avviaDettatura() {
    if (!Riconoscitore) {
      avviso("Questo browser non sa trascrivere la voce: usa il microfono della tastiera 🎤");
      return;
    }
    ascolta = true;
    primaDiDettare = testo.value.trimEnd();
    $("#bottone-detta").classList.add("in-ascolto");
    $("#bottone-detta span").textContent = "Stop";
    $("#ascolto").hidden = false;
    $("#ascolto").textContent = "Ti ascolto… racconta il sogno";
    giove.setUmore("stupore");
    parla("Ti ascolto! Racconta pure, scrivo io 🎙️");
    ascoltaAncora();
  }
  // Ogni frase è un ascolto breve: finito uno, ne parte un altro finché non premi Stop
  function ascoltaAncora() {
    if (!ascolta) return;
    riconoscitore = new Riconoscitore();
    riconoscitore.lang = "it-IT";
    riconoscitore.interimResults = true;
    riconoscitore.continuous = false;
    riconoscitore.maxAlternatives = 1;
    provvisorio = "";
    riconoscitore.onresult = (ev) => {
      let fin = "", prov = "";
      for (let i = 0; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) fin += ev.results[i][0].transcript;
        else prov += ev.results[i][0].transcript;
      }
      provvisorio = prov;
      $("#ascolto").textContent = prov ? "… " + prov : "Ti ascolto…";
      if (fin) { aggiungiDettato(fin); provvisorio = ""; giove.reagisci("annuisci"); }
    };
    riconoscitore.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        fermaDettatura();
        avviso("Chrome non ha il permesso del microfono: consentilo dalle impostazioni del sito");
      } else if (ev.error === "network") {
        fermaDettatura();
        avviso("Per dettare serve internet. Senza, usa il microfono della tastiera 🎤");
      } else if (ev.error === "audio-capture") {
        fermaDettatura();
        avviso("Non trovo il microfono");
      }
      // "no-speech" e "aborted": si riparte da soli
    };
    riconoscitore.onend = () => {
      inAscolto = false;
      if (provvisorio) { aggiungiDettato(provvisorio); provvisorio = ""; }
      if (ascolta) setTimeout(ascoltaAncora, 150);
      else finitoDavvero();
    };
    try { riconoscitore.start(); inAscolto = true; } catch (e) { setTimeout(ascoltaAncora, 400); }
  }
  function fermaDettatura() {
    if (!ascolta) return;
    ascolta = false;
    $("#bottone-detta").classList.remove("in-ascolto");
    $("#bottone-detta span").textContent = "Detta";
    $("#ascolto").hidden = true;
    try { riconoscitore && riconoscitore.stop(); } catch (e) { /* già fermo */ }
    umoreGiove();
    if (testo.value.trim()) parla("Fatto! Quando hai finito premi Controlla ✦");
  }
  function finitoDavvero() { const f = allaFine; allaFine = null; if (f) f(); }
  // Dopo Stop le ultime parole arrivano in ritardo: le aspetto (al massimo 3 secondi)
  function dopoLeUltimeParole(cosa) {
    if (!inAscolto) return cosa();
    const r = riconoscitore;
    allaFine = cosa;
    setTimeout(() => {
      if (allaFine !== cosa) return;
      r.onresult = r.onend = r.onerror = null;
      inAscolto = false;
      if (provvisorio) { aggiungiDettato(provvisorio); provvisorio = ""; }
      finitoDavvero();
    }, 3000);
  }
  $("#bottone-detta").addEventListener("click", () => (ascolta ? fermaERiscrivi() : avviaDettatura()));
  if (!Riconoscitore) $("#bottone-detta").classList.add("spento");

  // --- L'IA riscrive il sogno dettato in un testo chiaro ---
  let lavoro = null;         // la riscrittura in corso
  let poiControlla = false;  // hai premuto Controlla mentre l'IA lavorava: ci vado appena finisce
  let altroTesto = "";       // l'altra versione (dettata o riscritta), per poter tornare indietro
  let riscritto = false;     // quella che vedi adesso è la versione dell'IA?

  function mostraRigaIA(stato) {
    const riga = $("#riga-ia");
    riga.hidden = !lavoro && !altroTesto;
    if (riga.hidden) return;
    $("#stato-ia").textContent = lavoro ? stato || "Un attimo…" : riscritto ? "🪄 Riscritto dall'IA" : "Testo di prima";
    $("#azione-ia").textContent = lavoro ? "Lascia com'è" : riscritto ? "↺ Rimetti com'era" : "🪄 Rimetti il riscritto";
  }
  function occupa(stato) {
    lavoro = new AbortController();
    testo.readOnly = true;
    document.querySelectorAll(".strumenti button").forEach((b) => (b.disabled = true));
    mostraRigaIA(stato);
    return lavoro;
  }
  function libera() {
    lavoro = null;
    testo.readOnly = false;
    document.querySelectorAll(".strumenti button").forEach((b) => (b.disabled = false));
    mostraRigaIA();
    if (poiControlla) { poiControlla = false; vaiAControllo(); }
  }
  // Cambi sogno o ricominci: butto via la dettatura e la riscrittura rimaste a metà
  function lasciaStare() {
    if (riconoscitore) {
      riconoscitore.onresult = riconoscitore.onend = riconoscitore.onerror = null;
      try { riconoscitore.abort(); } catch (e) { /* già fermo */ }
    }
    inAscolto = false; provvisorio = ""; allaFine = null; poiControlla = false;
    fermaDettatura();
    altroTesto = ""; riscritto = false;
    if (lavoro) { const l = lavoro; libera(); l.abort(); }
    mostraRigaIA();
  }

  function fermaERiscrivi() {
    const inizio = primaDiDettare;
    const mio = occupa("Finisco di ascoltare…");
    fermaDettatura();
    dopoLeUltimeParole(() => {
      if (lavoro !== mio) return;
      const t = testo.value;
      const dettato = t.startsWith(inizio) ? t.slice(inizio.length).trim() : "";
      if (!dettato) return libera();
      if (!IA.collegata) {
        parla("Fatto! Se vuoi che lo riscriva bene, premi 🪄 Riscrivi e collega l'IA");
        return libera();
      }
      riscrivi(mio, dettato, (nuovo) => (inizio ? inizio + " " : "") + nuovo);
    });
  }
  async function riscrivi(mio, originale, componi) {
    mostraRigaIA("🪄 Sto riscrivendo il sogno…");
    parla("Metto in ordine le tue parole… 🪄");
    try {
      const nuovo = await IA.riscrivi(originale, mio.signal);
      if (lavoro !== mio) return;
      if (mio.signal.aborted) throw Object.assign(new Error("Annullato"), { tipo: "annullato" });
      altroTesto = testo.value;
      testo.value = componi(nuovo);
      riscritto = true;
      testo.scrollTop = 0;
      salvaBozza();
      leggiDalVivo();
      giove.reagisci("salta");
      parla("Ecco il tuo sogno, riscritto per bene ✨ Rileggilo e premi Controlla");
    } catch (e) {
      if (lavoro !== mio) return;
      if (e.tipo === "annullato") parla("Va bene, lascio le tue parole così come sono");
      else {
        parla((e.tipo ? e.message : "Non sono riuscito a riscriverlo.") + " Il tuo testo è rimasto com'era.");
        if (poiControlla) avviso("Non riscritto: puoi riprovare da «Torna al testo»");
      }
    }
    umoreGiove();
    libera();
  }
  $("#bottone-riscrivi").addEventListener("click", () => {
    const t = testo.value.trim();
    if (!IA.collegata) return apriIA();
    if (!t) { parla("Prima racconta il sogno, poi lo riscrivo io 🪄"); return; }
    if (ascolta) return fermaERiscrivi();
    // se il testo ha i campi «Data: … Emozioni: …» riscrivo solo il racconto
    const l = Lettore.leggi(t, Dati.tutteLeEtichette());
    const intero = testo.value;
    const racconto = l.campi && l.testo && intero.includes(l.testo) ? l.testo : t;
    riscrivi(occupa(), racconto, (nuovo) => intero.replace(racconto, () => nuovo));
  });
  $("#azione-ia").addEventListener("click", () => {
    if (lavoro) {
      const l = lavoro;
      if (allaFine) { allaFine = null; inAscolto = false; libera(); }
      l.abort();
      return;
    }
    const adesso = testo.value;
    testo.value = altroTesto;
    altroTesto = adesso;
    riscritto = !riscritto;
    mostraRigaIA();
    salvaBozza();
    leggiDalVivo();
  });

  // --- Collegare l'IA ---
  function apriIA() {
    $("#menu").classList.remove("su");
    $("#menu").hidden = true;
    disegnaIA();
    apriFoglio($("#foglio-ia"));
  }
  function disegnaIA() {
    $("#ia-scollegata").hidden = IA.collegata;
    $("#ia-collegata").hidden = !IA.collegata;
  }
  $("#apri-ia").addEventListener("click", apriIA);
  $("#chiudi-ia").addEventListener("click", chiudiFogli);
  $("#collega-ia").addEventListener("click", async () => {
    const b = $("#collega-ia"), errore = $("#errore-ia");
    b.disabled = true; b.textContent = "Controllo…"; errore.textContent = "";
    try {
      await IA.collega($("#chiave-ia").value);
      $("#chiave-ia").value = "";
      disegnaIA();
      giove.reagisci("festa");
      avviso("IA collegata ✓");
    } catch (e) { errore.textContent = e.tipo ? e.message : "Non sono riuscito a salvare la chiave."; }
    b.disabled = false; b.textContent = "Collega";
  });
  $("#scollega-ia").addEventListener("click", () => { IA.scollega(); disegnaIA(); avviso("IA scollegata"); });

  // --- Controlla: dal testo all'anteprima ---
  $("#controlla").addEventListener("click", () => {
    if (ascolta) fermaERiscrivi();
    if (lavoro) { poiControlla = true; return; }
    vaiAControllo();
  });
  function vaiAControllo() {
    const t = testo.value.trim();
    if (!t) {
      giove.reagisci("trema");
      parla("Scrivi almeno una parola, anche solo «non ricordo» 😅");
      testo.focus();
      return;
    }
    const l = Lettore.leggi(t, Dati.tutteLeEtichette());
    // quello che l'app capisce si aggiunge a quello che avevi già scelto;
    // se modifichi un sogno senza cambiarne il testo, tengo le tue scelte così come sono
    const testoUguale = inModifica && t === (Dati.trova(inModifica) || {}).testo;
    if (!testoUguale) {
      l.emozioni.forEach((id) => emozioni.add(id));
      l.etichette.forEach((e) => { scelte.add(e); if (!Dati.tutteLeEtichette().includes(e)) Dati.aggiungiEtichetta(e); });
      if (l.lucido) lucido.checked = true;
    }
    // la data letta nel testo vale per i sogni nuovi ("stanotte" in un sogno vecchio non deve spostarlo a oggi)
    if (l.data && !inModifica) data.value = l.data;
    else if (!data.value) data.value = oggi();
    testoLetto = l.campi ? l.testo || t : t;
    $("#anteprima-testo").textContent = testoLetto;
    disegnaEmozioni();
    disegnaEtichette();
    umoreGiove();
    mostraPasso("controlla");
    const n = l.emozioni.length + l.etichette.length;
    parla(n ? `Ho trovato ${l.emozioni.length} ${l.emozioni.length === 1 ? "emozione" : "emozioni"} e ${l.etichette.length} ${l.etichette.length === 1 ? "tema" : "temi"}. Controlla e correggi se serve!` : "Non ho riconosciuto molto: scegli tu emozioni ed etichette 😊");
    giove.reagisci(n ? "salta" : "annuisci");
    scrollTo({ top: 0, behavior: "smooth" });
  }
  let testoLetto = "";
  $("#indietro").addEventListener("click", () => { mostraPasso("testo"); scrollTo({ top: 0, behavior: "smooth" }); });

  function salvaBozza() {
    if (inModifica) return; // la bozza vale solo per i sogni nuovi
    Dati.salvaBozza({ testo: testo.value, altro: altroTesto, riscritto });
  }
  function riprendiBozza() {
    const b = Dati.bozza();
    if (!b || !b.testo) return false;
    testo.value = b.testo;
    altroTesto = typeof b.altro === "string" ? b.altro : "";
    riscritto = !!b.riscritto;
    mostraRigaIA();
    leggiDalVivo();
    return true;
  }

  function svuota() {
    lasciaStare();
    inModifica = null;
    testo.value = "";
    data.value = "";
    data.max = oggi();
    scelte = new Set();
    emozioni = new Set();
    lucido.checked = false;
    gestione = false;
    $("#gestisci-etichette").setAttribute("aria-pressed", "false");
    $("#gestisci-etichette span").textContent = "Modifica";
    $("#aiuto-gestione").hidden = true;
    $("#annulla").hidden = true;
    $("#modifica-segno").hidden = true;
    $("#salva").textContent = "Salva il sogno ✦";
    $("#lettura-viva").hidden = true;
    testoLetto = "";
    giove.setUmore("neutro");
    mostraPasso("testo");
  }

  function modifica(id) {
    const s = Dati.trova(id);
    if (!s) return;
    chiudiFogli();
    vai("scrivi");
    svuota();
    inModifica = id;
    testo.value = s.testo;
    data.value = s.data;
    scelte = new Set(s.etichette);
    emozioni = new Set(s.emozioni || []);
    lucido.checked = !!s.lucido;
    umoreGiove();
    leggiDalVivo();
    $("#annulla").hidden = false;
    $("#modifica-segno").hidden = false;
    $("#salva").textContent = "Salva le modifiche ✦";
    parla("Sistemiamo questo sogno ✏️ Poi premi Controlla");
    testo.focus();
  }
  $("#annulla").addEventListener("click", () => {
    svuota();
    riprendiBozza();
    parla(saluto());
  });

  modulo.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const vecchio = inModifica ? Dati.trova(inModifica) : null;
    const sogno = {
      id: inModifica || undefined,
      data: data.value || oggi(),
      testo: testoLetto || testo.value.trim(),
      etichette: [...scelte],
      emozioni: [...emozioni],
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
    setTimeout(() => giove.setUmore("neutro"), 2500);
  });

  /* ---------- Dettaglio di un sogno ---------- */
  function dataBella(d) {
    const [a, m, g] = d.split("-").map(Number);
    const giorno = new Date(a, m - 1, g).toLocaleDateString("it-IT", { weekday: "long" });
    return `${giorno[0].toUpperCase() + giorno.slice(1)} ${g} ${MESI_LUNGHI[m - 1]} ${a}`;
  }
  function apriSogno(s) {
    const emo = (s.emozioni || []).map((id) => EMOZIONE[id]).filter(Boolean);
    $("#foglio-contenuto").innerHTML = `
      <p class="foglio-data">${dataBella(s.data)}</p>
      <h2 id="foglio-titolo" class="foglio-titolo">${emo.length ? emo.map((e) => `<span class="emo-tag" style="--c:${e.colore}"><span class="pallino" style="background:${e.colore}"></span>${e.emoji} ${e.nome}</span>`).join("") : "Sogno"}${s.lucido ? ` <span class="lucido-segno">✧ lucido</span>` : ""}</h2>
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
      (!filtroEmo || (s.emozioni || []).includes(filtroEmo)) &&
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
    if (riprendiBozza()) { parla("Ho tenuto da parte quello che stavi scrivendo ✍️"); }
    else parla(saluto());
    giove.reagisci("saluta");
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  avvia();

  return { mostraCostellazione, gioveTemi };
})();
