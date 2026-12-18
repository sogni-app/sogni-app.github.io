/* Dove stanno i sogni: tutto resta nel telefono.
   I sogni vanno in IndexedDB (un piccolo database del browser);
   la bozza e le etichette create da te in localStorage. */

const EMOZIONI = [
  { id: "gioia", nome: "Gioia", emoji: "😊", colore: "#ffd36e" },
  { id: "paura", nome: "Paura", emoji: "😨", colore: "#a48bff" },
  { id: "tristezza", nome: "Tristezza", emoji: "😢", colore: "#6fb6ff" },
  { id: "rabbia", nome: "Rabbia", emoji: "😠", colore: "#ff7b7b" },
  { id: "stupore", nome: "Stupore", emoji: "😲", colore: "#ff9de2" },
  { id: "calma", nome: "Calma", emoji: "😌", colore: "#7fe3c4" },
  { id: "confusione", nome: "Confusione", emoji: "😵‍💫", colore: "#f6a35e" },
  { id: "ansia", nome: "Ansia", emoji: "😰", colore: "#c9d46a" },
  { id: "amore", nome: "Amore", emoji: "🥰", colore: "#ff6fa8" },
  { id: "nostalgia", nome: "Nostalgia", emoji: "🥹", colore: "#d9b38c" },
  { id: "vergogna", nome: "Vergogna", emoji: "😳", colore: "#ffb3a1" },
  { id: "disgusto", nome: "Disgusto", emoji: "🤢", colore: "#9ccf5a" },
  { id: "solitudine", nome: "Solitudine", emoji: "😶", colore: "#8aa0c8" },
  { id: "curiosita", nome: "Curiosità", emoji: "🤔", colore: "#5fd0ff" },
  { id: "liberta", nome: "Libertà", emoji: "🕊️", colore: "#b8f2ff" },
  { id: "sollievo", nome: "Sollievo", emoji: "😮‍💨", colore: "#e6e0ff" }
];
const EMOZIONE = Object.fromEntries(EMOZIONI.map((e) => [e.id, e]));

const ETICHETTE_BASE = ["volare", "scuola", "acqua", "paura", "cadere", "inseguimento", "famiglia", "amici", "casa", "animali", "viaggio", "esame", "lavoro", "amore", "mostri", "morte", "denti", "nudo", "ritardo", "labirinto", "mare", "persone famose",
  "scappare", "perdersi", "bambini", "ex", "fuoco", "neve", "montagna", "bosco", "città", "macchina", "aereo", "treno", "ospedale", "cibo", "soldi", "telefono", "sport", "musica", "spazio", "fantasmi", "magia", "buio"];

