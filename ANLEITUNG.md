# OnlyFriends: Gruppentest einrichten

Ohne diese Schritte läuft die App als Demo im Browser. Für den Test mit echten Leuten braucht sie eine gemeinsame Datenbank.

## 1. Datenbank anlegen

1. Auf supabase.com ein kostenloses Projekt anlegen, Region Frankfurt.
2. Unter **Authentication > Sign In / Providers** im Block „User Signups“ die Option **Confirm email** ausschalten. Der kostenlose Mailversand reicht für eine Testgruppe nicht. Den Zugang regeln stattdessen die Einladungscodes.
3. Im **SQL Editor** den Inhalt von `supabase-setup.sql` einfügen und einmal ausführen. Unten erscheint dein Startcode. Notieren und nicht weitergeben: Er macht dich zum Admin.
4. Unter **Settings > API Keys** (oder über **Connect**) Projekt-URL und **publishable key** (oder anon key) kopieren. Den secret key nie verwenden.

## 2. App verbinden

In `js/config.js` URL, Key und eine Kontaktadresse eintragen.

## 3. App online stellen

Im GitHub-Repo unter **Settings > Pages** bei Source **Deploy from a branch** wählen, dann `main` und `/ (root)`, speichern. Die App liegt danach unter `https://bencepo.github.io/onlyFriends/`.

## 4. Leute einladen

1. App öffnen, Konto erstellen, Startcode eingeben.
2. Profil > Verwaltung > Neue Einladung > Einladung teilen. Jede gilt für eine Person, der Code steckt schon im Link.
3. Auf dem Handy die Seite zum Home-Bildschirm hinzufügen.

## Gut zu wissen

- **Passwort vergessen:** Du setzt es im Supabase-Dashboard unter Authentication neu.
- **Pause:** Kostenlose Projekte pausieren nach einer Woche ohne Aktivität. Ein Klick im Dashboard startet sie wieder.
- **E-Mail-Adressen sind ungeprüft.** Eine Sperre hält jemanden mit neuer Adresse nur ab, solange er keinen neuen Einladungscode bekommt.
- **Vor der Öffnung für Fremde** fehlen noch: Impressum, Datenschutzerklärung, SMS-Prüfung.

## Benachrichtigungen

Die Datenbank legt Hinweise in `app.outbox` ab, die Edge Function `supabase/functions/push` verschickt sie. Bei einem neuen Projekt: Function ohne JWT-Prüfung hochladen und ihre URL in `app.push_keys` eintragen. Die Schlüssel erzeugt sie beim ersten Aufruf selbst. Auf dem iPhone geht es nur mit der App auf dem Home-Bildschirm.

Nach Änderungen an CSS oder JavaScript `npm run version-stamp` ausführen, sonst schlägt der Test fehl.

## Regeln ändern

Alle Regeln stehen in `schema.txt`. Die Demo nutzt dieselbe Datei. Für den Server muss die geänderte Funktion zusätzlich im SQL Editor ausgeführt werden.
