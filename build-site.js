// Builds _site for GitHub Pages: the game page, plus server.js, the bundled room server that Neon downloads (neon-loader.mjs).
const fs = require('fs');
fs.rmSync('_site', { recursive: true, force: true }); fs.cpSync('public', '_site', { recursive: true });
fs.copyFileSync('public/index.html', '_site/admin.html'); // Pages serves it at /admin
require('esbuild').buildSync({ entryPoints: ['neon.js'], bundle: true, platform: 'node', target: 'node24', format: 'cjs', external: ['bufferutil', 'utf-8-validate'], outfile: '_site/server.js' });
