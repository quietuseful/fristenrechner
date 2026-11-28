// Tests für frist.js. Ausführen: node digital/fristenrechner/frist.test.mjs
// Kein Testframework, keine Pakete. Wochentage der erwarteten Daten wurden
// unabhängig mit dem eingebauten Date-Objekt nachgeschlagen, die Herleitung
// steht jeweils im Kommentar.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { berechne, ostersonntag, feiertage, iso } from './frist.js';

const hier = dirname(fileURLToPath(import.meta.url));
let gruen = 0, rot = 0;
function fall(name, fn) {
  try { fn(); gruen++; console.log('ok    ' + name); }
  catch (e) { rot++; console.log('ROT   ' + name + '\n      ' + e.message); }
}
function gleich(ist, soll, was) {
  if (ist !== soll) throw new Error(was + ': erwartet ' + soll + ', erhalten ' + ist);
}
const B = (art, weg, datum, land, belehrung = 'ja') => berechne({ art, weg, datum, land, belehrung });

// 1. Monatsende im Schaltjahr. Sozial, Post, Absendung Do 27.01.2028.
//    + 4 Tage = Mo 31.01.2028 (§ 37 Abs. 2 SGB X). 1 Monat: 31.02. fehlt, also
//    § 188 Abs. 3 BGB: Di 29.02.2028, ein Werktag.
fall('Monatsende Schaltjahr 31.01. -> 29.02.2028', () => {
  const r = B('sozial', 'post', '2028-01-27', 'NW');
  gleich(r.bekanntgabe, '2028-01-31', 'Bekanntgabe');
  gleich(r.fristende, '2028-02-29', 'Fristende');
});

// 2. Monatsende ohne Schaltjahr, Bekanntgabe am Sonntag (SGB X). Absendung Mi 27.01.2027
//    + 4 = So 31.01.2027. Keine Verschiebung (BSG B 14 AS 12/09 R). Fristende 31.02. fehlt,
//    also So 28.02.2027, verschoben auf Mo 01.03.2027 (§ 26 Abs. 3 SGB X).
fall('Monatsende 31.01. -> 28.02.2027 (So) -> 01.03.2027', () => {
  const r = B('sozial', 'post', '2027-01-27', 'NW');
  gleich(r.bekanntgabe, '2027-01-31', 'Bekanntgabe (keine Verschiebung im SGB X)');
  gleich(r.bekanntgabeAlternativ, null, 'keine Alternative im SGB X');
  gleich(r.fristende, '2027-03-01', 'Fristende');
});

// 3. VwVfG, Bekanntgabe am Samstag. Absendung Di 27.01.2026 + 4 = Sa 31.01.2026.
//    Vorsichtig ohne Verschiebung: Ende 31.02. fehlt, also Sa 28.02.2026, verschoben auf Mo 02.03.2026.
//    Alternative: Bekanntgabe Mo 02.02.2026, Ende Mo 02.03.2026. Gleiches Ergebnis, daher keine Alternative.
fall('VwVfG Bekanntgabe Samstag, Alternative fällt zusammen', () => {
  const r = B('allgemein', 'post', '2026-01-27', 'HE');
  gleich(r.bekanntgabe, '2026-01-31', 'Bekanntgabe');
  gleich(r.bekanntgabeAlternativ, '2026-02-02', 'Bekanntgabe alternativ');
  gleich(r.fristende, '2026-03-02', 'Fristende');
  gleich(r.fristendeAlternativ, null, 'Fristende alternativ');
});

// 4. Landesfeiertag Mariä Himmelfahrt im Saarland. Finanzamt, Post, Absendung Fr 11.07.2025
//    + 4 = Di 15.07.2025. Ende Fr 15.08.2025, im SL Feiertag, daher Mo 18.08.2025 (§ 108 Abs. 3 AO).
fall('SL: 15.08.2025 Feiertag -> 18.08.2025', () => {
  const r = B('finanz', 'post', '2025-07-11', 'SL');
  gleich(r.bekanntgabe, '2025-07-15', 'Bekanntgabe');
  gleich(r.fristende, '2025-08-18', 'Fristende');
});

