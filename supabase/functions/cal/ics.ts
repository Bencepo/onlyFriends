// Baut die Kalenderdatei. Eigene Datei ohne Deno, damit sie sich mit Node testen laesst.
const CATS: Record<string, [string, string]> = {
  food: ['Zusammen essen', 'Eat together'], coffee: ['Kaffeerunde', 'Coffee round'], bar: ['Auf ein Getränk', 'Grab a drink'],
  walk: ['Spaziergang', 'Go for a walk'], sport: ['Sport treiben', 'Play sports'], games: ['Spieleabend', 'Game night'],
  culture: ['Kultur erleben', 'Culture trip'], music: ['Konzert und Musik', 'Live music'], outdoor: ['Raus ins Grüne', 'Out in nature'], learn: ['Zusammen lernen', 'Learn together'],
};
const DISTRICTS: Record<string, string> = { mitte: 'Mitte', nordstadt: 'Nordstadt', list: 'List', oststadt: 'Oststadt', suedstadt: 'Südstadt', lindennord: 'Linden-Nord', lindenmitte: 'Linden-Mitte', lindensued: 'Linden-Süd', calenberg: 'Calenberger Neustadt', vahrenwald: 'Vahrenwald', herrenhausen: 'Herrenhausen', stoecken: 'Stöcken', bothfeld: 'Bothfeld', kleefeld: 'Kleefeld', kirchrode: 'Kirchrode', misburg: 'Misburg', doehren: 'Döhren', ricklingen: 'Ricklingen', badenstedt: 'Badenstedt', langenhagen: 'Langenhagen' };
const stamp = (d: string | number) => new Date(d).toISOString().replace(/[-:]|\.\d+/g, '');
const uhr = (d: string, en: boolean) => new Intl.DateTimeFormat(en ? 'en-GB' : 'de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
const clean = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, '\\n');
// Zeilen duerfen hoechstens 75 Bytes lang sein, laengere gehen mit Leerzeichen weiter
const fold = (l: string) => { const o: string[] = []; let x = ''; for (const c of l) { if (new TextEncoder().encode(x + c).length > 73) { o.push(x); x = ' '; } x += c; } return [...o, x].join('\r\n'); };
export type Treffen = { id: string; category: string; district: string; place: string | null; place_at: string; starts: string; ends: string; open: boolean };

export function kalender(l: Treffen[], en: boolean, app: string, abo: boolean, now = Date.now()) {
  const n = en ? 1 : 0;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Former Strangers//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...(abo ? ['X-WR-CALNAME:Former Strangers', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'] : []),
    ...l.flatMap(e => ['BEGIN:VEVENT', `UID:${e.id}@former-strangers`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(e.starts)}`, `DTEND:${stamp(e.ends)}`,
      `SUMMARY:${clean((CATS[e.category]?.[n] ?? 'Former Strangers') + (abo && e.open ? (en ? ' (not confirmed yet)' : ' (noch offen)') : ''))}`,
      `LOCATION:${clean([e.place, DISTRICTS[e.district], 'Hannover'].filter(Boolean).join(', '))}`, `DESCRIPTION:${clean((e.place === null ? (en ? 'Exact meeting point in the app from ' : 'Genauer Treffpunkt in der App ab ') + uhr(e.place_at, en) + '\n' : '') + app + '#e-' + e.id)}`, `STATUS:${e.open ? 'TENTATIVE' : 'CONFIRMED'}`, 'END:VEVENT']),
    'END:VCALENDAR', ''].map(fold).join('\r\n');
}
