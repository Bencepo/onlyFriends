// Leer lassen = Demo im Browser. Fuer den Gruppentest beide Werte aus Supabase eintragen (siehe ANLEITUNG.md).
export const SUPABASE_URL = 'https://ultoynvwfitiuxgkgusg.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_UTEJFAjBCSkj-aua4ehMVQ_3c1jnYVl';        // "publishable" oder "anon" key, niemals der secret key
export const CONTACT = 'bencepo.addons@gmail.com';             // Kontakt fuer Fragen und Einsprueche, z. B. eine E-Mail-Adresse
// Oeffentliche Adresse fuer Einladungen und Check-in-Codes, wenn die App nativ laeuft
export const NATIVE = location.protocol === 'capacitor:';
export const BASE = NATIVE ? 'https://bencepo.github.io/onlyFriends/' : location.href.split(/[?#]/)[0];
