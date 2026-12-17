import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookingsScreen, CalendarScreen, ClientScreen, demoDates } from './AppScreens';
import { Slowa, useOdslona } from './odslona';
import { reducedMotion } from './shared';
import './apka.css';

// jeden telefon zamiast trzech: ta sama granica co w promo.css i apka.css
const JEDEN = '(max-width: 1000px)';
// sekunda osi z apka.css, na której pokaz staje: przy trzech telefonach push i karta są już widoczne, przy jednym też
const KONIEC = 11;
const KONIEC_JEDEN = 15.2;
// wlot: telefon wjeżdża z prawej bokiem do widza, obraca się przodem i rośnie (wzór: karuzela iPhone'a na apple.com)
const WLOT: Keyframe[] = [
  { transform: 'perspective(1400px) translate3d(24%, 20px, -160px) rotateY(56deg) rotateZ(-3deg)' },
  { transform: 'perspective(1400px) translate3d(0, 0, 0) rotateY(0deg) rotateZ(0deg)' },
];
const LOT = 1250; // ms lotu jednego telefonu
const PO = 140; // ms, o które później rusza kolejny z trzech telefonów

/** Kroki historii. Na jednym telefonie `gra` to sekunda, od której pokaz rusza po stuknięciu kroku, a `stoi` to stan bez animacji. */
const KROKI = [
  { Ekran: ClientScreen, tytul: 'Klient rezerwuje', opis: 'Wystarczy link, nie\u00a0musi niczego instalować.', gra: 0, stoi: 9 },
  { Ekran: CalendarScreen, tytul: 'Wizyta wpada do kalendarza', opis: 'Termin od razu znika z\u00a0wolnych, więc nikt inny już go nie zajmie.', gra: 9.9, stoi: 12 },
  { Ekran: BookingsScreen, tytul: 'Dostajecie powiadomienie', opis: 'Nie musicie co chwilę zaglądać do kalendarza, żeby wiedzieć, kto się zapisał.', gra: 12.8, stoi: KONIEC_JEDEN },
];

/**
 * „Tak to działa”: prawdziwe ekrany aplikacji (AppScreens.tsx) grają jedną rezerwację — klient umawia wizytę,
 * kafelek wskakuje do kalendarza salonu, właściciel dostaje push i kartę w Rezerwacjach. Na komputerze trzy telefony
 * naraz, do 1000 px jeden, w którym historia przechodzi od klienta do salonu. Klatki w CSS (apka.css, wspólna oś 16 s);
 * sterownik niżej puszcza je raz, gdy telefon jest w kadrze, i zatrzymuje na stanie końcowym jak pokazy na stronie Apple.
 */