const Dati = (() => {
  const K_ETICHETTE = "sogni.etichette";
  const K_BOZZA = "sogni.bozza";
  const K_TOLTE = "sogni.etichette-tolte";   // etichette che hai eliminato (anche quelle standard)
  const leggiLista = (k) => { try { const l = JSON.parse(localStorage.getItem(k)); return Array.isArray(l) ? l.filter((x) => typeof x === "string") : []; } catch (e) { return []; } };
  const scriviLista = (k, l) => { try { localStorage.setItem(k, JSON.stringify(l)); } catch (e) { /* pazienza */ } };

  // I sogni salvati prima avevano una sola emozione: ora sono un elenco
  function emozioniDi(s) {
    const l = Array.isArray(s.emozioni) ? s.emozioni : (s.emozione ? [s.emozione] : []);
    return [...new Set(l.filter((x) => EMOZIONE[x]))];
  }
  let db;
  let sogni = [];

  function apri() {
    if (db) return db;
    db = new Promise((ok, ko) => {
      const r = indexedDB.open("sogni", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("sogni", { keyPath: "id" });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    return db;
  }
  async function op(modo, fn) {
    const d = await apri();
    return new Promise((ok, ko) => {
      const t = d.transaction("sogni", modo);
      const req = fn(t.objectStore("sogni"));
      let ris;
      if (req) req.onsuccess = () => { ris = req.result; };
      t.oncomplete = () => ok(ris);
      t.onerror = () => ko(t.error);
      t.onabort = () => ko(t.error);
    });
  }
  function ordina() {
    sogni.sort((a, b) => (b.data + b.creato).localeCompare(a.data + a.creato));
  }

  // Controlla che un sogno abbia la forma giusta (serve anche per le copie)
  function pulisci(s) {
    if (!s || typeof s !== "object" || typeof s.testo !== "string") return null;
    const data = /^\d{4}-\d{2}-\d{2}$/.test(s.data) ? s.data : oggi();
    const emozioni = emozioniDi(s);
    return {
      id: typeof s.id === "string" && s.id ? s.id : nuovoId(),
      data,
      testo: s.testo.slice(0, 20000),
      etichette: Array.isArray(s.etichette) ? [...new Set(s.etichette.filter((x) => typeof x === "string").map((x) => x.trim().toLowerCase().slice(0, 24)).filter(Boolean))] : [],
      emozioni,
      emozione: emozioni[0] || "",   // la prima: dà il colore alla stella nel cielo
      lucido: !!s.lucido,
      creato: typeof s.creato === "string" ? s.creato : new Date().toISOString(),
      modificato: new Date().toISOString()
    };
  }

  function nuovoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  return {
    get sogni() { return sogni; },
    async carica() {
      try { sogni = (await op("readonly", (s) => s.getAll())) || []; }
      catch (e) { sogni = []; throw e; }
      sogni.forEach((s) => { s.emozioni = emozioniDi(s); s.emozione = s.emozioni[0] || ""; });
      ordina();
      return sogni;
    },
    async salva(s) {
      const pulito = pulisci(s);
      await op("readwrite", (st) => st.put(pulito));
      sogni = sogni.filter((x) => x.id !== pulito.id);
      sogni.push(pulito);
      ordina();
      return pulito;
    },
    async cancella(id) {
      await op("readwrite", (st) => st.delete(id));
      sogni = sogni.filter((x) => x.id !== id);
    },
    trova(id) { return sogni.find((s) => s.id === id); },

    etichetteMie() { return leggiLista(K_ETICHETTE); },
    etichetteTolte() { return leggiLista(K_TOLTE); },
    // Crea (o ricrea) un'etichetta: se l'avevi eliminata, torna
    aggiungiEtichetta(nome) {
      scriviLista(K_TOLTE, this.etichetteTolte().filter((x) => x !== nome));
      const l = this.etichetteMie();
      if (!l.includes(nome) && !ETICHETTE_BASE.includes(nome)) { l.push(nome); scriviLista(K_ETICHETTE, l); }
    },
    // Elimina un'etichetta dall'elenco (anche una standard). I sogni già salvati la tengono.
    togliEtichetta(nome) {
      scriviLista(K_ETICHETTE, this.etichetteMie().filter((x) => x !== nome));
      const t = this.etichetteTolte();
      if (!t.includes(nome)) { t.push(nome); scriviLista(K_TOLTE, t); }
    },
    standardTolte() { const t = this.etichetteTolte(); return ETICHETTE_BASE.filter((e) => t.includes(e)); },
    ripristinaStandard() { const base = new Set(ETICHETTE_BASE); scriviLista(K_TOLTE, this.etichetteTolte().filter((x) => !base.has(x))); },
    tutteLeEtichette() {
      const usate = new Set(sogni.flatMap((s) => s.etichette));
      const tolte = new Set(this.etichetteTolte());
      return [...new Set([...ETICHETTE_BASE, ...this.etichetteMie(), ...usate])].filter((e) => !tolte.has(e));
    },

    bozza() { try { return JSON.parse(localStorage.getItem(K_BOZZA)); } catch (e) { return null; } },
    salvaBozza(b) { try { localStorage.setItem(K_BOZZA, JSON.stringify(b)); } catch (e) { /* pazienza */ } },
    cancellaBozza() { localStorage.removeItem(K_BOZZA); },

    // Copia di sicurezza: un file da tenere al sicuro
    esporta() {
      const copia = { app: "sogni", versione: 2, esportato: new Date().toISOString(), etichette: this.etichetteMie(), tolte: this.etichetteTolte(), sogni };
      const blob = new Blob([JSON.stringify(copia, null, 1)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `sogni-copia-${oggi()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    async ripristina(file) {
      const testo = await file.text();
      let copia;
      try { copia = JSON.parse(testo); } catch (e) { throw new Error("Il file non è una copia di Sogni"); }
      if (!copia || copia.app !== "sogni" || !Array.isArray(copia.sogni)) throw new Error("Il file non è una copia di Sogni");
      const nuovi = copia.sogni.map(pulisci).filter(Boolean);
      await op("readwrite", (st) => { nuovi.forEach((s) => st.put(s)); });
      if (Array.isArray(copia.etichette)) copia.etichette.forEach((e) => typeof e === "string" && this.aggiungiEtichetta(e.trim().toLowerCase().slice(0, 24)));
      if (Array.isArray(copia.tolte)) copia.tolte.forEach((e) => typeof e === "string" && this.togliEtichetta(e));
      await this.carica();
      return nuovi.length;
    }
  };
})();

function oggi() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