// 5. Wie Fall 4, aber Bayern. Dort ist der 15.08. nur in Teilen Feiertag. Vorsichtig keine
//    Verschiebung: Fr 15.08.2025, mit Hinweis.
fall('BY: 15.08.2025 nur teilweise Feiertag -> keine Verschiebung, Hinweis', () => {
  const r = B('finanz', 'post', '2025-07-11', 'BY');
  gleich(r.fristende, '2025-08-15', 'Fristende');
  gleich(r.hinweise.some((h) => h.includes('Mariä Himmelfahrt')), true, 'Hinweis Teilfeiertag');
});

// 6. Allerheiligen. VwVfG, Post, Absendung Mo 27.09.2027 + 4 = Fr 01.10.2027.
//    Ende Mo 01.11.2027. In NW Allerheiligen, daher Di 02.11.2027. In NI kein Feiertag, daher 01.11.
fall('NW vs. NI: Allerheiligen 01.11.2027', () => {
  gleich(B('allgemein', 'post', '2027-09-27', 'NW').fristende, '2027-11-02', 'NW');
  gleich(B('allgemein', 'post', '2027-09-27', 'NI').fristende, '2027-11-01', 'NI');
});

// 7. Buß- und Bettag nur in Sachsen. Sozial, Post, Absendung Mi 14.10.2026 + 4 = So 18.10.2026
//    (keine Verschiebung im SGB X). Ende Mi 18.11.2026 = Buß- und Bettag in SN, daher Do 19.11.2026.
//    In BY bleibt es der 18.11.2026.
fall('SN: Buß- und Bettag 18.11.2026', () => {
  gleich(B('sozial', 'post', '2026-10-14', 'SN').fristende, '2026-11-19', 'SN');
  gleich(B('sozial', 'post', '2026-10-14', 'BY').fristende, '2026-11-18', 'BY');
});

// 8. Frauentag Berlin/MV. VwVfG, persönlich übergeben Mo 08.02.2027, Bekanntgabe am selben Tag.
//    Ende Mo 08.03.2027. In BE und MV Feiertag, daher Di 09.03.2027. In BY 08.03.2027.
fall('BE/MV: Frauentag 08.03.2027', () => {
  gleich(B('allgemein', 'persoenlich', '2027-02-08', 'BE').fristende, '2027-03-09', 'BE');
  gleich(B('allgemein', 'persoenlich', '2027-02-08', 'MV').fristende, '2027-03-09', 'MV');
  gleich(B('allgemein', 'persoenlich', '2027-02-08', 'BY').fristende, '2027-03-08', 'BY');
});

// 9. Einmaliger Feiertag Berlin 08.05.2025. VwVfG, Post, Absendung Fr 04.04.2025 + 4 = Di 08.04.2025.
//    Ende Do 08.05.2025. In BE Feiertag, daher Fr 09.05.2025. In HH bleibt es der 08.05.
fall('BE: einmaliger Feiertag 08.05.2025', () => {
  const r = B('allgemein', 'post', '2025-04-04', 'BE');
  gleich(r.bekanntgabe, '2025-04-08', 'Bekanntgabe');
  gleich(r.fristende, '2025-05-09', 'BE');
  gleich(B('allgemein', 'post', '2025-04-04', 'HH').fristende, '2025-05-08', 'HH');
});

// 10. Jahreswechsel mit Neujahr und Wochenende. VwVfG, Post, Absendung Fr 27.11.2026 + 4 = Di 01.12.2026.
//     Ende Fr 01.01.2027 (Neujahr), Sa 02.01., So 03.01., daher Mo 04.01.2027.
fall('Jahreswechsel: 01.01.2027 -> 04.01.2027', () => {
  const r = B('allgemein', 'post', '2026-11-27', 'HB');
  gleich(r.bekanntgabe, '2026-12-01', 'Bekanntgabe');
  gleich(r.fristende, '2027-01-04', 'Fristende');
});

