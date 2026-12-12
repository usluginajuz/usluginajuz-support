import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { FIRMY_META, firmyHtml, type Firma } from './src/lib/firmy';

/**
 * Przy budowaniu dokłada dist/firmy.html: index.html z listą firm z bazy już w HTML-u (Vercel z cleanUrls oddaje go pod
 * /firmy, zanim przepisze adres na „/”), więc robot Google widzi linki do profili bez uruchamiania skryptów. W przeglądarce
 * strona i tak pobiera świeżą listę. Gdy baza nie odpowie, pliku nie ma i /firmy działa jak każda inna trasa.
 */
function firmyPrerender(env: Record<string, string>): Plugin {
  return {
    name: 'firmy-prerender',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_, bundle) {
      const index = bundle['index.html'];
      const url = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_ANON_KEY;
      try {
        if (index?.type !== 'asset') throw new Error('brak index.html w paczce');
        if (!url || !key) throw new Error('brak VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY');
        const res = await fetch(`${url}/rest/v1/rpc/get_public_profiles`, {
          method: 'POST',
          headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
          body: '{}',
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const list = (await res.json()) as Firma[];
        if (!Array.isArray(list) || !list.length) throw new Error('pusta lista');
        const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
        const json = JSON.stringify(list).replace(/</g, '\\u003c');
        const html = String(index.source)
          .replace(/<title>[^<]*<\/title>/, `<title>${FIRMY_META.title}</title>`)
          .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, `$1${attr(FIRMY_META.description)}"`)
          .replace(/(<meta\s+property="og:title"\s+content=")[^"]*"/, `$1${attr(FIRMY_META.title)}"`)
          .replace(/(<meta\s+property="og:description"\s+content=")[^"]*"/, `$1${attr(FIRMY_META.description)}"`)
          .replace('</head>', '  <link rel="canonical" href="https://www.timelly.pl/firmy" />\n  </head>')
          .replace('<div id="root"></div>', () => `<div id="root">${firmyHtml(list)}</div>`)
          // treść z bazy przez funkcję: w zwykłym tekście zamiany „$&”, „$$” z nazwy firmy byłyby wzorcami replace
          .replace('</body>', () => `  <script id="firmy-dane" type="application/json">${json}</script>\n  </body>`);
        this.emitFile({ type: 'asset', fileName: 'firmy.html', source: html });
        console.log(`firmy.html: ${list.length} firm wpisanych do HTML-a`);
      } catch (e) {
        console.warn(`firmy.html pominięty (${(e as Error).message}): /firmy pobierze listę dopiero w przeglądarce`);
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), firmyPrerender(loadEnv(mode, '.', 'VITE_'))],
}));
