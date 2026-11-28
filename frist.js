// Fristenrechner für Bescheide: Rechenlogik (ES-Modul, keine Abhängigkeiten).
// Rechtsgrundlagen und offene Punkte: siehe RECHT.md im selben Ordner.
// Alle Daten sind reine Kalendertage. Intern wird ein Date auf 12:00 UTC benutzt,
// damit Zeitzonen und Sommerzeit nichts verschieben.

export const JAHR_MIN = 2024;
export const JAHR_MAX = 2030;
export const STICHTAG_VIER_TAGE = '2025-01-01';

export const LAENDER = {
  BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg',
  HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern',
  NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz',
  SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein',
  TH: 'Thüringen',
};

export const ARTEN = {
  allgemein: 'Behörde allgemein',
  sozial: 'Jobcenter, Sozialbehörde, Krankenkasse, Rentenversicherung',
  finanz: 'Finanzamt',
};

export const WEGE = {
  post: 'Brief per Post',
  persoenlich: 'persönlich übergeben',
  elektronisch: 'elektronisch übermittelt (z. B. E-Mail)',
  abruf: 'Online-Postfach / Portal zum Abruf (z. B. ELSTER, Jobcenter.digital)',
};

const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

// ---------- Datumshilfen ----------

export function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
  if (!m) throw new Error('Ungültiges Datum: ' + s);
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d, 12));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    throw new Error('Ungültiges Datum: ' + s);
  }
  return dt;
}

export function iso(dt) {
  const p = (n) => String(n).padStart(2, '0');
  return dt.getUTCFullYear() + '-' + p(dt.getUTCMonth() + 1) + '-' + p(dt.getUTCDate());
}

export function deutsch(dt) {
  const p = (n) => String(n).padStart(2, '0');
  return WOCHENTAGE[dt.getUTCDay()] + ', ' + p(dt.getUTCDate()) + '.' + p(dt.getUTCMonth() + 1) + '.' + dt.getUTCFullYear();
}

function ymd(y, m, d) { return new Date(Date.UTC(y, m - 1, d, 12)); }

export function plusTage(dt, n) {
  const r = new Date(dt.getTime());
  r.setUTCDate(r.getUTCDate() + n);
  return r;
}

// § 188 Abs. 2 und 3 BGB: gleiche Tageszahl im Zielmonat, sonst Monatsletzter.
export function plusMonate(dt, n) {
  const y = dt.getUTCFullYear(), m = dt.getUTCMonth(), d = dt.getUTCDate();
  const zielJahr = y + Math.floor((m + n) / 12);
  const zielMonat = (m + n) % 12;
  const letzter = new Date(Date.UTC(zielJahr, zielMonat + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(zielJahr, zielMonat, Math.min(d, letzter), 12));
}

// ---------- Feiertage ----------

// Ostersonntag nach der anonymen gregorianischen Osterformel (Meeus/Jones/Butcher).
export function ostersonntag(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31);
  const tag = ((h + l - 7 * m + 114) % 31) + 1;
  return ymd(y, monat, tag);
}

// Mittwoch vor dem 23. November.
function bussUndBettag(y) {
  const d = ymd(y, 11, 22);
  return plusTage(d, -((d.getUTCDay() - 3 + 7) % 7));
}

const ALLE = Object.keys(LAENDER);

