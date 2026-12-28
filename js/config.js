// Leer lassen = Demo im Browser. Fuer den Gruppentest beide Werte aus Supabase eintragen (siehe ANLEITUNG.md).
export const SUPABASE_URL = 'https://ultoynvwfitiuxgkgusg.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_UTEJFAjBCSkj-aua4ehMVQ_3c1jnYVl';        // "publishable" oder "anon" key, niemals der secret key
export const CONTACT = 'bencepo.addons@gmail.com';             // Kontakt fuer Fragen und Einsprueche, z. B. eine E-Mail-Adresse
// Oeffentliche Adresse. Bei einem Umzug nur hier, in index.html (og:image) und in supabase/functions/push (APP) aendern.
export const WEB = 'https://bencepo.github.io/onlyFriends/';
// true, sobald in Supabase ein eigener Mailversand (SMTP) eingerichtet ist. Vorher zeigt „Passwort vergessen“ die Kontaktadresse.
export const MAIL = false;
export const NATIVE = location.protocol === 'capacitor:';
export const BASE = NATIVE ? WEB : location.href.split(/[?#]/)[0];
