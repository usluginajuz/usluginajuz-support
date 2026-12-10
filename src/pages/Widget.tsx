import { Check, CodeXml, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bullets, Card, PageHero, PageShell } from '../components/legal';
import { CONTACT_EMAIL } from '../lib/constants';

/**
 * /widget — instrukcja dla firm: rezerwacja Timelly w ramce na własnej stronie.
 * Link można wysłać firmie już z jej adresem: /widget?firma=<nazwa z linku do rezerwacji albo uuid>.
 * Jak ramka działa po stronie apki: uslugi-na-juz/documentation/osadzanie-rezerwacji-mechanizm.md
 */

const APP_ORIGIN = 'https://app.timelly.pl';
// Do kodu trafia wyłącznie UUID firmy: wpisany wprost (samo ID albo adres /company/<uuid>)
// albo znaleziony w bazie po linku do rezerwacji — krótkim kodzie lub nazwie z adresu.
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const LINK_CODE = /^(?:https?:\/\/)?(?:[\w.-]+\/)?([A-Za-z0-9-]{3,60})\/?(?:[?#].*)?$/;

type Look = 'light' | 'dark' | 'auto' | 'custom';

const LOOKS: { key: Look; label: string }[] = [
  { key: 'light', label: 'Timelly jasny' },
  { key: 'dark', label: 'Timelly ciemny' },
  { key: 'auto', label: 'Jasny lub ciemny automatycznie' },
  { key: 'custom', label: 'Kolory mojej strony' },
];

type Palette = { bg: string; accent: string; text: string };

const COLOR_FIELDS = [
  { key: 'bg', label: 'Tło strony' },
  { key: 'accent', label: 'Przyciski' },
  { key: 'text', label: 'Tekst' },
] as const;

const code = (text: string) => (
  <code className="rounded bg-black/5 px-1 py-0.5 text-[13px] dark:bg-white/10">{text}</code>
);

export default function Widget() {
  const [params] = useSearchParams();
  const [firm, setFirm] = useState(params.get('firma') ?? '');
  const [look, setLook] = useState<Look>('light');
  const [colors, setColors] = useState<Palette>({ bg: '#ffffff', accent: '#1b1b38', text: '#111827' });
  // Drugi zestaw: strony, które mają jasny i ciemny wygląd. O tym, który widzi klient, decyduje jego urządzenie.
  const [twoLooks, setTwoLooks] = useState(false);
  const [darkColors, setDarkColors] = useState<Palette>({ bg: '#111827', accent: '#6fa8d0', text: '#f3f4f6' });
  const [previewDark, setPreviewDark] = useState(false);
  const [hideMenu, setHideMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  // Link do rezerwacji → UUID. W kodzie zostaje UUID, nie nazwa: firma może zmienić nazwę w adresie,
  // a ramka wklejona na jej stronie ma działać dalej (i wczytuje się szybciej niż przez link).
  const typedId = UUID.exec(firm)?.[0].toLowerCase();
  const linkCode = typedId ? undefined : LINK_CODE.exec(firm.trim())?.[1];
  // Wyniki szukania po linku, pamiętane do końca wizyty: każde pytanie o istniejący link dolicza
  // firmie wejście z linku, więc o ten sam link pytamy raz.
  const [lookups, setLookups] = useState(new Map<string, { id?: string; failed?: boolean }>());
  const lookup = linkCode ? lookups.get(linkCode) : undefined;
  useEffect(() => {
    if (!linkCode || lookup) return;
    // Po chwili ciszy, nie co literę.
    const timer = setTimeout(async () => {
      let result: { id?: string; failed?: boolean };
      try {
        const { supabase } = await import('../lib/supabase');
        let id: string | undefined;
        // Nazwy w adresie są zapisane małymi literami, krótkie kody rozróżniają wielkość liter.
        for (const code of new Set([linkCode, linkCode.toLowerCase()])) {
          const { data, error } = await supabase.rpc('resolve_short_link', { p_code: code });
          if (error) throw error;
          id = typeof data === 'string' ? /^\/company\/([0-9a-f-]{36})$/i.exec(data)?.[1] : undefined;
          if (id) break;
        }
        result = { id };
      } catch {
        result = { failed: true }; // brak sieci to nie „nie ma takiej firmy”
      }
      setLookups((all) => new Map(all).set(linkCode, result));
    }, 600);
    return () => clearTimeout(timer);
  }, [linkCode, lookup]);
  const retryLookup = () =>
    setLookups((all) => {
      const next = new Map(all);
      next.delete(linkCode ?? '');
      return next;
    });
  const searching = !!linkCode && !lookup;
  const id = typedId ?? lookup?.id;
  const hex = (color: string) => color.slice(1).toUpperCase();
  const paletteQuery = (c: Palette, suffix = '') =>
    `bg${suffix}=${hex(c.bg)}&accent${suffix}=${hex(c.accent)}&text${suffix}=${hex(c.text)}`;
  const address = (parts: string[]) =>
    `${APP_ORIGIN}/company/${id ?? 'ID-FIRMY'}?${['embed=1', hideMenu ? 'menu=0' : '', ...parts].filter(Boolean).join('&')}`;
  const two = look === 'custom' && twoLooks;
  const src = address([
    look === 'dark' ? 'theme=dark' : look === 'auto' ? 'theme=auto' : '',
    look === 'custom' ? paletteQuery(colors) : '',
    two ? paletteQuery(darkColors, '_dark') : '',
  ]);
  // Przy dwóch zestawach podgląd dostaje wybrany zestaw jako jedyny — inaczej o tym, co widać,
  // decydowałoby urządzenie osoby, która ustawia kolory.
  const shown = two && previewDark ? darkColors : colors;
  const livePreview = two ? address([paletteQuery(shown)]) : src;
  const snippet = `<iframe src="${src}"
  title="Rezerwacja online" style="width:100%;height:760px;border:0"
  allow="otp-credentials; clipboard-write" loading="lazy"></iframe>`;

  // Podgląd wczytuje się po chwili ciszy: przeciąganie w próbniku kolorów zmienia adres wiele razy na sekundę.
  const [previewSrc, setPreviewSrc] = useState(livePreview);
  useEffect(() => {
    const timer = setTimeout(() => setPreviewSrc(livePreview), 500);
    return () => clearTimeout(timer);
  }, [livePreview]);

  const copy = () =>
    navigator.clipboard.writeText(snippet).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => {}, // przeglądarka odmówiła — kod da się zaznaczyć ręcznie
    );

  const pickers = (set: Palette, onChange: (next: Palette) => void, group: string) => (
    <div role="group" aria-label={group} className="mt-4 grid grid-cols-3 gap-3">
      {COLOR_FIELDS.map((field) => (
        <label key={field.key} className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-neutral-600 dark:text-neutral-300">
            {field.label}
          </span>
          <input
            type="color"
            value={set[field.key]}
            onChange={(e) => onChange({ ...set, [field.key]: e.target.value })}
            className="h-11 w-full cursor-pointer rounded-xl border border-black/10 bg-white p-1 dark:border-white/15 dark:bg-white/5"
          />
          <span className="mt-1 block font-mono text-xs text-neutral-500 dark:text-neutral-400">
            {set[field.key].toUpperCase()}
          </span>
        </label>
      ))}
    </div>
  );

  // Tło pod ramką, zanim się wczyta; w trybie automatycznym ramka maluje je sama.
  const pageBg =
    look === 'custom' ? shown.bg : look === 'dark' ? '#111827' : look === 'auto' ? undefined : '#f5f6fa';
  // Ramka wchodzi dopiero z adresem właściwej firmy — nie ze starym, który czeka na opóźnienie wyżej.
  const previewReady = !!id && previewSrc.includes(id);

  return (
    <PageShell>
      <PageHero
        icon={CodeXml}
        title="Rezerwacja Timelly na Twojej stronie"
        subtitle="Wklej jeden kawałek kodu, a klienci umówią wizytę bez wychodzenia z Twojej strony. Rezerwacje trafiają do tego samego kalendarza co z aplikacji."
      />

      <div className="grid w-full max-w-[1080px] grid-cols-1 gap-x-6 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start">
        <div>
          <Card>
            <h2 className="mb-4 text-lg font-bold text-ink dark:text-white">1. Firma i wygląd</h2>

            <label
              htmlFor="firma"
              className="mb-1.5 block text-sm font-semibold text-ink dark:text-white"
            >
              Link do rezerwacji w Timelly
            </label>
            <input
              id="firma"
              value={firm}
              onChange={(e) => setFirm(e.target.value)}
              placeholder="app.timelly.pl/twoja-nazwa"
              spellCheck={false}
              autoComplete="off"
              aria-describedby="firma-opis"
              className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 font-mono text-[13px] text-ink outline-none placeholder:text-neutral-400 focus:border-ink dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-accent"
            />
            <p
              id="firma-opis"
              role="status"
              className="mt-1.5 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400"
            >
              {id ? (
                'Sprawdź w podglądzie, czy to właściwa firma.'
              ) : searching ? (
                'Szukam firmy…'
              ) : linkCode ? (
                <>
                  {lookup?.failed
                    ? 'Nie udało się sprawdzić linku. Sprawdź internet i '
                    : 'Nie znaleźliśmy firmy pod tym adresem. Sprawdź, czy link jest wklejony w całości, i '}
                  <button
                    type="button"
                    onClick={retryLookup}
                    className="font-semibold text-ink underline underline-offset-2 dark:text-accent"
                  >
                    spróbuj ponownie
                  </button>
                  .
                </>
              ) : (
                'Wklej link, pod którym klienci rezerwują u Ciebie w Timelly, np. app.timelly.pl/twoja-nazwa. Zadziała też krótki link i samo ID firmy.'
              )}
            </p>

            <p className="mb-1.5 mt-5 text-sm font-semibold text-ink dark:text-white">Wygląd</p>
            <div className="flex flex-wrap gap-2">
              {LOOKS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={look === item.key}
                  onClick={() => setLook(item.key)}
                  className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${
                    look === item.key
                      ? 'border-ink bg-ink text-white dark:border-accent dark:bg-accent dark:text-ink'
                      : 'border-black/10 text-ink hover:border-black/25 dark:border-white/15 dark:text-white dark:hover:border-white/30'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {look === 'auto' ? (
              <p className="mt-3 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                Ramka jest jasna albo ciemna tak, jak klient ma ustawiony telefon lub komputer, i
                zmienia się razem z nim. Wybierz to, jeśli Twoja strona też ma oba wyglądy.
              </p>
            ) : null}

            {look === 'custom' ? (
              <>
                {pickers(colors, setColors, 'Kolory strony')}
                <label className="mt-4 flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={twoLooks}
                    onChange={(e) => {
                      setTwoLooks(e.target.checked);
                      setPreviewDark(e.target.checked);
                    }}
                    className="mt-0.5 h-4 w-4 accent-ink dark:accent-accent"
                  />
                  <span className="text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">
                    Moja strona ma też ciemny wygląd
                  </span>
                </label>
                {twoLooks ? (
                  <>
                    <p className="mt-4 text-[13px] font-semibold text-ink dark:text-white">
                      Kolory na ciemny wygląd
                    </p>
                    {pickers(darkColors, setDarkColors, 'Kolory na ciemny wygląd')}
                    <p className="mt-3 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                      Te kolory zobaczą klienci, którzy mają ciemny wygląd telefonu lub komputera.
                      Ramka przełącza się sama, razem z urządzeniem klienta.
                    </p>
                  </>
                ) : null}
              </>
            ) : null}

            <label className="mt-5 flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={hideMenu}
                onChange={(e) => setHideMenu(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-ink dark:accent-accent"
              />
              <span className="text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">
                Ukryj kartę menu{' '}
                <span className="text-neutral-500 dark:text-neutral-400">
                  (dla lokali, które mają menu na swojej stronie)
                </span>
              </span>
            </label>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink dark:text-white">2. Kod do wklejenia</h2>
              <button
                type="button"
                onClick={copy}
                disabled={!id}
                className="flex shrink-0 items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white transition-opacity hover:opacity-85 disabled:opacity-40 dark:bg-accent dark:text-ink"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Skopiowano' : 'Kopiuj'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap break-words rounded-xl bg-ink p-4 font-mono text-[12.5px] leading-relaxed text-neutral-100 dark:bg-black/40">
              {snippet}
            </pre>
            <p
              role="status"
              className="mt-2 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400"
            >
              {id
                ? copied
                  ? 'Kod jest w schowku.'
                  : 'Kod zmienia się razem z ustawieniami powyżej.'
                : 'Wklej link do rezerwacji, żeby skopiować gotowy kod.'}
            </p>
          </Card>
        </div>

        <div className="mb-4">
          <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink dark:text-white">Podgląd</p>
            {two ? (
              <div role="group" aria-label="Zestaw kolorów w podglądzie" className="flex gap-1.5">
                {[
                  { dark: false, label: 'Jasny' },
                  { dark: true, label: 'Ciemny' },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={previewDark === item.dark}
                    onClick={() => setPreviewDark(item.dark)}
                    className={`rounded-full border px-3 py-1 text-[13px] font-semibold transition-colors ${
                      previewDark === item.dark
                        ? 'border-ink bg-ink text-white dark:border-accent dark:bg-accent dark:text-ink'
                        : 'border-black/10 text-ink hover:border-black/25 dark:border-white/15 dark:text-white dark:hover:border-white/30'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div
            className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10"
            style={previewReady ? { backgroundColor: pageBg } : undefined}
          >
            {previewReady ? (
              <iframe
                key={previewSrc}
                src={previewSrc}
                title="Podgląd rezerwacji"
                allow="otp-credentials; clipboard-write"
                className="block h-[760px] w-full border-0"
              />
            ) : (
              <p className="flex h-[240px] items-center justify-center px-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
                Wklej link do rezerwacji, żeby zobaczyć podgląd.
              </p>
            )}
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            To prawdziwy widok rezerwacji, nie makieta — nie umawiaj w nim wizyty na próbę. Na
            szerokiej stronie (ramka od 1024 px) rezerwacja układa się w dwie kolumny.
          </p>
        </div>
      </div>

      <div className="w-full max-w-[600px]">
        <Card>
          <h2 className="mb-3 text-lg font-bold text-ink dark:text-white">3. Gdzie wkleić kod</h2>
          <Bullets
            items={[
              <>
                <strong>WordPress (edytor blokowy)</strong> — w miejscu, gdzie ma stanąć
                rezerwacja, dodaj blok „Własny HTML” i wklej kod.
              </>,
              <>
                <strong>Elementor</strong> — przeciągnij na stronę widżet „HTML” i wklej kod.
              </>,
              <>
                <strong>Inny kreator stron</strong> — poszukaj elementu o nazwie „HTML”, „Osadź
                kod” albo „Embed” i wklej kod.
              </>,
              <>
                Kod znika po zapisaniu? Kreator usuwa ramki wklejane z konta bez pełnych uprawnień
                — wklej go jako administrator strony. Na WordPress.com ramki działają dopiero w
                planie, który pozwala instalować wtyczki.
              </>,
            ]}
          />
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-bold text-ink dark:text-white">Warto wiedzieć</h2>
          <Bullets
            items={[
              <>
                Ramka ma stałą wysokość i przewija się w środku. 760 px pasuje do większości
                stron; zmienisz to w kodzie, w miejscu {code('height:760px')}.
              </>,
              'Z koloru tła ramka sama wybiera jasny albo ciemny wygląd, a kolory, które byłyby nieczytelne, poprawia.',
              'Klient potwierdza rezerwację numerem telefonu i kodem SMS — w tej samej ramce, bez przechodzenia na inną stronę.',
              'W ramce nie ma nagłówka firmy, adresu ani mapy dojazdu: te rzeczy są już na Twojej stronie.',
              'Płatność odbywa się na miejscu, jak przy rezerwacji z aplikacji.',
            ]}
          />
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-bold text-ink dark:text-white">Parametry w adresie</h2>
          <Bullets
            muted
            items={[
              <>{code('embed=1')} — włącza widok do osadzenia (wymagany).</>,
              <>
                {code('bg')}, {code('accent')}, {code('text')} — tło strony, kolor przycisków i
                kolor tekstu, w zapisie {code('RRGGBB')} bez „#”.
              </>,
              <>
                {code('theme=dark')} albo {code('theme=auto')} — ciemny wygląd Timelly albo
                automatyczny (jak w urządzeniu klienta), gdy nie podajesz własnych kolorów.
              </>,
              <>
                {code('bg_dark')}, {code('accent_dark')}, {code('text_dark')} — te same trzy kolory
                dla klientów z ciemnym wyglądem urządzenia. Gdy je podasz, ramka sama przełącza się
                między zestawami.
              </>,
              <>
                Strona ma własny przycisk jasny/ciemny? Ustaw na ramce styl{' '}
                {code('color-scheme: light')} albo {code('color-scheme: dark')} — w Chrome i
                Firefoksie ramka pójdzie za nim, w Safari patrzy na urządzenie.
              </>,
              <>{code('menu=0')} — bez karty menu.</>,
              <>
                Te same parametry działają po Twoim linku do rezerwacji, np.{' '}
                {code('app.timelly.pl/twoja-nazwa?embed=1')}. Ramka wczytuje się wtedy chwilę
                dłużej, a gdy zmienisz nazwę w adresie, przestanie działać albo — jeśli tę nazwę
                weźmie inna firma — pokaże jej rezerwację. Dlatego kod powyżej ma stały adres firmy.
              </>,
            ]}
          />
          <p className="mt-4 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
            Coś nie działa albo potrzebujesz innego układu? Napisz:{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-semibold text-ink underline underline-offset-2 dark:text-accent"
            >
              {CONTACT_EMAIL}
            </a>
          </p>
        </Card>
      </div>
    </PageShell>
  );
}
