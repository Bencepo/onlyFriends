# Former Strangers: Übergabe

Stand 30.12.2026. Diese Datei ist der Einstieg für jede neue Sitzung. Bitte aktuell halten, wenn sich etwas Grundlegendes ändert. Das Repo ist öffentlich lesbar: keine Namen von Testern, keine Einladungscodes, keine Schlüssel eintragen.

## Worum es geht
App für echte Treffen in kleinen Gruppen in Hannover, vor allem für Leute, die neu in der Stadt sind oder Anschluss suchen. Kein Profiltext, kein Dating. Erfolg heißt: Fremde lernen sich kennen und treffen sich wieder. Ziel ist eine echte App, zuerst iOS, dann Android, angeboten von Ben als Privatperson. Der Name „Former Strangers“ ist entschieden (früher OnlyFriends, daher Repo- und Speichernamen).

**Aktueller Schwerpunkt: Funktionen und Bedienung. Monetarisierung kommt später** (Unterstützer-Paket ist nur vorbereitet, siehe ANLEITUNG.md).

## Wünsche von Ben
- Antworten auf Deutsch, kurz, ohne Emojis. Ehrlicher Widerspruch ist willkommen.
- Naheliegende Folgeschritte direkt umsetzen statt anzubieten.
- Nichts nach außen schicken (Nachrichten, Mails) ohne ausdrückliche Zustimmung.
- Mailadresse, Webadresse und Name müssen wechselbar bleiben.
- Regeln mit kurzem Test, der Diskriminierung und Dating-Verhalten ausdrücklich abfragt. Man darf sie nicht überspringen können (29.12.).
- Keine Bildsprache oder Sprüche, die sich rassistisch oder rechts lesen lassen. Fremde sind deshalb weiß gestrichelt, nie schwarz.

## Technik
- Web-App ohne Build: `index.html`, `app.css`, `js/`. GitHub Pages veröffentlicht `main` unter https://bencepo.github.io/onlyFriends/. Jeder Push ist also live.
- Datenbank: Supabase, Projekt siehe `js/config.js`. Tabellen im gesperrten Schema `app`, die App ruft nur Funktionen in `public` auf. `schema.txt` ist die Quelle, `supabase-setup.sql` muss inhaltsgleich mitgezogen werden.
- Ein Cron-Job ruft alle 10 Minuten `app.settle()` und `app.remind()` auf. Benachrichtigungen verschickt die Edge Function `push`, Kalenderdatei und Kalender-Abo liefert `cal` (geheimer Schlüssel je Person, `verify_jwt` aus, weil Kalender-Apps sich nicht anmelden können).
- **Live:** Die Trigger `signal` (`app.signal()`) melden über `realtime.send` nur „etwas ist neu“, nie Inhalte: Kanal `alle` für Treffen, `p-<Person>` für Chats. Die App lädt dann über die normalen Funktionen nach. Ohne Verbindung fragt sie wie früher regelmäßig nach (`nachfragen` in `js/app.js`). Neue Spalten, die andere sehen sollen, in die Trigger-Listen aufnehmen; `seen_at` und Ähnliches nie, sonst dreht sich das Nachladen im Kreis.
- `?demo` startet eine Demo mit derselben Datenbanklogik im Browser und erfundenen Personen.
- iOS: Capacitor 8 im Ordner `ios/`, GitHub Actions baut und startet die App im Simulator. Die App-ID lässt sich nach dem ersten Upload zu Apple nicht mehr ändern.

| Datei | Inhalt |
|---|---|
| `js/app.js` | Ansichten (`views`), Aktionen (`acts`), Formulare |
| `js/i18n.js` | alle Texte Deutsch und Englisch, Fragen des Regeltests |
| `js/look.js`, `app.css` | fünf Looks, Farben als CSS-Variablen |
| `js/art.js` | erzeugt von `tools/bilder/app-art.py`, nicht von Hand ändern |
| `js/avatar.js` | Avatar-Baukasten |
| `js/api.js`, `js/demo.js` | Server und Demo |
| `js/links.js` | Kartenlink und Kalenderdatei |
| `js/when.js` | Auswahl von Datum und Uhrzeit |
| `js/glatt.js` | gleicht die Seite nur dort an, wo sich etwas geändert hat, Seitenübergänge |
| `js/live.js` | Live-Signale (Supabase Realtime) und stilles Übernehmen neuer App-Versionen |
| `js/offline.js`, `sw.js` | eigene Treffen und App ohne Netz |

## So wird gearbeitet
1. `npm install`, ändern, dann `npm run version-stamp` (Fingerabdruck gegen alten Browser-Cache) und `npm test`.
2. Belastung prüfen: `node tools/belastung/last.mjs` (Datenbank mit bis zu 1.000 Leuten), `python3 tools/belastung/affe.py` (zufälliges Tippen), `python3 tools/belastung/faelle.py` (Funkloch, letzter Platz, lange Texte).
3. Oberfläche prüfen: `python3 tools/klicktest/ui.py`, dazu `looks.py`, `avatar.py`, `rest.py`, `srv.py`, `push.py`, `offline.py`, `live.py` (zwei Handys gleichzeitig). Bilder landen in `/tmp/fs`. Braucht Python mit Playwright und Pillow. Danach die Bilder wirklich ansehen, auch Dunkelmodus und 320 px Breite.
4. Datenbank-Änderung: zuerst in `schema.txt` und `supabase-setup.sql` samt Test, dann als Migration live, dann erst die App pushen. Neue Funktionen in `app` für `public, anon, authenticated` sperren, neue in `public` nur für `authenticated` freigeben (Liste am Ende von `schema.txt`).
5. Bilder und Icons neu erzeugen: `python3 tools/bilder/app-art.py`.