// Landesweite gesetzliche Feiertage. Liste nicht gegen die Landesgesetze geprüft (RECHT.md, Abschnitt 4).
const REGELN = [
  { name: 'Neujahr', tag: (y) => ymd(y, 1, 1), laender: ALLE },
  { name: 'Heilige Drei Könige', tag: (y) => ymd(y, 1, 6), laender: ['BW', 'BY', 'ST'] },
  { name: 'Internationaler Frauentag', tag: (y) => ymd(y, 3, 8), laender: ['BE'] },
  { name: 'Internationaler Frauentag', tag: (y) => ymd(y, 3, 8), laender: ['MV'], ab: 2023 },
  { name: 'Karfreitag', tag: (y, o) => plusTage(o, -2), laender: ALLE },
  { name: 'Ostermontag', tag: (y, o) => plusTage(o, 1), laender: ALLE },
  { name: 'Tag der Arbeit', tag: (y) => ymd(y, 5, 1), laender: ALLE },
  { name: '80. Jahrestag der Befreiung (einmalig)', tag: (y) => ymd(y, 5, 8), laender: ['BE'], nur: [2025] },
  { name: 'Christi Himmelfahrt', tag: (y, o) => plusTage(o, 39), laender: ALLE },
  { name: 'Pfingstmontag', tag: (y, o) => plusTage(o, 50), laender: ALLE },
  { name: 'Fronleichnam', tag: (y, o) => plusTage(o, 60), laender: ['BW', 'BY', 'HE', 'NW', 'RP', 'SL'] },
  { name: 'Mariä Himmelfahrt', tag: (y) => ymd(y, 8, 15), laender: ['SL'] },
  { name: 'Weltkindertag', tag: (y) => ymd(y, 9, 20), laender: ['TH'] },
  { name: 'Tag der Deutschen Einheit', tag: (y) => ymd(y, 10, 3), laender: ALLE },
  { name: 'Reformationstag', tag: (y) => ymd(y, 10, 31), laender: ['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH'] },
  { name: 'Allerheiligen', tag: (y) => ymd(y, 11, 1), laender: ['BW', 'BY', 'NW', 'RP', 'SL'] },
  { name: 'Buß- und Bettag', tag: (y) => bussUndBettag(y), laender: ['SN'] },
  { name: '1. Weihnachtstag', tag: (y) => ymd(y, 12, 25), laender: ALLE },
  { name: '2. Weihnachtstag', tag: (y) => ymd(y, 12, 26), laender: ALLE },
];

// Nur in Teilen des Landes Feiertag: Der Rechner verschiebt hier NICHT (vorsichtig), gibt aber einen Hinweis.
const TEIL_REGELN = [
  { name: 'Fronleichnam (nur in einzelnen Gemeinden)', tag: (y, o) => plusTage(o, 60), laender: ['SN', 'TH'] },
  { name: 'Mariä Himmelfahrt (nur in Gemeinden mit überwiegend katholischer Bevölkerung)', tag: (y) => ymd(y, 8, 15), laender: ['BY'] },
  { name: 'Augsburger Friedensfest (nur Stadt Augsburg)', tag: (y) => ymd(y, 8, 8), laender: ['BY'] },
];

function sammle(regeln, y, land) {
  if (!LAENDER[land]) throw new Error('Unbekanntes Bundesland: ' + land);
  const o = ostersonntag(y);
  const map = new Map();
  for (const r of regeln) {
    if (!r.laender.includes(land)) continue;
    if (r.ab && y < r.ab) continue;
    if (r.nur && !r.nur.includes(y)) continue;
    map.set(iso(r.tag(y, o)), r.name);
  }
  return map;
}

// Map ISO-Datum -> Name, landesweite Feiertage.
export function feiertage(y, land) { return sammle(REGELN, y, land); }
export function teilFeiertage(y, land) { return sammle(TEIL_REGELN, y, land); }

export function feiertagName(dt, land) { return feiertage(dt.getUTCFullYear(), land).get(iso(dt)) || null; }
export function teilFeiertagName(dt, land) { return teilFeiertage(dt.getUTCFullYear(), land).get(iso(dt)) || null; }

export function istWerktag(dt, land) {
  const w = dt.getUTCDay();
  return w !== 0 && w !== 6 && !feiertagName(dt, land);
}

function grund(dt, land) {
  const w = dt.getUTCDay();
  if (w === 6) return 'ein Samstag';
  if (w === 0) return 'ein Sonntag';
  const f = feiertagName(dt, land);
  return f ? 'ein Feiertag (' + f + ')' : null;
}

// Nächster Werktag ab einschließlich dt. Liefert {datum, uebersprungen:[Texte]}.
export function naechsterWerktag(dt, land) {
  let d = dt;
  const uebersprungen = [];
  while (!istWerktag(d, land)) {
    uebersprungen.push(deutsch(d) + ' ist ' + grund(d, land));
    d = plusTage(d, 1);
  }
  return { datum: d, uebersprungen };
}