// 11. Weihnachten. Sozial, Post, Absendung Sa 21.11.2026 + 4 = Mi 25.11.2026.
//     Ende Fr 25.12.2026, dann Sa 26.12. (2. Weihnachtstag und Samstag), So 27.12., daher Mo 28.12.2026.
fall('Weihnachten: 25.12.2026 -> 28.12.2026', () => {
  gleich(B('sozial', 'post', '2026-11-21', 'RP').fristende, '2026-12-28', 'Fristende');
});

// 12. Stichtag AO, alte Regel. Finanz, Post, Absendung Di 31.12.2024. Nach Art. 97 § 1 Abs. 15 EGAO
//     gelten noch 3 Tage: Fr 03.01.2025. Ende Mo 03.02.2025.
fall('Stichtag AO: Absendung 31.12.2024 -> 3 Tage', () => {
  const r = B('finanz', 'post', '2024-12-31', 'NW');
  gleich(r.bekanntgabe, '2025-01-03', 'Bekanntgabe');
  gleich(r.fristende, '2025-02-03', 'Fristende');
});

// 13. Stichtag AO, neue Regel und BFH-Verschiebung. Finanz, Post, Absendung Do 02.01.2025 + 4 = Mo 06.01.2025.
//     In BW ist das Heilige Drei Könige. Vorsichtig: Ende Do 06.02.2025. Nach BFH ist die Bekanntgabe
//     Di 07.01.2025, Ende Fr 07.02.2025, als Alternative. In NW ist der 06.01. ein Werktag, also keine Alternative.
fall('Stichtag AO: 02.01.2025 -> 4 Tage, BW Dreikönig, BFH-Alternative', () => {
  const bw = B('finanz', 'post', '2025-01-02', 'BW');
  gleich(bw.bekanntgabe, '2025-01-06', 'Bekanntgabe BW');
  gleich(bw.bekanntgabeAlternativ, '2025-01-07', 'Bekanntgabe nach BFH');
  gleich(bw.fristende, '2025-02-06', 'Fristende sicher');
  gleich(bw.fristendeAlternativ, '2025-02-07', 'Fristende nach BFH');
  const nw = B('finanz', 'post', '2025-01-02', 'NW');
  gleich(nw.bekanntgabeAlternativ, null, 'NW keine Alternative');
  gleich(nw.fristende, '2025-02-06', 'Fristende NW');
});

// 14. Stichtag VwVfG, keine ausdrückliche Übergangsregel. Absendung Mo 30.12.2024, vorsichtig
//     3 Tage: Do 02.01.2025. Ende So 02.02.2025, daher Mo 03.02.2025. Mit Hinweis zur Unklarheit.
fall('Stichtag VwVfG: 30.12.2024 -> 3 Tage, Hinweis', () => {
  const r = B('allgemein', 'post', '2024-12-30', 'BB');
  gleich(r.bekanntgabe, '2025-01-02', 'Bekanntgabe');
  gleich(r.fristende, '2025-02-03', 'Fristende');
  gleich(r.hinweise.some((h) => h.includes('kurz vor dem 01.01.2025')), true, 'Hinweis Stichtag');
});

// 15. Fehlende Belehrung, 1 Jahr. Sozial, Post, Absendung Di 27.01.2026 + 4 = Sa 31.01.2026.
//     12 Monate: So 31.01.2027, daher Mo 01.02.2027 (§ 66 Abs. 2 SGG, § 26 Abs. 3 SGB X).
fall('Ohne Belehrung: 1 Jahr, 31.01.2027 (So) -> 01.02.2027', () => {
  const r = B('sozial', 'post', '2026-01-27', 'ST', 'nein');
  gleich(r.fristMonate, 12, 'Monate');
  gleich(r.fristende, '2027-02-01', 'Fristende');
});

