// Ort in der Karten-App oeffnen, Termin in den Kalender legen
const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
export const mapUrl = (place, district) => { const q = encodeURIComponent(`${place}, ${district}, Hannover`); return apple ? 'https://maps.apple.com/?q=' + q : 'https://www.google.com/maps/search/?api=1&query=' + q; };
const stamp = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, '');
// Installierte App auf dem iPhone: Links nach aussen landen in einem Fenster ohne Anmeldung, und den Standardbrowser kann man dort nicht ansprechen.
// Deshalb gezielt Chrome (googlechromes://), als zweiter Weg Safari (x-safari-https://, ab iOS 17). Ueberall sonst reicht ein normaler Link.
const ios = /iPhone|iPad/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, extern = ios && navigator.standalone;
export const inChrome = u => extern ? u.replace(/^https/, 'googlechromes') : u;
export const inSafari = u => extern ? (+(navigator.userAgent.match(/OS (\d+)_/)?.[1] ?? 17) >= 17 ? 'x-safari-' : '') + u : '';
export const istApple = apple;
// Kalenderdatei vom Server (Edge Function cal); ohne e = Abo aller eigenen Treffen
export const calUrl = (server, k, l, e) => `${server.replace(/\/$/, '')}/functions/v1/cal?${new URLSearchParams({ k, l, ...(e && { e }) })}`;
export const googleCal = c => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `Former Strangers: ${c.title}`, dates: `${stamp(c.starts)}/${stamp(c.ends)}`, location: c.where, details: c.url });
// Zeilen im Kalenderformat duerfen hoechstens 75 Bytes lang sein, laengere werden mit Leerzeichen fortgesetzt
const fold = l => { const o = []; let x = ''; for (const c of l) { if (new TextEncoder().encode(x + c).length > 73) { o.push(x); x = ' '; } x += c; } return [...o, x].join('\r\n'); };
const clean = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
export const icsText = (c, now = Date.now()) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Former Strangers//DE', 'BEGIN:VEVENT', `UID:${c.id}@former-strangers`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(c.starts)}`, `DTEND:${stamp(c.ends)}`,
  `SUMMARY:${clean('Former Strangers: ' + c.title)}`, `LOCATION:${clean(c.where)}`, `URL:${c.url}`, 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
export async function ics(c) {
  const f = new File([icsText(c)], 'treffen.ics', { type: 'text/calendar' });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
