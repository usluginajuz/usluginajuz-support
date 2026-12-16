import { Fragment, useEffect, useLayoutEffect, useReducer, useRef, type ReactNode } from 'react';
import { Ic, StatusBar } from './AppScreens';
import type { NazwaIkony } from './ikony';
import { Slowa, useOdslona } from './odslona';
import { asset, reducedMotion } from './shared';
import './apka.css';
import './cena.css';

/*
 * Dwa ekrany apki 1:1 jak w AppScreens.tsx: układ, kolory, rozmiary i ikony z kodu React Native (1 px = 1 dp), podstawa
 * ekranu to klasa `.apka` z apka.css, reszta w cena.css. Źródła: ClientStatsScreen + ClientHero (ClientHeader,
 * ClientLastVisit), BookingClientRow, PhoneDisplay, ClientDiscountCard, parts.tsx (Chip, ProgressTrack, Divider, BigStats),
 * LinksScreen, ScreenHeader + BackButton + HeaderContactLogo. Zmiana wyglądu w apce = poprawka tutaj i w cena.css.
 */

// Kolory apki (constants/colors.ts, jasny motyw)
const NAVY = '#1b1c38';
const T2 = '#6B7280';
const T3 = '#9CA3AF';
const ERR = '#EF4444';
const ACCENT = '#73a8dc';

/** ScreenHeader z BackButton: strzałka, tytuł, logo Timelly po prawej (HeaderContactLogo). */
const Header = ({ title }: { title: string }) => (
  <div className="ekr-nagl">
    <span className="cena-lewo">
      <Ic n="Ionicons:chevron-back" s={24} c={T2} />
      <span className="ekr-tytul">{title}</span>
    </span>
    <img className="ekr-logo" src={asset('ikona-apki.png')} alt="" width={40} height={40} />
  </div>
);

// ── Karta klienta, który przestał przychodzić (dane przykładowe) ──
// Klient z kontem („Ma konto”, bez ołówka edycji), bez rabatu i bez zapisu na liście oczekujących. Napisy jak liczy ClientHero:
const ODSTEP = 28; // summary.avg_interval_days
const DNI = 126; // daysSince(last_visit); lost: brak następnej wizyty i 126 > 2 × 28
const RAZY = Math.floor(DNI / ODSTEP); // chip „4× dłużej niż zwykle”
const MIES = Math.floor(DNI / 30); // daysAgo: „4 mies. temu”
// BigStats (compact, bo trzy kolumny); daty z formatDateShortNoWeekday, czyli z rokiem
const LICZBY: [NazwaIkony, string, string][] = [
  ['Ionicons:repeat-outline', `${ODSTEP} dni`, 'zwykły odstęp'],
  ['Ionicons:flag-outline', '12 mar 2026', 'pierwsza wizyta'],
  ['Ionicons:time-outline', '11 sie 2026', 'ostatnia wizyta'],
];