// 16. Fehlende Belehrung, Finanzamt, Schalttag. Persönlich übergeben Di 29.02.2028. 1 Jahr:
//     29.02.2029 fehlt, also § 188 Abs. 3 BGB: Mi 28.02.2029 (§ 356 Abs. 2 AO).
fall('Ohne Belehrung AO: 29.02.2028 -> 28.02.2029', () => {
  const r = B('finanz', 'persoenlich', '2028-02-29', 'HH', 'nein');
  gleich(r.fristende, '2029-02-28', 'Fristende');
});

// 17. Belehrung unbekannt: vorsichtig 1 Monat. VwVfG, persönlich Di 30.06.2026, Ende Do 30.07.2026.
fall('Belehrung unklar -> 1 Monat', () => {
  const r = B('allgemein', 'persoenlich', '2026-06-30', 'SH', 'unklar');
  gleich(r.fristMonate, 1, 'Monate');
  gleich(r.fristende, '2026-07-30', 'Fristende');
});

// 18. Portal VwVfG: Abruf Mi 04.03.2026, Bekanntgabe am Tag danach, Do 05.03.2026 (§ 41 Abs. 2a S. 3).
//     Ende So 05.04.2026 (Ostersonntag), Mo 06.04. Ostermontag, daher Di 07.04.2026.
fall('Portal VwVfG + Ostern: 05.04.2026 -> 07.04.2026', () => {
  const r = B('allgemein', 'abruf', '2026-03-04', 'BE');
  gleich(r.bekanntgabe, '2026-03-05', 'Bekanntgabe');
  gleich(r.fristende, '2026-04-07', 'Fristende');
});

// 19. Portal SGB X: Benachrichtigung Mi 01.04.2026 + 4 = So 05.04.2026 (§ 37 Abs. 2a S. 4, keine Verschiebung).
//     Ende Di 05.05.2026.
fall('Portal SGB X: Benachrichtigung 01.04.2026 -> Ende 05.05.2026', () => {
  const r = B('sozial', 'abruf', '2026-04-01', 'BB');
  gleich(r.bekanntgabe, '2026-04-05', 'Bekanntgabe');
  gleich(r.fristende, '2026-05-05', 'Fristende');
});

// 20. ELSTER: Bereitstellung Do 04.06.2026 + 4 = Mo 08.06.2026 (§ 122a Abs. 4 AO). Ende Mi 08.07.2026.
fall('ELSTER: 04.06.2026 -> 08.07.2026', () => {
  const r = B('finanz', 'abruf', '2026-06-04', 'BY');
  gleich(r.bekanntgabe, '2026-06-08', 'Bekanntgabe');
  gleich(r.fristende, '2026-07-08', 'Fristende');
});

// 21. Fronleichnam 2026 (Ostern 05.04. + 60 = Do 04.06.2026). VwVfG, Post, Absendung Do 30.04.2026 + 4
//     = Mo 04.05.2026. Ende Do 04.06.2026. HE: Feiertag, daher Fr 05.06.2026. SN: nur teilweise,
//     also 04.06. mit Hinweis. BE: 04.06.
fall('Fronleichnam 04.06.2026: HE / SN / BE', () => {
  gleich(B('allgemein', 'post', '2026-04-30', 'HE').fristende, '2026-06-05', 'HE');
  const sn = B('allgemein', 'post', '2026-04-30', 'SN');
  gleich(sn.fristende, '2026-06-04', 'SN');
  gleich(sn.hinweise.some((h) => h.includes('Fronleichnam')), true, 'Hinweis SN');
  gleich(B('allgemein', 'post', '2026-04-30', 'BE').fristende, '2026-06-04', 'BE');
});