export default function AppPreview() {
  const ref = useRef<HTMLElement>(null);
  const dates = useMemo(demoDates, []);
  const [jeden, setJeden] = useState(() => matchMedia(JEDEN).matches);
  const ster = useRef({ krok: (_: number) => {}, sync: () => {} });
  useOdslona(ref);

  // przed pierwszym narysowaniem: po odświeżeniu z sekcją w kadrze telefony stoją bokiem już w pierwszej klatce
  useLayoutEffect(() => {
    const el = ref.current;
    const tele = el?.querySelector<HTMLElement>('.telefony');
    const tel = tele?.querySelector<HTMLElement>('.tel');
    if (!el || !tele || !tel) return;
    const media = matchMedia(JEDEN);
    const koniec = () => (media.matches ? KONIEC_JEDEN : KONIEC);
    let t = 0; // sekunda osi, na której pokaz stoi albo od której gra
    let since = 0; // performance.now() startu odtwarzania; 0 = stoi
    let timer = 0;
    let widac = false;
    const now = () => (since ? t + (performance.now() - since) / 1000 : t);
    const gra = () => widac && !document.hidden;
    // wlot to Web Animations, nie klatki CSS: set() przestawia currentTime tylko CSSAnimation, więc lotu nie przewinie z osią.
    // Do startu stoją w pauzie na pozie startowej; pusta lista = po wlocie albo bez ruchu, dopiero wtedy pokaz może grać
    let lot: Animation[] = [];
    let leci = false;
    // przestawia wszystkie klatki sekcji naraz na sekundę s i gra dalej albo stoi; na końcu staje sam
    const set = (s: number, run: boolean) => {
      clearTimeout(timer);
      t = Math.min(s, koniec());
      run = run && t < koniec() && !reducedMotion() && !lot.length;
      since = run ? performance.now() : 0;
      el.classList.toggle('gra', run);
      el.classList.toggle('koniec', t >= koniec() && !reducedMotion());
      // tylko klatki CSS: przejścia (np. pojawienie się przycisku) mają własny czas
      for (const a of el.getAnimations({ subtree: true })) if (a instanceof CSSAnimation) a.currentTime = t * 1000;
      if (run) timer = window.setTimeout(() => set(koniec(), false), (koniec() - t) * 1000);
    };
    ster.current = {
      krok: (i) => set(reducedMotion() ? KROKI[i].stoi : KROKI[i].gra, true),
      // zmiana układu tworzy nowe klatki od zera: wyrównujemy je; skończony pokaz zostaje skończony
      sync: () => set(el.classList.contains('koniec') || reducedMotion() ? koniec() : now(), gra()),
    };
    // następna sekcja („W tej samej cenie”) wjeżdża na przyklejoną sekcję jak karta i zakrywa telefon, czego obserwator nie widzi (liczy tylko okno),
    // więc odsłoniętą część telefonu liczymy sami, także przy przewijaniu, gdy telefon stoi przyklejony
    const nast = el.parentElement?.nextElementSibling;
    let blisko = false;
    const lec = () => {
      leci = true;
      const t0 = document.timeline.currentTime as number;
      // trzy telefony jeden po drugim; jeden telefon to trzy ekrany w jednej ramce, więc lecą razem co do klatki
      lot.forEach((a, i) => (a.startTime = t0 + (media.matches ? 0 : i * PO)));
    };
    // lot liczy się dopiero dokończony przy widocznych telefonach: gdy wyjdą z kadru w locie (przelot, skok do formularza),
    // wraca do pozy startowej i czeka na następne wejście
    const cofnij = () => {
      leci = false;
      for (const a of lot) {
        a.pause();
        a.currentTime = 0;
      }
    };
    const ocen = () => {
      // pole telefonu z układu, bez transformacji wlotu (offsetTop liczy od .podglad, który jest pozycjonowany)
      const top = el.getBoundingClientRect().top + tel.offsetTop;
      const dol = Math.min(top + tel.offsetHeight, innerHeight, nast?.getBoundingClientRect().top ?? Infinity);
      const odkryte = Math.max(0, dol - Math.max(top, 0));
      const czesc = odkryte / tel.offsetHeight;
      // wlot rusza, gdy telefony zaczynają wychodzić zza krawędzi; w niskim oknie liczy się wysokość okna
      if (lot.length) {
        if (!leci && odkryte >= 0.25 * Math.min(tel.offsetHeight, innerHeight)) lec();
        else if (leci && !odkryte) cofnij();
      }
      // start, gdy widać większość telefonu; pauza dopiero, gdy prawie zniknie, bo kroki pod nim też się ogląda
      const w = czesc >= 0.6 || (widac && czesc >= 0.2);
      if (w !== widac) {
        widac = w;
        set(now(), gra());
      }
    };
    if (!reducedMotion()) {
      el.classList.add('wlot');
      lot = [...el.querySelectorAll('.tel')].map((t) => t.animate(WLOT, { duration: LOT, easing: 'cubic-bezier(.45, .05, .15, 1)', fill: 'backwards' }));
      for (const a of lot) {
        a.pause();
        a.onfinish = () => {
          // trzy animacje kończą się w tej samej klatce (jeden telefon, finish() przy zmianie układu): dalej idzie tylko pierwsza
          if (!lot.length || !lot.every((b) => b.playState === 'finished')) return;
          lot = [];
          el.classList.remove('wlot');
          set(now(), gra());
          // nakładki jednego telefonu mają też klatki przezroczystości, więc stoją na własnych warstwach, a te Chrome po locie
          // rysuje dalej z ekranem o piksel szerszym, także po zjeździe z sekcji. Ukrycie z wymuszonym przeliczeniem i odkrycie
          // w jednym zadaniu każe narysować je od nowa, a stan ukryty nie trafia do żadnej klatki, więc nic nie miga
          for (const n of el.querySelectorAll<HTMLElement>('li + li .tel')) {
            n.style.visibility = 'hidden';
            void n.offsetWidth;
            n.style.visibility = '';
          }
        };
      }
    }
    // obserwujemy listę, nie telefon: jego pole w locie jest przesunięte i obrócone
    const io = new IntersectionObserver(
      (es) => {
        blisko = es[es.length - 1].isIntersecting;
        ocen();
      },
      { threshold: [0, 0.2, 0.6] },
    );
    io.observe(tele);
    const przewin = () => blisko && ocen();
    // przewinięcie, powrót na kartę i zmianę rozmiaru okna oceniamy dopiero w klatce: wcześniej oś czasu stoi na chwili
    // sprzed ukrycia (lot skończyłby się, zanim ktoś go zobaczy), a przy obrocie tabletu zmiana układu przychodzi tuż po
    // zmianie rozmiaru i skończyłaby dopiero co zaczęty lot
    let klatka = 0;
    const poKlatce = () => {
      // najwyżej jedna ocena w kolejce: sprzątanie efektu umie odwołać tylko ostatnią
      cancelAnimationFrame(klatka);
      klatka = requestAnimationFrame(przewin);
    };
    const vis = () => {
      // lotu w ukrytej karcie nikt nie widzi: wraca na start i rusza po powrocie na kartę, jeśli telefony są w kadrze
      if (document.hidden && leci) cofnij();
      else if (!document.hidden) poKlatce();
      set(now(), gra());
    };
    const zmiana = () => {
      // nowy układ w locie (trzy telefony ↔ jeden): ekrany jednej ramki muszą stać razem, więc lot kończy się od razu
      if (leci) for (const a of lot) a.finish();
      setJeden(media.matches);
    };
    addEventListener('scroll', poKlatce, { passive: true });
    // wyższe okno potrafi odsłonić telefony bez przewinięcia (lot cofnięty pod kartą następnej sekcji zostałby bokiem w kadrze)
    addEventListener('resize', poKlatce);
    document.addEventListener('visibilitychange', vis);
    media.addEventListener('change', zmiana);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(klatka);
      for (const a of lot) a.cancel();
      el.classList.remove('wlot');
      io.disconnect();
      removeEventListener('scroll', poKlatce);
      removeEventListener('resize', poKlatce);
      document.removeEventListener('visibilitychange', vis);
      media.removeEventListener('change', zmiana);
    };
  }, []);

  // po każdej zmianie układu (i na starcie), gdy React już podmienił podpisy na kroki albo odwrotnie
  useEffect(() => ster.current.sync(), [jeden]);

  return (
    <section className="podglad" ref={ref}>
      <div className="podglad-glowa">
        <p className="nadtytul" data-odsl="gora">
          Tak to działa
        </p>
        <h2 data-odsl="slowa">
          <Slowa>{'Klient klika, wizyta sama wpada do\u00a0kalendarza.'}</Slowa>
        </h2>
        <p data-odsl="gora">
          Klienci umawiają się sami o&nbsp;każdej porze, także wieczorem i&nbsp;w&nbsp;niedzielę. Wy w&nbsp;tym czasie
          spokojnie robicie swoje, a&nbsp;telefon nie przerywa zabiegu.
        </p>
      </div>

      {/* jeden telefon: czyj to telefon, przełącza się razem z ekranem */}
      <div className="czyj">
        <span className="czyj-tlo anim" />
        <button type="button" className="anim" onClick={() => ster.current.krok(0)}>
          Klient
        </button>
        <button type="button" className="anim" onClick={() => ster.current.krok(1)}>
          Salon
        </button>
      </div>

      <ol className="telefony">
        {KROKI.map(({ Ekran, tytul, opis }, i) => (
          <li key={tytul}>
            <div className="tel anim" aria-hidden="true">
              <div className="ekran">
                <Ekran d={dates} />
              </div>
            </div>
            {jeden ? (
              <button type="button" className="podpis anim" onClick={() => ster.current.krok(i)}>
                <b>{tytul}</b>
                <span>{opis}</span>
              </button>
            ) : (
              <div className="podpis">
                <b>{tytul}</b>
                <p>{opis}</p>
              </div>
            )}
          </li>
        ))}
      </ol>

      <button type="button" className="od-nowa" onClick={() => ster.current.krok(0)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        Odtwórz jeszcze raz
      </button>
    </section>
  );
}