## Gestaltung
- Logo (seit 30.12.2026): drei Gesichter, damit es klar nach Gruppe und nicht nach Dating oder Paar aussieht. Als Dreieck im App-Symbol, als Reihe in Kopfzeile und Bildern, in jedem Look mit eigenem Kostüm. Nie wieder zwei verschmelzende Köpfe, auch nicht auf Karten oder in leeren Ansichten.
- Farben sind in allen fünf Looks bewusst gedämpft (Rückmeldung eines Testers: zu knallig); die Bilder dämpft `RUHE` in `tools/bilder/app-art.py`. Auch die Avatare (`js/avatar.js`) sind gedämpft, aber etwas kräftiger als die Karten, damit sie sich abheben. Kopf und Seite haben immer dieselbe Farbe, den Grund des Logos im jeweiligen Look. Standard ist „Mäusebande“ (ruhiges Blau).
- Wen man noch nicht getroffen hat, sieht man nur als gestrichelten Umriss. Farbe kommt, sobald beide beim selben Treffen eingecheckt sind.
- Bei größeren Änderungen am Aussehen zuerst Entwürfe zeigen.

## Was es schon gibt
Einladung per Code oder Link mit Vorschau, Regeln einzeln mit Lesezeit und Rückfragen (`FRAGEN`, `dauer` in `js/app.js`; falsch heißt zurück zur Regel) vor der ersten Zusage oder dem ersten eigenen Treffen, Treffen anlegen (auch spontan und als feste Runde) und bearbeiten (alle dürfen danach frei absagen), genauer Treffpunkt für Gäste erst 2 Stunden vorher (`app.place_at`, vorher nur der Stadtteil), Warteliste, Kartenlink, Kalender-Abo und einzelne Kalendereinträge, Blockieren, Wortfilter, Passwort vergessen (Code per Mail, `MAIL` in `js/config.js`), Rückmeldung in der App (landet in der Verwaltung), Zusage, Entscheidung bei zu wenig Leuten, Chat bis 48 Stunden danach, Check-in per QR oder Code, Einspruch, Co-Host, Melden und Sperren, „Gern wieder“ (nur beidseitig sichtbar), Wünsche („Worauf hast du Lust?“), Plätze für Neue, eigene Einladungen, Benachrichtigungen, Avatare mit verdienbaren Extras (zählen direkt nach dem Treffen, `app.been`; die Zuverlässigkeit erst nach 24 Stunden Einspruchsfrist), fünf Looks, Deutsch und Englisch.

## Stand des Tests
Acht Freunde sind seit dem 27.12. eingeladen. Am 29.12. gab es drei fertige Profile und das erste Treffen mit Check-in von Host und Gast.

## Plan (mit Ben am 28.12.2026 abgestimmt)
Der App fehlen kaum noch Funktionen, ihr fehlen Leute. Deshalb: weniger bauen, mehr echt testen.

| Phase | Ziel | Was passiert |
|---|---|---|
| **1. Echter Test** (jetzt) | mindestens 5 Freunde dabei, ein Treffen komplett durchgespielt (Zusage, Check-in, „Gern wieder“) | Testtreffen absagen, ein echtes anlegen, Freunde erinnern (Text entwerfen, erst nach Bens Okay senden) |
| **2. Echte Fremde** (Januar) | 15 bis 20 Leute, die sich nicht alle kennen | feste wöchentliche Runde, Einladungen über den M.A.U.S. e.V. |
| **3. Absichern** | bereit für Unbekannte | Nutzungsbedingungen, Datenschutz, Impressum, Datensicherung, Maildienst mit eigener Domain, Markenprüfung |
| **4. App Store** | offen für alle in Hannover | Apple-Konto, TestFlight, native Benachrichtigungen, Veröffentlichung |

Phase 4 erst, wenn sich in Phase 2 Fremde tatsächlich wiedergetroffen haben.

## Nächste Schritte
Als Nächstes bauen, weil es schon beim ersten echten Treffen hilft (bei neuen Ansichten zuerst eine Skizze zeigen):
1. **Treffen aus Vorlagen:** zum Beispiel „Kaffeerunde, Samstag 15 Uhr“ mit drei Taps.
2. **Eisbrecher:** Nach dem Check-in zeigt die App der Runde eine lockere Frage.
3. **„Bin unterwegs“ und „Komme später“:** ein Tipp statt einer Chatnachricht.

Danach, je nach Rückmeldungen: nochmal dieselbe Runde, Termine aus Wünschen vorschlagen, Begleitung für Neue.
Zurückgestellt: weitere Looks und Avatar-Extras, Unterstützer-Paket, Android.

Offene Technik:
- „Passwort vergessen“ schickt einen Code über Bens Gmail-Konto (SMTP in Supabase, höchstens 30 Mails pro Stunde, Spam-Gefahr). Vor Phase 4 auf einen Maildienst mit eigener Domain wechseln.
- Kalender-Abo auf einem echten iPhone prüfen (`js/links.js`, `supabase/functions/cal`).

Offen bei Ben: Apple-Entwicklerkonto, Domains formerstrangers.de und .app, Markenprüfung wegen der deutschen Marke „Friends of Strangers“.
