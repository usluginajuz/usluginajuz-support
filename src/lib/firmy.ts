// Lista firm z Timelly dla /firmy: wspólna dla strony (React) i dla kopii wpisanej do HTML-a przy budowaniu (vite.config.ts),
// żeby robot Google dostał linki do profili bez uruchamiania skryptów. Bez importu klienta Supabase: plik czyta też Node.

/** Wiersz z RPC get_public_profiles: tylko firmy widoczne, nietestowe, bez sandboxów i „tylko dla zaproszonych”. */
export type Firma = {
  company_id: string;
  code: string | null;
  name: string | null;
  city: string | null;
  adres: string | null;
  category: string | null;
};

export const FIRMY_META = {
  title: 'Firmy w Timelly — rezerwacja online',
  description:
    'Salony, barberzy, restauracje i rozrywka z Timelly. Wybierz firmę i zarezerwuj termin online, bez dzwonienia.',
};

const APP = 'https://app.timelly.pl';

/** Profil pod adresem z nazwą (app.timelly.pl/enklawa); firma bez niego pod /company/<id>. Bez krótkich kodów. */
export const profileUrl = (f: Firma) => (f.code ? `${APP}/${f.code}` : `${APP}/company/${f.company_id}`);

export const firmName = (f: Firma) => (f.name ?? '').trim();

/** Miasta od tego z największą liczbą firm (jak directory() w app/+middleware.ts), firmy w mieście alfabetycznie. */
export function byCity(list: Firma[]): [string, Firma[]][] {
  const groups = new Map<string, Firma[]>();
  for (const f of list) {
    const city = f.city?.trim() || 'Inne';
    groups.set(city, [...(groups.get(city) ?? []), f]);
  }
  for (const firms of groups.values()) firms.sort((a, b) => firmName(a).localeCompare(firmName(b), 'pl'));
  return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'pl'));
}

/** „Fryzjer · Proletariacka 19/u6”, bez pustych części. */
export const firmDetails = (f: Firma) => [f.category, f.adres?.trim()].filter(Boolean).join(' · ');

/** 1 firma, 2–4 firmy (bez 12–14), 5 firm. */
export function firmsCount(n: number) {
  const last = n % 10;
  const teen = n % 100 >= 12 && n % 100 <= 14;
  return `${n} ${n === 1 ? 'firma' : last >= 2 && last <= 4 && !teen ? 'firmy' : 'firm'}`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Zwykły HTML listy do pliku firmy.html: React po starcie podmienia go na tę samą listę w wyglądzie strony. */
export function firmyHtml(list: Firma[]) {
  const sections = byCity(list)
    .map(
      ([city, firms]) =>
        `<section><h2>${esc(city)}</h2><ul>` +
        firms
          .map((f) => {
            const details = firmDetails(f);
            return `<li><a href="${esc(profileUrl(f))}">${esc(firmName(f))}</a>${details ? ` — ${esc(details)}` : ''}</li>`;
          })
          .join('') +
        `</ul></section>`,
    )
    .join('');
  return `<main><h1>Firmy w Timelly</h1><p>${esc(firmsCount(list.length))}. Wybierz firmę i zarezerwuj termin online, bez dzwonienia.</p>${sections}</main>`;
}
