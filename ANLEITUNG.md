# OnlyFriends: Gruppentest einrichten

Ohne diese Schritte läuft die App als Demo im Browser. Für den Test mit echten Leuten braucht sie eine gemeinsame Datenbank.

## 1. Datenbank anlegen

1. Auf supabase.com ein kostenloses Projekt anlegen, Region Frankfurt.
2. Unter **Authentication** bei der Anmeldung per E-Mail die Option **Confirm email** ausschalten. Der kostenlose Mailversand reicht für eine Testgruppe nicht. Den Zugang regeln stattdessen die Einladungscodes.
3. Im **SQL Editor** den Inhalt von `supabase-setup.sql` einfügen und einmal ausführen. Unten erscheint dein Startcode. Notieren und nicht weitergeben: Er macht dich zum Admin.
4. In den API-Einstellungen Projekt-URL und **publishable key** (oder anon key) kopieren. Den secret key nie verwenden.

## 2. App verbinden

In `js/config.js` URL, Key und eine Kontaktadresse eintragen.

## 3. App hochladen

Alle Dateien auf einen Webspace mit HTTPS legen, zum Beispiel GitHub Pages. Diese drei Teile braucht der Server-Betrieb nicht: `vendor/pglite`, `js/demo.js`, `js/demo-setup.txt`.

## 4. Leute einladen

1. App öffnen, Konto erstellen, Startcode eingeben.
2. Profil > Verwaltung > Neuer Code. Jeder Code gilt für eine Person.
3. Auf dem Handy die Seite zum Home-Bildschirm hinzufügen.

## Gut zu wissen

- **Passwort vergessen:** Du setzt es im Supabase-Dashboard unter Authentication neu.
- **Pause:** Kostenlose Projekte pausieren nach einer Woche ohne Aktivität. Ein Klick im Dashboard startet sie wieder.
- **E-Mail-Adressen sind ungeprüft.** Eine Sperre hält jemanden mit neuer Adresse nur ab, solange er keinen neuen Einladungscode bekommt.
- **Vor der Öffnung für Fremde** fehlen noch: Impressum, Datenschutzerklärung, SMS-Prüfung, Push-Nachrichten.

## Regeln ändern

Alle Regeln stehen in `schema.txt`. Die Demo nutzt dieselbe Datei. Für den Server muss die geänderte Funktion zusätzlich im SQL Editor ausgeführt werden.