// ---------- Hauptberechnung ----------

const NORM = {
  allgemein: {
    post: '§ 41 Abs. 2 Satz 1 VwVfG', elektronisch: '§ 41 Abs. 2 Satz 2 VwVfG', abruf: '§ 41 Abs. 2a Satz 3 VwVfG',
    persoenlich: '§ 41 Abs. 1 VwVfG', berechnung: '§ 31 Abs. 1 VwVfG i. V. m. §§ 187 Abs. 1, 188 Abs. 2 und 3 BGB',
    wochenende: '§ 31 Abs. 3 VwVfG, § 193 BGB', monat: '§ 70 Abs. 1 VwGO', jahr: '§ 58 Abs. 2 VwGO (i. V. m. § 70 Abs. 2 VwGO)',
    rechtsbehelf: 'Widerspruch',
  },
  sozial: {
    post: '§ 37 Abs. 2 Satz 1 SGB X', elektronisch: '§ 37 Abs. 2 Satz 2 SGB X', abruf: '§ 37 Abs. 2a Satz 4 SGB X',
    persoenlich: '§ 37 Abs. 1 SGB X', berechnung: '§ 26 Abs. 1 SGB X i. V. m. §§ 187 Abs. 1, 188 Abs. 2 und 3 BGB',
    wochenende: '§ 26 Abs. 3 SGB X, § 193 BGB', monat: '§ 84 Abs. 1 SGG', jahr: '§ 66 Abs. 2 SGG (i. V. m. § 84 Abs. 2 SGG)',
    rechtsbehelf: 'Widerspruch',
  },
  finanz: {
    post: '§ 122 Abs. 2 Nr. 1 AO', elektronisch: '§ 122 Abs. 2a AO', abruf: '§ 122a Abs. 4 AO',
    persoenlich: '§ 122 Abs. 1 AO', berechnung: '§ 108 Abs. 1 AO i. V. m. §§ 187 Abs. 1, 188 Abs. 2 und 3 BGB',
    wochenende: '§ 108 Abs. 3 AO', monat: '§ 355 Abs. 1 Satz 1 AO', jahr: '§ 356 Abs. 2 AO',
    rechtsbehelf: 'Einspruch',
  },
};

/**
 * @param {object} e
 * @param {'allgemein'|'sozial'|'finanz'} e.art
 * @param {string} e.datum  ISO-Datum: Absendung / Übergabe / Abruf (VwVfG-Portal) / Bereitstellung bzw. Benachrichtigung
 * @param {'post'|'persoenlich'|'elektronisch'|'abruf'} e.weg
 * @param {string} e.land   Kürzel des Bundeslands der Behörde
 * @param {'ja'|'nein'|'unklar'} e.belehrung
 */