// 22. Bekanntgabe über den Monatswechsel, VwVfG-Alternative unterscheidet sich. Absendung Mi 28.10.2026
//     + 4 = So 01.11.2026. Vorsichtig: Ende Di 01.12.2026. Alternative: Bekanntgabe Mo 02.11.2026
//     (in NW zugleich Allerheiligen, beides übersprungen), Ende Mi 02.12.2026.
fall('VwVfG Alternative 01.11.2026 (So) -> 01.12. vs. 02.12.2026', () => {
  const r = B('allgemein', 'post', '2026-10-28', 'NW');
  gleich(r.bekanntgabe, '2026-11-01', 'Bekanntgabe');
  gleich(r.bekanntgabeAlternativ, '2026-11-02', 'Bekanntgabe alternativ');
  gleich(r.fristende, '2026-12-01', 'Fristende');
  gleich(r.fristendeAlternativ, '2026-12-02', 'Fristende alternativ');
});

// 23. Ostersonntag 2024–2030, bekannte Werte (Kirchenkalender).
fall('Ostersonntag 2024–2030', () => {
  const soll = { 2024: '2024-03-31', 2025: '2025-04-20', 2026: '2026-04-05', 2027: '2027-03-28', 2028: '2028-04-16', 2029: '2029-04-01', 2030: '2030-04-21' };
  for (const [y, d] of Object.entries(soll)) gleich(iso(ostersonntag(+y)), d, 'Ostern ' + y);
});

// 24. Buß- und Bettag = Mittwoch vor dem 23.11.: 2024-11-20, 2025-11-19, 2026-11-18,
//     2027-11-17, 2028-11-22, 2029-11-21, 2030-11-20 (Wochentage geprüft).
fall('Buß- und Bettag 2024–2030 in SN', () => {
  const soll = ['2024-11-20', '2025-11-19', '2026-11-18', '2027-11-17', '2028-11-22', '2029-11-21', '2030-11-20'];
  for (const d of soll) gleich(feiertage(+d.slice(0, 4), 'SN').get(d), 'Buß- und Bettag', d);
});

// 25. Anzahl landesweiter Feiertage 2026: BY 12 (9 bundesweit + Dreikönig, Fronleichnam, Allerheiligen),
//     BE 10 (9 + Frauentag), BE 2025 11 (+ 08.05.2025), HH 10 (9 + Reformationstag).
fall('Feiertagsanzahl BY/BE/HH', () => {
  gleich(feiertage(2026, 'BY').size, 12, 'BY 2026');
  gleich(feiertage(2026, 'BE').size, 10, 'BE 2026');
  gleich(feiertage(2025, 'BE').size, 11, 'BE 2025');
  gleich(feiertage(2026, 'HH').size, 10, 'HH 2026');
});

// 26. Eingaben außerhalb 2024–2030 werden abgelehnt, ebenso ungültige Daten.
fall('Außerhalb 2024–2030 und ungültiges Datum -> Fehler', () => {
  for (const d of ['2023-12-31', '2031-01-01', '2026-02-30']) {
    let fehler = false;
    try { B('allgemein', 'post', d, 'NW'); } catch { fehler = true; }
    gleich(fehler, true, 'Fehler für ' + d);
  }
});

// 27. index.html enthält frist.js wortgleich zwischen den Markierungen und lädt nichts von außen.
fall('index.html: eingebettete Logik identisch, keine externen Quellen', () => {
  const html = readFileSync(join(hier, 'index.html'), 'utf8');
  const js = readFileSync(join(hier, 'frist.js'), 'utf8');
  const a = html.indexOf('/* BEGIN frist.js */\n') + '/* BEGIN frist.js */\n'.length;
  const b = html.indexOf('/* END frist.js */');
  gleich(html.slice(a, b) === js, true, 'eingebettete Kopie identisch');
  gleich(/<script[^>]+src=|<link[^>]+href=|https?:\/\/|<form|document\.cookie|localStorage|fetch\(/i.test(html), false, 'externe Quellen/Formular/Cookies');
  gleich(html.includes('<a href="/impressum/">Impressum &amp; Datenschutz</a>'), true, 'Impressum-Link');
});

console.log('\n' + gruen + ' grün, ' + rot + ' rot');
process.exit(rot ? 1 : 0);
