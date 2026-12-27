// Haengt an CSS und Module einen Fingerabdruck, damit Browser nach einem Update nie alte Dateien zeigen.
// "npm run version-stamp" schreibt ihn in index.html, "npm test" prueft ihn.
import fs from 'fs'; import crypto from 'crypto';
const R = new URL('..', import.meta.url).pathname, js = fs.readdirSync(R + 'js').filter(f => f.endsWith('.js')).sort();
const h = crypto.createHash('sha256'); for (const f of ['app.css', ...js.map(f => 'js/' + f)]) h.update(fs.readFileSync(R + f)); const v = h.digest('hex').slice(0, 8);
const old = fs.readFileSync(R + 'index.html', 'utf8');
const map = `<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(js.map(f => ['./js/' + f, `./js/${f}?v=${v}`])) })}</script>`;
const neu = old.replace(/<script type="importmap">.*?<\/script>\n/, '').replace(/href="app\.css[^"]*"/, `href="app.css?v=${v}"`).replace(/<script type="module" src="js\/app\.js[^"]*">/, `${map}\n<script type="module" src="js/app.js?v=${v}">`);
if (process.argv[2] === 'check') { if (neu !== old) { console.error('Fingerabdruck veraltet: "npm run version-stamp" ausfuehren.'); process.exit(1); } console.log('ok   Version', v); }
else { fs.writeFileSync(R + 'index.html', neu); console.log(v); }
