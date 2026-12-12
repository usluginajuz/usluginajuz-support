import { ChevronRight, MapPin, Store } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Card, PageHero, PageShell } from '../components/legal';
import { byCity, firmDetails, firmName, firmsCount, profileUrl, type Firma } from '../lib/firmy';

/** Lista wpisana do firmy.html przy budowaniu (vite.config.ts): od razu ta sama treść co w HTML-u, bez mignięcia ładowania. */
function builtList(): Firma[] | null {
  const el = document.getElementById('firmy-dane');
  try {
    return el ? (JSON.parse(el.textContent ?? '') as Firma[]) : null;
  } catch {
    return null;
  }
}

/** /firmy: firmy z Timelly po miastach, każda z linkiem do profilu w apce. Linki to zwykłe <a href> dla robota Google. */
export default function Firmy() {
  const [firms, setFirms] = useState<Firma[] | null>(builtList);
  const [failed, setFailed] = useState(false);

  // zawsze świeża lista z bazy: nowa firma pojawia się od razu, a nie dopiero po kolejnym wdrożeniu strony
  useEffect(() => {
    let live = true;
    // klient Supabase na żądanie, jak w formularzu spotkania: nie wchodzi do głównej paczki strony promo
    import('../lib/supabase')
      .then(({ supabase }) => supabase.rpc('get_public_profiles'))
      .then(({ data, error }) => {
        if (!live) return;
        if (error || !data) setFailed(true);
        else setFirms(data as Firma[]);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  return (
    <PageShell>
      <PageHero
        icon={Store}
        title="Firmy w Timelly"
        subtitle={
          firms
            ? `${firmsCount(firms.length)}. Wybierz firmę i zarezerwuj termin online, bez dzwonienia.`
            : 'Wybierz firmę i zarezerwuj termin online, bez dzwonienia.'
        }
      />

      {firms ? (
        byCity(firms).map(([city, list]) => (
          <Card key={city}>
            <h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold text-ink dark:text-white">
              <MapPin className="h-4 w-4 text-ink dark:text-accent" />
              {city}
              <span className="text-sm font-semibold text-neutral-400">{list.length}</span>
            </h2>
            <ul className="divide-y divide-black/10 dark:divide-white/10">
              {list.map((f) => {
                const details = firmDetails(f);
                return (
                  <li key={f.company_id}>
                    <a href={profileUrl(f)} className="group flex items-center gap-3 py-3">
                      <span className="flex-1">
                        <span className="block text-[15px] font-bold text-ink group-hover:underline dark:text-white">
                          {firmName(f)}
                        </span>
                        {details ? (
                          <span className="block text-[13px] text-neutral-500 dark:text-neutral-400">{details}</span>
                        ) : null}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))
      ) : failed ? (
        <p className="max-w-[600px] text-center text-[15px] text-neutral-500 dark:text-neutral-400" role="alert">
          Nie udało się wczytać listy firm. Odśwież stronę za chwilę.
        </p>
      ) : (
        <p className="text-[15px] text-neutral-500 dark:text-neutral-400">Wczytuję listę firm…</p>
      )}
    </PageShell>
  );
}
