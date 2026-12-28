# Former Strangers: Übergabe

Stand 28.12.2026. Diese Datei ist der Einstieg für jede neue Sitzung. Bitte aktuell halten, wenn sich etwas Grundlegendes ändert. Das Repo ist öffentlich lesbar: keine Namen von Testern, keine Einladungscodes, keine Schlüssel eintragen.

## Worum es geht
App für echte Treffen in kleinen Gruppen in Hannover, vor allem für Leute, die neu in der Stadt sind oder Anschluss suchen. Kein Profiltext, kein Dating. Erfolg heißt: Fremde lernen sich kennen und treffen sich wieder. Ziel ist eine echte App, zuerst iOS, dann Android, angeboten von Ben als Privatperson. Der Name „Former Strangers“ ist entschieden (früher OnlyFriends, daher Repo- und Speichernamen).

**Aktueller Schwerpunkt: Funktionen und Bedienung. Monetarisierung kommt später** (Unterstützer-Paket ist nur vorbereitet, siehe ANLEITUNG.md).

## Wünsche von Ben
- Antworten auf Deutsch, kurz, ohne Emojis. Ehrlicher Widerspruch ist willkommen.
- Naheliegende Folgeschritte direkt umsetzen statt anzubieten.
- Nichts nach außen schicken (Nachrichten, Mails) ohne ausdrückliche Zustimmung.
- Mailadresse, Webadresse und Name müssen wechselbar bleiben.
- Regeln beim Einstieg mit kurzem Test, der Diskriminierung und Dating-Verhalten ausdrücklich abfragt.
- Keine Bildsprache oder Sprüche, die sich rassistisch oder rechts lesen lassen. Fremde sind deshalb weiß gestrichelt, nie schwarz.

## Technik
- Web-App ohne Build: `index.html`, `app.css`, `js/`. GitHub Pages veröffentlicht `main` unter https://bencepo.github.io/onlyFriends/. Jeder Push ist also live.
- Datenbank: Supabase, Projekt siehe `js/config.js`. Tabellen im gesperrten Schema `app`, die App ruft nur Funktionen in `public` auf. `schema.txt` ist die Quelle, `supabase-setup.sql` muss inhaltsgleich mitgezogen werden.
- Ein Cron-Job ruft alle 10 Minuten `app.settle()` und `app.remind()` auf. Benachrichtigungen verschickt die Edge Function `push`.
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

## So wird gearbeitet
1. `npm install`, ändern, dann `npm run version-stamp` (Fingerabdruck gegen alten Browser-Cache) und `npm test`.
2. Oberfläche prüfen: `python3 tools/klicktest/ui.py`, dazu `looks.py`, `avatar.py`, `rest.py`, `srv.py`, `push.py`. Bilder landen in `/tmp/fs`. Braucht Python mit Playwright und Pillow. Danach die Bilder wirklich ansehen, auch Dunkelmodus und 320 px Breite.
3. Datenbank-Änderung: zuerst in `schema.txt` und `supabase-setup.sql` samt Test, dann als Migration live, dann erst die App pushen. Neue Funktionen in `app` für `public, anon, authenticated` sperren, neue in `public` nur für `authenticated` freigeben (Liste am Ende von `schema.txt`).
4. Bilder und Icons neu erzeugen: `python3 tools/bilder/app-art.py`.

## Gestaltung
- Logo A: zwei überlappende Kreise, jeder mit einem Auge, teilen sich ein Lächeln. Daraus kommt alles Weitere: Kreise, runde Knöpfe, Avatare als Logo-Köpfe.
- Kopf und Seite haben immer dieselbe Farbe, den Grund des Logos im jeweiligen Look. Standard ist „Mäusebande“ (blau).
- Wen man noch nicht getroffen hat, sieht man nur als gestrichelten Umriss. Farbe kommt, sobald beide beim selben Treffen eingecheckt sind.
- Bei größeren Änderungen am Aussehen zuerst Entwürfe zeigen.

## Was es schon gibt
Einladung per Code oder Link mit Vorschau, Regeln mit Test, Treffen anlegen (auch spontan und als feste Runde), Zusage, Entscheidung bei zu wenig Leuten, Chat bis 48 Stunden danach, Check-in per QR oder Code, Einspruch, Co-Host, Melden und Sperren, „Gern wieder“ (nur beidseitig sichtbar), Wünsche („Worauf hast du Lust?“), Plätze für Neue, eigene Einladungen, Benachrichtigungen, Avatare mit verdienbaren Extras, fünf Looks, Deutsch und Englisch.

## Stand des Tests
Acht Freunde sind seit dem 27.12. eingeladen. Bisher ist nur Bens Profil fertig. Ein weiteres Konto wurde am 27.12. angelegt, hat aber Regeln, Test und Profil nie abgeschlossen. Vor dem ersten sichtbaren Treffen liegen rund 14 Bildschirme.

## Nächste Schritte
1. **Einstieg verkürzen:** Treffen vor den Regeln ansehen können, Regeln auf weniger Bildschirme, Test erst vor der ersten Zusage. Der Test selbst bleibt.
2. **Passwort vergessen:** fehlt komplett. Braucht einen Mailversand (Supabase verschickt ohne eigenen Dienst nur sehr begrenzt).
3. **Treffen bearbeiten:** Host kann Zeit und Ort nicht ändern, nur absagen. Bei Änderung alle benachrichtigen.
4. **Ort in Karten öffnen, Termin in den Kalender.**
5. **Warteliste** bei vollen Treffen.
6. **Personen blockieren** und **Chatfilter** (auch Pflicht für den App Store).
7. **Rückmeldung geben** direkt in der App, damit Tester Fehler ohne WhatsApp melden.
8. Nutzungsbedingungen und Datenschutz als Entwurf, danach native Benachrichtigungen (brauchen das Apple-Konto).

Offen bei Ben: Apple-Entwicklerkonto, Domains formerstrangers.de und .app, Markenprüfung wegen der deutschen Marke „Friends of Strangers“.
