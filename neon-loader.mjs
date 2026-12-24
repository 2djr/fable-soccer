// The only file deployed to Neon (as index.mjs). It runs the server.js that build-site.js puts on GitHub Pages, so a push to main updates the server too:
// Neon stops the function when nobody is connected, and the next start downloads the new one.
import { createRequire } from 'node:module';
let app;
const load = async () => {
  const r = await fetch('https://2djr.github.io/fable-soccer/server.js', { cache: 'no-store' });
  if (!r.ok) throw new Error('server.js ' + r.status);
  const m = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', await r.text())(m, m.exports, createRequire(import.meta.url), import.meta.dirname);
  return m.exports;
};
export default { fetch: async req => (await (app ??= load().catch(e => { app = null; throw e; })))(req) };
