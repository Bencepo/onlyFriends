// Stellt den Ordner www fuer die native App zusammen (ohne die Web-Demo)
import fs from 'fs';
const R = new URL('..', import.meta.url).pathname; fs.rmSync(R + 'www', { recursive: true, force: true }); fs.mkdirSync(R + 'www/vendor', { recursive: true });
for (const f of ['index.html', 'app.css', 'icon.svg', 'icon.png', ...fs.readdirSync(R).filter(f => /^icon-/.test(f))]) fs.copyFileSync(R + f, R + 'www/' + f);
fs.cpSync(R + 'js', R + 'www/js', { recursive: true }); for (const f of fs.readdirSync(R + 'vendor')) if (f !== 'pglite') fs.copyFileSync(R + 'vendor/' + f, R + 'www/vendor/' + f);
for (const f of ['demo.js', 'demo-setup.txt']) fs.rmSync(R + 'www/js/' + f, { force: true });
