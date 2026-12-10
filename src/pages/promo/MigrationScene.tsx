import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { CalendarScreen, Tile } from './AppScreens';
import { reducedMotion } from './shared';
import './apka.css';
import './przenosiny.css';

// Daty scenki na sztywno, jak w filmie do reklamy: „dziś” to wtorek 29 grudnia 2026 bez wizyt, a piątek 1 stycznia 2027
// jest pełny wizyt przeniesionych z innego systemu. Napisy to pigułka daty nad osią (format apki: „1 sty 2027”).
const OD = new Date(2026, 11, 29);
const DO = new Date(2027, 0, 1);
const DATY = { today: OD, start: OD, day: DO, next: new Date(2027, 0, 2) };
const OD_NAPIS = ['29', 'gru', '2026'];
const DO_NAPIS = ['1', 'sty', '2027'];
/** Jedna wizyta więcej niż w pokazie, jak w filmie: pełniejszy dzień u Ani. */
const JULIA = { col: 0, start: '09:00', end: '10:00', client: 'Julia Mazur', service: 'pedicure', online: true } as const;

type Miejsca = { cel: HTMLElement; data: HTMLElement; cialo: HTMLElement; siatka: HTMLElement; dx: number };

/**
 * Ekran kalendarza salonu w stanie „1 stycznia” (CalendarScreen 1:1) i dołożony stan „29 grudnia” z filmu: zaznaczenie
 * dnia, ślad palca, stara i nowa pigułka daty, „Brak wizyt tego dnia” i kafelek Julii. Dokładki idą portalami w miejsca
 * ekranu, więc należą do Reacta i przeżywają ponowne renderowanie; cały ruch to klatki CSS (przenosiny.css).
 */
function Ekran() {
  const ref = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<Miejsca | null>(null);

  useLayoutEffect(() => {
    const q = (s: string) => ref.current!.querySelector<HTMLElement>(s)!;
    const apka = q('.apka');
    const z = q('.pd-pig.dzis').getBoundingClientRect();
    const na = q('.pd-pig.wybr');
    // droga zaznaczenia w dp ekranu: układ w środku .apka ma stałe 393 px szerokości, a skala okna to tylko transform
    const dx = (z.left - na.getBoundingClientRect().left) / (apka.getBoundingClientRect().width / apka.offsetWidth);
    setM({ cel: na, data: q('.tl-data'), cialo: q('.tl-cialo'), siatka: q('.tl-siatka'), dx });
  }, []);

  // kafelki wskakują w kolejności godzin (przy tej samej godzinie od lewej kolumny); --r to numer w kolejce
  useLayoutEffect(() => {
    if (!m) return;
    const tiles = [...m.siatka.querySelectorAll<HTMLElement>('.kafel')].sort(
      (a, b) => parseFloat(a.style.top) - parseFloat(b.style.top) || +a.style.getPropertyValue('--k') - +b.style.getPropertyValue('--k'),
    );
    tiles.forEach((tile, r) => tile.style.setProperty('--r', String(r)));
    return () => tiles.forEach((tile) => tile.style.removeProperty('--r'));
  }, [m]);

  return (
    <div className="ekran" ref={ref}>
      <CalendarScreen d={DATY} />
      {m ? (
        <>
          {createPortal(
            <>
              <i className="zazn" style={{ '--dx': `${m.dx}px` } as CSSProperties} />
              <i className="stuk" />
            </>,
            m.cel,
          )}
          {createPortal(
            <span className="data-stos">
              <span className="data-pig stara">{OD_NAPIS.join(' ')}</span>
              <span className="data-pig nowa">
                {DO_NAPIS.map((part, i) => (
                  <span className="cz" style={{ '--i': i } as CSSProperties} key={i}>
                    <span className="we">{part + (i < 2 ? '\u00A0' : '')}</span>
                    <span className="wy">{OD_NAPIS[i] + (i < 2 ? '\u00A0' : '')}</span>
                  </span>
                ))}
              </span>
            </span>,
            m.data,
          )}
          {createPortal(
            <div className="pill-dzis pusty">
              <span>Brak wizyt tego dnia</span>
            </div>,
            m.cialo,
          )}
          {createPortal(<Tile v={JULIA} />, m.siatka)}
        </>
      ) : null}
    </div>
  );
}

type Stan = { faza: 'stoi' | 'gra' | 'koniec'; raz: number };

/**
 * Scenka czeka na starcie, gra albo jest skończona. Każde przejście pyta o bieżącą fazę, bo zdarzenia przychodzą też razem
 * (telefon wychodzi z okna w klatce, w której kończy się ostatnia klatka scenki) i ze starych nasłuchów (karta ukryta tuż
 * po końcu): na dwóch osobnych flagach dawało to pusty dzień z przyciskiem powtórki, z którego scenka sama już nie ruszała.
 */