function ClientCard() {
  const ref = useRef<HTMLDivElement>(null);
  // adjustsFontSizeToFit z BigStats: data, która nie mieści się w kolumnie, dostaje mniejszą czcionkę (szerokości w dp, przed skalą ekranu)
  useLayoutEffect(() => {
    for (const el of ref.current!.querySelectorAll<HTMLElement>('.cena-wartosc')) {
      for (let f = 20; el.scrollWidth > el.clientWidth && f > 10; ) el.style.fontSize = `${(f -= 0.5)}px`;
    }
  }, []);
  return (
    <div className="apka" ref={ref}>
      <StatusBar />
      <Header title="Klient" />
      <div className="cena-tresc">
        <div className="cena-karta cena-kto">
          <div className="cena-wiersz">
            <span className="cena-awatar">M</span>
            <span className="cena-info">
              <span className="cena-imie">Michał K.</span>
              {/* numer celowo zamaskowany na stronie */}
              <span className="cena-telefon">
                <i className="cena-flaga" />
                +48 512 *** 044
              </span>
              <span className="cena-rola">
                <Ic n="AntDesign:user" s={13} c={T2} />
                Ma konto
              </span>
            </span>
          </div>
          <span className="cena-chip">Przestał przychodzić</span>
        </div>
        {/* u klienta, który przestał przychodzić, główną akcją jest SMS */}
        <div className="cena-akcje">
          <span className="cena-glowna">
            <Ic n="Ionicons:chatbubble-ellipses-outline" s={18} c="#fff" />
            Napisz SMS
          </span>
          <span className="cena-rzad">
            <span className="cena-druga">
              <Ic n="Ionicons:calendar-outline" s={18} c={NAVY} />
              Umów wizytę
            </span>
            <span className="cena-druga">
              <Ic n="Ionicons:call-outline" s={18} c={NAVY} />
              Zadzwoń
            </span>
          </span>
        </div>
        <div className="cena-rabat">
          <Ic n="Ionicons:pricetag-outline" s={18} c={T2} />
          <span className="cena-rabat-tekst">Brak rabatu klienta</span>
          <span className="cena-przypnij">Przypnij</span>
        </div>
        <div className="cena-karta cena-ostatnia">
          <span className="cena-podpis">Ostatnia wizyta</span>
          <span className="cena-glowka">
            <span className="cena-h1">{MIES} mies. temu</span>
            <span className="cena-chip">{RAZY}× dłużej niż zwykle</span>
          </span>
          <span className="cena-rytm">
            {/* ruch: pasek napełnia się i robi czerwony (cena.css) */}
            <span className="cena-tor">
              <i className="cena-wyp" />
            </span>
            <span className="cena-dni">{DNI} dni bez wizyty</span>
          </span>
          <i className="cena-kreska" />
          <span className="cena-liczby">
            {LICZBY.map(([icon, value, label], i) => (
              <Fragment key={label}>
                {i > 0 ? <i className="cena-dzialka" /> : null}
                <span className="cena-kol">
                  <Ic n={icon} s={18} c={T3} />
                  <span className="cena-wartosc">{value}</span>
                  <span className="cena-etyk">{label}</span>
                </span>
              </Fragment>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Linki i źródła: same linki własne firmy (bez wbudowanych kanałów apki i bez „Powiadomień z aplikacji”), dane przykładowe ──
const LINKI = [
  { nazwa: 'Instagram', kiedy: 'dziś', okno: 48, razem: 212 },
  { nazwa: 'Ulotka w recepcji', kiedy: 'wczoraj', okno: 17, razem: 64 },
  { nazwa: 'Facebook', kiedy: '3 dni temu', okno: 6, razem: 6 },
];

/** Liczba, która przy wjeździe przeskakuje o jedno wejście (Instagram); poza ruchem stoi sama nowa. */
const Licznik = ({ n }: { n: number }) => (
  <span className="cena-licznik">
    <span className="cena-przed">{n - 1}</span>
    <span className="cena-po">{n}</span>
  </span>
);

function LinksCard() {
  return (
    <div className="apka">
      <StatusBar />
      <Header title="Linki i źródła" />
      <div className="cena-lista">
        {LINKI.map((l, i) => (
          <div className="cena-link" key={l.nazwa}>
            <div className="cena-link-gora">
              <span className="cena-link-opis">
                <span className="cena-link-nazwa">{l.nazwa}</span>
                <span className="cena-link-kiedy">ostatnie wejście: {l.kiedy}</span>
              </span>
              <span className="cena-link-licz">
                <span className="cena-h3">{i === 0 ? <Licznik n={l.okno} /> : l.okno}</span>
                <span>30 dni</span>
              </span>
            </div>
            <div className="cena-link-dol">
              <span className="cena-link-razem">łącznie {l.razem}</span>
              <span className="cena-link-akcja" style={{ color: ERR }}>
                <Ic n="Feather:trash-2" s={16} c={ERR} />
                Usuń
              </span>
              <span className="cena-link-akcja" style={{ color: T2 }}>
                <Ic n="Feather:edit-2" s={16} c={T2} />
                Nazwa
              </span>
              <span className="cena-link-akcja" style={{ color: ACCENT }}>
                <Ic n="Feather:share-2" s={16} c={ACCENT} />
                QR i link
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Ruch raz przy wjechaniu ──

type Faza = 'stoi' | 'gra' | 'koniec';
/** Jedna faza zamiast flag „widać” i „skończona”: spóźnione zdarzenie (koniec klatek tuż po wyjściu z kadru) niczego nie psuje. */
function krok(f: Faza, co: 'widac' | 'poza' | 'koniec'): Faza {
  if (f === 'stoi' && co === 'widac') return 'gra';
  // ruch, którego nikt nie obejrzał do końca (przelot, skok do formularza, ukryta karta), wraca na start i czeka
  if (f === 'gra' && co === 'poza') return 'stoi';
  if (f === 'gra' && co === 'koniec') return 'koniec';
  return f;
}

/**
 * Wycinek telefonu z ekranem apki. Ruch (klatki w cena.css) gra raz, gdy cały element `cel` jest w kadrze pod paskiem strony;
 * kończy go klatka `ostatnia`. Przy ograniczonym ruchu od razu stan końcowy.
 */
function Wycinek({ cel, ostatnia, className, children }: { cel: string; ostatnia: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [faza, zdarzenie] = useReducer(krok, null, (): Faza => (reducedMotion() ? 'koniec' : 'stoi'));

  useEffect(() => {
    if (faza === 'koniec') return;
    const el = ref.current!.querySelector(cel)!;
    const sprawdz = () => {
      // ukryta karta nie zużywa ruchu, także gdy przeglądarka puszcza w niej klatki
      if (document.hidden) return zdarzenie('poza');
      const r = el.getBoundingClientRect();
      const gora = document.querySelector('.pasek')?.getBoundingClientRect().bottom ?? 0;
      if (r.top >= gora && r.bottom <= innerHeight) zdarzenie('widac');
      else if (r.bottom <= gora || r.top >= innerHeight) zdarzenie('poza');
    };
    // oceniamy dopiero w klatce: po powrocie na kartę oś czasu stoi jeszcze na chwili sprzed ukrycia; najwyżej jedna w kolejce
    let klatka = 0;
    const poKlatce = () => {
      cancelAnimationFrame(klatka);
      klatka = requestAnimationFrame(sprawdz);
    };
    // w ukrytej karcie nikt nie patrzy: od razu na start (rAF tam nie chodzi), a po powrocie ocena od nowa
    const vis = () => (document.hidden ? zdarzenie('poza') : poKlatce());
    poKlatce();
    addEventListener('scroll', poKlatce, { passive: true });
    addEventListener('resize', poKlatce);
    document.addEventListener('visibilitychange', vis);
    return () => {
      cancelAnimationFrame(klatka);
      removeEventListener('scroll', poKlatce);
      removeEventListener('resize', poKlatce);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [faza, cel]);

  return (
    <figure className={`cena-wycinek ${className}`}>
      <div className={`cena-tel ${faza}`} ref={ref} aria-hidden="true" onAnimationEnd={(e) => e.animationName === ostatnia && zdarzenie('koniec')}>
        <div className="cena-ekran">{children}</div>
      </div>
      <figcaption>EKRAN Z APLIKACJI · DANE PRZYKŁADOWE</figcaption>
    </figure>
  );
}

/** „W tej samej cenie macie też to.”: dwa ekrany z apki (karta klienta, linki i źródła) i dwie drobne funkcje pod kreską. */
export default function SamePrice() {
  const ref = useRef<HTMLElement>(null);
  useOdslona(ref);
  return (
    <section className="cena" ref={ref}>
      <div className="cena-glowa">
        <p className="cena-nad" data-odsl="gora">
          NA ODWROCIE RACHUNKU
        </p>
        <h2 data-odsl="slowa">
          <Slowa>W tej samej cenie macie też to.</Slowa>
        </h2>
      </div>
      <div className="cena-pozycje">
        <article className="cena-pozycja">
          <p className="cena-nr" data-odsl="gora">
            POZ. 01 · 0,00 ZŁ
          </p>
          <h3 data-odsl="gora">Widzicie, kto przestał przychodzić.</h3>
          <p data-odsl="gora">
            Karta klienta zna jego zwykły rytm wizyt. Gdy przerwa jest ponad dwa razy dłuższa niż zwykle, karta to pokazuje,
            a&nbsp;obok macie SMS, telefon i&nbsp;„Umów wizytę”. Ktoś, kto bywa raz na kwartał, nie wypadnie po miesiącu.
          </p>
          <Wycinek cel=".cena-tor" ostatnia="cena-pasek" className="cena-klient">
            <ClientCard />
          </Wycinek>
        </article>
        <article className="cena-pozycja">
          <p className="cena-nr" data-odsl="gora">
            POZ. 02 · 0,00 ZŁ
          </p>
          <h3 data-odsl="gora">Wiecie, czy Instagram coś daje.</h3>
          <p data-odsl="gora">
            Robicie osobny link do rezerwacji na Instagram, na ulotkę z&nbsp;kodem QR i&nbsp;na Facebooka. Timelly liczy, ile osób
            weszło z&nbsp;każdego z&nbsp;nich.
          </p>
          <Wycinek cel=".cena-licznik" ostatnia="cena-po" className="cena-linki">
            <LinksCard />
          </Wycinek>
        </article>
      </div>
      <div className="cena-dotego" data-odsl="kreska">
        <p>
          <b>DO TEGO</b>{' '}
          <span>Polskie święta są w&nbsp;kalendarzu od razu, a&nbsp;wolne bierzecie jednym stuknięciem.</span>
        </p>
        <p>
          <span>Stałego klienta umawiacie na kilka terminów naraz, a&nbsp;on dostaje jeden SMS z&nbsp;listą dat.</span>
        </p>
      </div>
    </section>
  );
}