export function berechne(e) {
  const n = NORM[e.art];
  if (!n) throw new Error('Unbekannte Art des Bescheids: ' + e.art);
  if (!WEGE[e.weg]) throw new Error('Unbekannter Zustellweg: ' + e.weg);
  if (!LAENDER[e.land]) throw new Error('Unbekanntes Bundesland: ' + e.land);
  if (!['ja', 'nein', 'unklar'].includes(e.belehrung)) throw new Error('Angabe zur Belehrung fehlt');
  const start = parseISO(e.datum);
  const y = start.getUTCFullYear();
  if (y < JAHR_MIN || y > JAHR_MAX) {
    throw new Error('Der Rechner ist nur für Daten von ' + JAHR_MIN + ' bis ' + JAHR_MAX + ' geprüft.');
  }

  const hinweise = [];
  const bg = [];   // Begründung Bekanntgabe
  const fr = [];   // Begründung Frist

  // 1. Bekanntgabe
  let bekanntgabe;
  let fiktion = false;
  const alt = iso(start) < STICHTAG_VIER_TAGE;
  const tage = alt ? 3 : 4;
  if (e.weg === 'persoenlich') {
    bekanntgabe = start;
    bg.push('Der Bescheid wurde Ihnen am ' + deutsch(start) + ' persönlich übergeben. Er gilt an diesem Tag als bekannt gegeben (' + n.persoenlich + ').');
  } else if (e.weg === 'abruf' && e.art === 'allgemein') {
    bekanntgabe = plusTage(start, 1);
    bg.push('Sie haben den Bescheid am ' + deutsch(start) + ' im Portal abgerufen. Er gilt am Tag danach als bekannt gegeben, also am ' + deutsch(bekanntgabe) + ' (' + n.abruf + ').');
    hinweise.push('Haben Sie den Bescheid nicht innerhalb von 10 Tagen nach der Benachrichtigung abgerufen, ist er nach § 41 Abs. 2a VwVfG nicht bekannt gegeben. Dann gilt diese Rechnung nicht.');
  } else {
    fiktion = true;
    bekanntgabe = plusTage(start, tage);
    const was = e.weg === 'post' ? 'zur Post gegeben' : e.weg === 'elektronisch' ? 'elektronisch abgeschickt' : (e.art === 'sozial' ? 'im Portal bereitgestellt (Benachrichtigung abgeschickt)' : 'zum Abruf bereitgestellt');
    bg.push('Der Bescheid wurde am ' + deutsch(start) + ' ' + was + '. Er gilt am ' + (tage === 4 ? 'vierten' : 'dritten') + ' Tag danach als bekannt gegeben, also am ' + deutsch(bekanntgabe) + ' (' + n[e.weg] + ').');
    if (alt) {
      if (e.art === 'finanz') {
        bg.push('Weil er vor dem 01.01.2025 abgeschickt wurde, gilt noch die alte Drei-Tage-Regel (Art. 97 § 1 Abs. 15 EGAO).');
      } else {
        bg.push('Weil er vor dem 01.01.2025 abgeschickt wurde, rechnen wir mit der alten Drei-Tage-Regel. Für diese Behörden gibt es keine ausdrückliche Übergangsregel. Drei Tage sind das frühere, also sichere Ergebnis.');
        if (iso(start) >= '2024-12-28') hinweise.push('Absendung kurz vor dem 01.01.2025: Ob drei oder vier Tage gelten, ist rechtlich nicht sicher geklärt. Wir rechnen mit dem früheren Datum.');
      }
    }
    bg.push('Das gilt auch, wenn der Brief früher bei Ihnen war. Kam er nachweislich später an, zählt der spätere Tag. Darauf sollten Sie sich aber nicht verlassen.');
  }

  // 2. Verschiebt sich die Bekanntgabe selbst? (RECHT.md, Abschnitt 5)
  let bekanntgabeAlt = null;
  if (fiktion) {
    const g = grund(bekanntgabe, e.land);
    if (g) {
      if (e.art === 'sozial') {
        bg.push('Dieser Tag ist ' + g + '. Das ändert nichts: Nach dem Bundessozialgericht verschiebt sich die Bekanntgabe nicht (BSG, 06.05.2010, B 14 AS 12/09 R).');
      } else {
        const nw = naechsterWerktag(bekanntgabe, e.land).datum;
        bekanntgabeAlt = nw;
        if (e.art === 'finanz') {
          bg.push('Dieser Tag ist ' + g + '. Nach der Rechtsprechung des Bundesfinanzhofs verschiebt sich die Bekanntgabe dann auf den nächsten Werktag, den ' + deutsch(nw) + ' (§ 108 Abs. 3 AO). Wir rechnen trotzdem zuerst mit dem früheren Tag, das ist sicherer.');
        } else {
          bg.push('Dieser Tag ist ' + g + '. Ob sich die Bekanntgabe dann auf den ' + deutsch(nw) + ' verschiebt, ist für diese Behörden nicht geklärt. Wir rechnen mit dem früheren Tag.');
        }
      }
    }
  }

  // 3. Fristende
  const monate = e.belehrung === 'nein' ? 12 : 1;
  const fristNorm = monate === 12 ? n.jahr : n.monat;
  if (e.belehrung === 'nein') {
    fr.push('Ohne richtige Rechtsbehelfsbelehrung haben Sie ein Jahr Zeit statt eines Monats (' + n.jahr + ').');
    hinweise.push('Ob die Belehrung fehlt oder falsch ist, lässt sich ohne Beratung oft nicht sicher sagen. Rechnen Sie im Zweifel mit einem Monat.');
  } else {
    fr.push('Die Frist für den ' + n.rechtsbehelf + ' beträgt einen Monat ab Bekanntgabe (' + n.monat + ').');
    if (e.belehrung === 'unklar') hinweise.push('Sie wissen nicht, ob eine Rechtsbehelfsbelehrung dabei ist. Wir rechnen sicherheitshalber mit einem Monat.');
  }

  function ende(von) {
    const roh = plusMonate(von, monate);
    const nw = naechsterWerktag(roh, e.land);
    return { roh, datum: nw.datum, uebersprungen: nw.uebersprungen };
  }

  const haupt = ende(bekanntgabe);
  fr.push('Der Tag der Bekanntgabe zählt nicht mit. Die Frist endet am Tag mit derselben Zahl ' + (monate === 12 ? 'im nächsten Jahr' : 'im nächsten Monat') + '. Gibt es diesen Tag nicht, endet sie am Monatsletzten. Das ergibt den ' + deutsch(haupt.roh) + ' (' + n.berechnung + ').');
  if (haupt.uebersprungen.length) {
    fr.push(haupt.uebersprungen.join('; ') + '. Deshalb endet die Frist erst am nächsten Werktag, dem ' + deutsch(haupt.datum) + ' (' + n.wochenende + ').');
  }
  const teil = teilFeiertagName(haupt.datum, e.land);
  if (teil) {
    hinweise.push('Am ' + deutsch(haupt.datum) + ' ist in Teilen von ' + LAENDER[e.land] + ' Feiertag: ' + teil + '. Wir verschieben die Frist trotzdem nicht. Das frühere Datum ist sicherer.');
  }

  let fristendeAlt = null;
  if (bekanntgabeAlt) {
    const a = ende(bekanntgabeAlt);
    if (iso(a.datum) !== iso(haupt.datum)) {
      fristendeAlt = a.datum;
      fr.push(e.art === 'finanz'
        ? 'Folgt man dem Bundesfinanzhof, endet die Frist möglicherweise erst am ' + deutsch(a.datum) + '. Verlassen Sie sich nicht darauf.'
        : 'Würde sich die Bekanntgabe verschieben, endete die Frist erst am ' + deutsch(a.datum) + '. Das ist ungeklärt, verlassen Sie sich nicht darauf.');
    }
  }

  if (haupt.datum.getUTCFullYear() > JAHR_MAX) {
    hinweise.push('Das Fristende liegt nach ' + JAHR_MAX + '. Die Feiertage dafür sind nicht geprüft.');
  }
  if (e.art === 'allgemein') hinweise.push('In manchen Bundesländern gibt es für viele Bescheide keinen Widerspruch mehr. Dann steht in der Belehrung, dass Sie innerhalb eines Monats Klage beim Verwaltungsgericht erheben können. Die Klagefrist beträgt dann nach § 74 VwGO ebenfalls einen Monat. Diese Vorschrift hat der Rechner nicht gesondert geprüft.');
  hinweise.push('Die Feiertage richten sich nach dem Bundesland, in dem die Behörde sitzt, nicht nach Ihrem Wohnort.');

  return {
    bekanntgabe: iso(bekanntgabe),
    bekanntgabeAlternativ: bekanntgabeAlt ? iso(bekanntgabeAlt) : null,
    fristende: iso(haupt.datum),
    fristendeAlternativ: fristendeAlt ? iso(fristendeAlt) : null,
    fristMonate: monate,
    fristNorm,
    rechtsbehelf: n.rechtsbehelf,
    begruendungBekanntgabe: bg,
    begruendungFrist: fr,
    hinweise,
  };
}