function krok(s: Stan, co: 'widac' | 'poza' | 'koniec' | 'od-nowa' | 'petla'): Stan {
  if (co === 'od-nowa') return { faza: 'gra', raz: s.raz + 1 };
  // pętla wraca na start, a nie od razu do gry: rusza dopiero, gdy telefon znów spełnia warunek startu
  if (co === 'petla') return s.faza === 'koniec' ? { faza: 'stoi', raz: s.raz + 1 } : s;
  if (s.faza === 'stoi' && co === 'widac') return { ...s, faza: 'gra' };
  // scenka, której nikt nie obejrzał do końca (przycisk przewija stronę do formularza, ukryta karta), wraca na start i czeka
  if (s.faza === 'gra' && co === 'poza') return { faza: 'stoi', raz: s.raz + 1 };
  if (s.faza === 'gra' && co === 'koniec') return { ...s, faza: 'koniec' };
  return s;
}

/**
 * „Przeniesiemy Wasze dane”: telefon z kalendarzem salonu gra scenkę z filmu do reklamy — 29 grudnia pusto, palec stuka
 * „Pt. 1” i wizyty z poprzedniego systemu wskakują jedna po drugiej. Do startu stoi na pustym dniu; rusza, gdy widać
 * większość telefonu, i staje na pełnym 1 stycznia; po 3 s wraca na start i gra od nowa, w kółko. Liczy się dopiero dokończona
 * przy widocznym telefonie: gdy ten zniknie w trakcie, scenka wraca na start. Powtórka (i powrót na start) montuje ekran od nowa, więc klatki CSS grają od zera.
 */
export default function MigrationScene() {
  const ref = useRef<HTMLDivElement>(null);
  // bez ruchu scenka od początku stoi na końcu (styl bez klatek to pełny 1 stycznia)
  const [{ faza, raz }, zdarzenie] = useReducer(krok, null, (): Stan => ({ faza: reducedMotion() ? 'koniec' : 'stoi', raz: 0 }));

  useEffect(() => {
    // po scence nic już nie słucha (powrót na start robi zegar niżej)
    if (faza === 'koniec') return;
    const tel = ref.current!;
    // liczymy sami z prostokąta zamiast IntersectionObserver: działa też bez niego, a sekcja wjeżdża jak karta, ale z wierzchu
    const sprawdz = () => {
      const r = tel.getBoundingClientRect();
      // pasek strony zasłania górę okna; w oknie niższym od telefonu (leżący telefon) liczy się część wolnego miejsca,
      // inaczej scenka nigdy by nie ruszyła
      const gora = document.querySelector('.pasek')?.getBoundingClientRect().bottom ?? 0;
      const widac = document.hidden ? 0 : (Math.min(r.bottom, innerHeight) - Math.max(r.top, gora)) / Math.min(r.height, innerHeight - gora);
      if (faza === 'stoi') {
        // scenka zaczyna się od stuknięcia w dzień na pasku dni: przy powrocie z dołu strony telefon wchodzi dołem, więc
        // czeka, aż ten dzień wyjdzie spod paska strony
        if (widac >= 0.6 && tel.querySelector('.pd-pig.wybr')!.getBoundingClientRect().top >= gora) zdarzenie('widac');
      } else if (widac <= 0) zdarzenie('poza');
    };
    sprawdz();
    addEventListener('scroll', sprawdz, { passive: true });
    addEventListener('resize', sprawdz);
    document.addEventListener('visibilitychange', sprawdz);
    return () => {
      removeEventListener('scroll', sprawdz);
      removeEventListener('resize', sprawdz);
      document.removeEventListener('visibilitychange', sprawdz);
    };
  }, [faza]);

  useEffect(() => {
    // przy ograniczonym ruchu scenka stoi na końcu i się nie powtarza
    if (faza !== 'koniec' || reducedMotion()) return;
    const t = setTimeout(() => zdarzenie('petla'), 3000);
    return () => clearTimeout(t);
  }, [faza]);

  return (
    <div className={faza === 'gra' ? 'przenosiny' : `przenosiny ${faza}`}>
      {/* koniec = żadna klatka już nie gra (wszystkie mają wypełnienie „backwards”, więc po swoim końcu znikają) */}
      <div
        className="tel"
        ref={ref}
        aria-hidden="true"
        onAnimationEnd={() => {
          if (!ref.current!.getAnimations({ subtree: true }).length) zdarzenie('koniec');
        }}
      >
        <Ekran key={raz} />
      </div>
      <button type="button" className="od-nowa" onClick={() => zdarzenie('od-nowa')}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        Odtwórz jeszcze raz
      </button>
    </div>
  );
}
