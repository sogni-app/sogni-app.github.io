/* Il lettore dei sogni: legge quello che hai scritto (o dettato, o incollato da un'AI)
   e capisce da solo la data, le emozioni, le etichette e se era un sogno lucido.

   Funziona in due modi insieme:
   1. se il testo ha delle righe come "Emozioni: paura, gioia" o "Data: 17 dicembre",
      le usa direttamente (è il formato che chiediamo all'AI);
   2. nel racconto libero cerca le parole che fanno pensare a un'emozione o a un tema
      (es. "volavo" → volare, "mi sono spaventato" → paura), saltando quelle negate
      ("non avevo paura"). */

// Ogni voce: inizi di parola che contano. "=parola" vuol dire "solo questa parola esatta",
// "!inizio" esclude le parole che cominciano così, le frasi con lo spazio si cercano intere.
const PAROLE_EMOZIONI = {
  gioia: "gioi felic content allegr sorris sorrid risat divert entusias bellissim spensierat",
  paura: "paur spavent terror terrific orror incub pauros",
  tristezza: "trist piang pianto lacrim malinc dispiac addolor =dolore delus",
  rabbia: "rabbi arrabb furios furia odiav =odio litig irrit incazz !odor",
  stupore: "stup meravigl incredib sorpres sbalord strabil",
  calma: "calm seren tranquill =pace rilass quiet",
  confusione: "confus bizzarr =strano =strana =strani =strane assurd surreal;senza senso;non capivo;non capisco",
  ansia: "ansi agitat angosc preoccup stress panic oppress;in ansia",
  amore: "amor innamor bacia =bacio =baci abbracc tenerezz affett coccol",
  nostalgia: "nostalg;mi mancava;mi manca;mi mancavano",
  vergogna: "vergogn imbarazz umili",
  disgusto: "disgust schif ribrezz nause vomit",
  solitudine: "solitud abbandon isolat;da solo;da sola;tutto solo;tutta sola;nessuno mi",
  curiosita: "curios esplor scopri indag misterios mister",
  liberta: "liber leggerezz",
  sollievo: "sollie;finalmente;per fortuna;ero salvo;ero salva;mi sono salvato;mi sono salvata"
};

const PAROLE_ETICHETTE = {
  "volare": "volav volai volando =volare =volo =volava fluttu librav planav",
  "scuola": "scuol =classe class! profess =prof maestr compit lezion liceo universit",
  "acqua": "acqu pioggi piov nuot fium =lago =laghi allag annega",
  "paura": "paur incub terror spavent",
  "cadere": "cader cadev cadd cadut precipit",
  "inseguimento": "insegu rincorr braccat",
  "famiglia": "mamma madre =papa padre fratel sorell nonn =zio =zia cugin famigl genitor",
  "amici": "amic",
  "casa": "=casa =case casett appartament =stanza camera cucina salott",
  "animali": "animal =cane =cani cagnol gatt cavall uccell serpent ragn =lupo =lupi =orso =orsi leon tigr pesci =pesce =topo =topi balen delfin insett farfall",
  "viaggio": "viagg vacanz valig partenz",
  "esame": "esam interrogaz verific maturit",
  "lavoro": "lavor uffici colleg riunion",
  "amore": "amor innamor fidanz =bacio =baci bacia",
  "mostri": "mostr demon diavol zombi alien creatur =drago =draghi",
  "morte": "=morte =morto =morta =morti morir muor funeral cadaver uccis uccid ammazz",
  "denti": "dent",
  "nudo": "=nudo =nuda =nudi nudit svestit",
  "ritardo": "ritard =tardi",
  "labirinto": "labirint corridoi;non trovavo l uscita",
  "mare": "=mare =mari spiagg ocean",
  "persone famose": "famos attor attric cantant calciator celebr",
  "scappare": "scapp fugg =fuga",
  "perdersi": "smarr;mi ero perso;mi ero persa;mi sono perso;mi sono persa;non trovavo la strada",
  "bambini": "bambin bimb neonat",
  "ex": "=ex;la mia ex;il mio ex",
  "fuoco": "fuoc fiamm incendi brucia esplos",
  "neve": "=neve nevic ghiacci",
  "montagna": "montagn =monte =monti vetta",
  "bosco": "bosc foresta giungl alber",
  "città": "citta =strada =strade piazz palazz grattaciel",
  "macchina": "macchin =auto guidav incident",
  "aereo": "aere",
  "treno": "tren binari stazion",
  "ospedale": "ospedal medic dottor malat infermier",
  "cibo": "=cibo mangi =cena pranzo colazion torta pizza",
  "soldi": "sold denar lotteri",
  "telefono": "telefon cellular chiamat messagg",
  "sport": "sport partit calcio =gara palestr",
  "musica": "music canzon concert suonav chitarr",
  "spazio": "spazial pianet astronav razzo galass =stelle",
  "fantasmi": "fantasm spettr spirit",
  "magia": "magi incantes streg =mago =maghi superpoter",
  "buio": "=buio =buia oscur tenebr"
};

