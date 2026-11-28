# Fristenrechner für Bescheide

Bis wann muss mein Widerspruch beim Amt sein? Dieser Rechner bestimmt für
Bescheide deutscher Behörden zwei Tage:
- den Tag, an dem der Bescheid als bekannt gegeben gilt
- den letzten Tag der Widerspruchs- bzw. Einspruchsfrist

Er gilt für Behörden allgemein, Jobcenter und Sozialbehörden sowie das
Finanzamt. Berücksichtigt sind die seit 2025 geltende Vier-Tage-Regel,
Wochenenden und die Feiertage aller 16 Bundesländer (2024–2030).

**Online:** https://tools.quietuseful.com/fristenrechner/

**Prototyp, keine Rechtsberatung.** Rechtsgrundlagen mit Zitaten und offene
Fragen stehen in [RECHT.md](RECHT.md). Bei unklarer Rechtslage nennt der
Rechner immer das frühere, sichere Datum.

- Eine statische Seite ohne Tracking, ohne Cookies und ohne externe Quellen.
  Alle Eingaben bleiben im Browser.
- Rechenlogik: `frist.js`. Tests: `node frist.test.mjs` (Node ≥ 20).

Fehler gefunden? Bitte ein Issue anlegen.

*English: a deadline calculator for appeals against German administrative
decisions. Static, no tracking. Not legal advice.*

Lizenz: MIT