const NEGAZIONI = new Set(["non", "senza", "nessun", "nessuna", "nessuno", "niente", "mai"]);
const LUCIDO = ["sapevo di sognare", "sapevo che era un sogno", "sapevo che stavo sognando", "accorto di sognare", "accorta di sognare", "accorto che era un sogno", "accorta che era un sogno", "capito che era un sogno", "capito di sognare", "sogno lucido"];

const Lettore = (() => {
  // toglie accenti e maiuscole: "Perché" → "perche"
  const semplice = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const parole = (t) => semplice(t).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);

  // Trasforma "paur spavent =odio !odor;da solo" in regole pronte
  function regole(descrizione) {
    const [voci, ...frasi] = descrizione.split(";");
    const r = { inizi: [], esatte: [], escluse: [], frasi: frasi.map((f) => parole(f).join(" ")) };
    voci.split(" ").filter(Boolean).forEach((v) => {
      if (v.startsWith("=")) r.esatte.push(v.slice(1));
      else if (v.startsWith("!")) r.escluse.push(v.slice(1));
      else if (v.endsWith("!")) r.esatte.push(v.slice(0, -1));
      else r.inizi.push(v);
    });
    return r;
  }
  // Per un'etichetta inventata da te: cerca la parola e le sue varianti ("gelato" → "gelat")
  function regolePerNome(nome) {
    const p = parole(nome);
    if (p.length > 1) return { inizi: [], esatte: [], escluse: [], frasi: [p.join(" ")] };
    const n = p[0] || "";
    return { inizi: n.length > 4 ? [n.slice(0, -1)] : [], esatte: n.length > 4 ? [] : [n], escluse: [], frasi: [] };
  }
  const REG_EMOZIONI = Object.fromEntries(Object.entries(PAROLE_EMOZIONI).map(([k, v]) => [k, regole(v)]));
  const REG_ETICHETTE = Object.fromEntries(Object.entries(PAROLE_ETICHETTE).map(([k, v]) => [k, regole(v)]));

  // Conta le volte che il testo "tocca" una regola, saltando le parole negate
  function trova(token, testoUnito, r) {
    let n = 0;
    token.forEach((t, i) => {
      const ok = r.esatte.includes(t) || (r.inizi.some((x) => t.startsWith(x)) && !r.escluse.some((x) => t.startsWith(x)));
      if (!ok) return;
      const prima = token.slice(Math.max(0, i - 3), i);
      if (prima.some((p) => NEGAZIONI.has(p))) return;
      n++;
    });
    for (const f of r.frasi) {
      const s = ` ${testoUnito} `;
      let k = s.indexOf(` ${f} `);
      while (k !== -1) {
        const prima = s.slice(0, k).trim().split(" ").slice(-2);
        if (!prima.some((p) => NEGAZIONI.has(p)) || f.startsWith("non ")) n++;
        k = s.indexOf(` ${f} `, k + 1);
      }
    }
    return n;
  }

  /* ---------- Date ---------- */
  const MESI_IT = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  const GIORNI_IT = ["domenica", "lunedi", "martedi", "mercoledi", "giovedi", "venerdi", "sabato"];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  function giorniFa(n) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; }

  function leggiData(t) {
    const s = semplice(t);
    let m = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
    if (m) return valida(+m[1], +m[2], +m[3]);
    m = s.match(/\b(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?\b/);
    if (m) return valida(m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : null, +m[2], +m[1]);
    m = s.match(new RegExp(`\\b(\\d{1,2})\\s*(?:°|o)?\\s+(${MESI_IT.join("|")})(?:\\s+(\\d{4}))?`));
    if (m) return valida(m[3] ? +m[3] : null, MESI_IT.indexOf(m[2]) + 1, +m[1]);
    if (/\b(l ?altro ieri|l ?altroieri|altra notte)\b/.test(s)) return iso(giorniFa(2));
    if (/\b(ieri notte|ieri sera|la scorsa notte|notte scorsa)\b/.test(s)) return iso(giorniFa(1));
    if (/\b(stanotte|questa notte|stamattina|oggi)\b/.test(s)) return iso(giorniFa(0));
    if (/\bieri\b/.test(s)) return iso(giorniFa(1));
    m = s.match(new RegExp(`\\b(${GIORNI_IT.join("|")})\\b`));
    if (m) {
      const oggiN = new Date().getDay(), voluto = GIORNI_IT.indexOf(m[1]);
      return iso(giorniFa((oggiN - voluto + 7) % 7 || 7));
    }
    return null;
  }
  function valida(anno, mese, giorno) {
    if (mese < 1 || mese > 12 || giorno < 1 || giorno > 31) return null;
    const oggiD = new Date();
    let a = anno || oggiD.getFullYear();
    let d = new Date(a, mese - 1, giorno, 12);
    if (d.getMonth() !== mese - 1) return null;
    if (!anno && d > oggiD) d = new Date(a - 1, mese - 1, giorno, 12); // "28 dicembre" scritto a gennaio
    if (d > oggiD) return null;
    return iso(d);
  }

  /* ---------- Righe con il campo (formato dell'AI) ---------- */
  const CAMPI = {
    data: ["data", "notte", "quando", "giorno"],
    emozioni: ["emozioni", "emozione", "sentimenti", "sensazioni", "stato d animo"],
    etichette: ["etichette", "etichetta", "temi", "tema", "tag", "argomenti", "parole chiave"],
    lucido: ["sogno lucido", "lucido"],
    testo: ["sogno", "testo", "racconto", "descrizione", "il sogno"],
    titolo: ["titolo"]
  };
  function campoDi(riga) {
    // toglie elenchi puntati e grassetti: "- **Emozioni:** paura" → "emozioni", "paura"
    const pulita = riga.replace(/^[\s>*#\-•·]+/, "").replace(/\*\*/g, "").replace(/__/g, "");
    const m = pulita.match(/^([A-Za-zÀ-ÿ' ]{2,22})\s*[:=]\s*(.*)$/);
    if (!m) return null;
    const nome = parole(m[1]).join(" ");
    for (const [campo, nomi] of Object.entries(CAMPI)) if (nomi.includes(nome)) return { campo, valore: m[2].trim() };
    return null;
  }
  const elenco = (v) => v.split(/[,;/]|\be\b/i).map((x) => x.trim()).filter(Boolean);

  function emozioneDaNome(nome) {
    const n = parole(nome).join(" ");
    const diretta = EMOZIONI.find((e) => parole(e.nome).join(" ") === n || e.id === n);
    if (diretta) return diretta.id;
    for (const [id, r] of Object.entries(REG_EMOZIONI)) if (trova(parole(nome), n, { ...r, frasi: r.frasi })) return id;
    return null;
  }
  function etichettaDaNome(nome, disponibili) {
    const n = parole(nome).join(" ");
    const diretta = disponibili.find((e) => parole(e).join(" ") === n);
    if (diretta) return diretta;
    for (const e of disponibili) {
      const r = REG_ETICHETTE[e] || regolePerNome(e);
      if (trova(parole(nome), n, r)) return e;
    }
    return n.length >= 2 && n.length <= 24 ? n : null; // un'etichetta nuova
  }

  /* ---------- Lettura completa ---------- */
  function leggi(testo, disponibili = []) {
    const ris = { data: null, emozioni: [], etichette: [], lucido: false, testo: "", campi: false, nuove: [] };
    const righe = testo.replace(/\r/g, "").split("\n");
    const racconto = [];
    for (const riga of righe) {
      const c = campoDi(riga);
      if (!c) { racconto.push(riga); continue; }
      ris.campi = true;
      if (c.campo === "testo") { if (c.valore) racconto.push(c.valore); continue; }
      if (c.campo === "data") ris.data = leggiData(c.valore) || ris.data;
      if (c.campo === "emozioni") elenco(c.valore).forEach((x) => { const id = emozioneDaNome(x); if (id && !ris.emozioni.includes(id)) ris.emozioni.push(id); });
      if (c.campo === "etichette") elenco(c.valore).forEach((x) => {
        const e = etichettaDaNome(x, disponibili);
        if (e && !ris.etichette.includes(e)) { ris.etichette.push(e); if (!disponibili.includes(e)) ris.nuove.push(e); }
      });
      if (c.campo === "lucido") ris.lucido = /^(si|sì|yes|vero|lucido)/i.test(semplice(c.valore));
      if (c.campo === "titolo" && c.valore) racconto.unshift(c.valore + "\n");
    }
    ris.testo = racconto.join("\n").replace(/\n{3,}/g, "\n\n").trim();

    // Racconto libero: cerco emozioni, temi, data e sogno lucido nelle parole
    const token = parole(ris.testo);
    const unito = token.join(" ");
    if (!ris.data) ris.data = leggiData(ris.testo);
    if (!ris.lucido) ris.lucido = LUCIDO.some((f) => unito.includes(f));

    const punteggi = Object.entries(REG_EMOZIONI).map(([id, r]) => [id, trova(token, unito, r)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    for (const [id] of punteggi) if (!ris.emozioni.includes(id)) ris.emozioni.push(id);

    for (const e of disponibili) {
      if (ris.etichette.includes(e)) continue;
      const r = REG_ETICHETTE[e] || regolePerNome(e);
      if (trova(token, unito, r)) ris.etichette.push(e);
    }
    return ris;
  }

  // La richiesta da incollare in un'AI insieme al sogno raccontato
  function richiestaPerAI(disponibili) {
    return [
      "Riscrivi il sogno che ti racconto qui sotto in italiano, in prima persona, senza inventare niente e senza commentarlo, esattamente in questo formato:",
      "",
      "Data: (il giorno del sogno, es. 17 dicembre; se non lo dico scrivi \"stanotte\")",
      `Emozioni: (una o più, separate da virgole, scelte tra: ${EMOZIONI.map((e) => e.nome.toLowerCase()).join(", ")})`,
      `Etichette: (i temi del sogno separati da virgole; usa se possibile questi: ${disponibili.join(", ")})`,
      "Sogno lucido: (sì se sapevo di sognare, altrimenti no)",
      "Sogno: (il racconto ordinato e scorrevole)",
      "",
      "Ecco il sogno:",
      ""
    ].join("\n");
  }

  return { leggi, leggiData, richiestaPerAI, semplice };
})();
