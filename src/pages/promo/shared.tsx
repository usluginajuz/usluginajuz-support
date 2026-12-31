import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { CONTACT_PHONE } from '../../lib/constants';

/**
 * Koniec promocji: 1.01.2027, 00:00 w Polsce. Do tej chwili strona główna to oferta dla salonów „pół roku za 0 zł”
 * z odliczaniem; potem, bez wdrażania, wraca landing dla klientów, a strona dla salonów stoi pod /salony z ofertą 50 zł
 * (App.tsx i teksty w tym folderze). Po 1.01 gałęzie z PROMO_ACTIVE można usunąć.
 */
export const PROMO_END = Date.UTC(2026, 11, 31, 23, 0, 0);
export const PROMO_ACTIVE = Date.now() < PROMO_END;

const secondsLeft = () => Math.max(0, Math.floor((PROMO_END - Date.now()) / 1000));

/** Sekundy do końca promocji, odświeżane co sekundę. */
export function useSecondsLeft(): number {
  const [s, setS] = useState(secondsLeft);
  useEffect(() => {
    const id = setInterval(() => setS(secondsLeft()), 1000);
    return () => clearInterval(id);
  }, []);
  return s;
}

export const pad = (n: number) => String(n).padStart(2, '0');

export function splitLeft(s: number) {
  const days = Math.floor(s / 86400);
  return {
    days,
    daysWord: days === 1 ? 'dzień' : 'dni',
    clock: `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`,
  };
}

/** „24 dni 06:52:08” — odliczanie w środku zdania. */
export function Countdown() {
  const { days, daysWord, clock } = splitLeft(useSecondsLeft());
  return (
    <span className="odlicz">
      {days} {daysWord} {clock}
    </span>
  );
}

/** Zdjęcia i logo firm z public/promo; BASE_URL, bo podgląd może leżeć poza korzeniem domeny. */
export const asset = (path: string) => `${import.meta.env.BASE_URL}promo/${path}`;

/** Numer z CONTACT_PHONE tak, jak stoi na stronie: „577 554 977”. */
export const PHONE_SHOWN = CONTACT_PHONE.replace(/^\+48(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Sceny grające we własnym tempie (useSceneProgress z `ms`). Wyłączone przy ograniczonym ruchu i bez jednostki svh
 * (Chrome < 108, Safari < 15.4): wtedy sceny nie mają wysokości z promo.css i idą 1:1 za przewinięciem.
 */
export const stopsOn = () => !reducedMotion() && CSS.supports('height', '1svh');

// po tych zdarzeniach stronę przewija już człowiek, a nie sama przeglądarka
const INPUT = ['pointerdown', 'wheel', 'keydown', 'touchstart'];

/**
 * Postęp sceny 0..1 z przewinięcia sekcji. r = o ile wysokości sceny (100svh) góra sekcji minęła górę okna (ujemne, gdy
 * sekcja dopiero wjeżdża). `span`: postęp = r / span, albo własna funkcja (r, user) → postęp (przycinana do 0..1; stała z modułu,
 * bo jak onProgress brana jest z pierwszego renderu); user = false, gdy stronę przewija sama przeglądarka (Home, kotwica).
 * Wysokość sceny, nie okna: na telefonie okno rośnie, gdy chowa się pasek adresu, a sekcje mierzymy w svh.
 * Z `ms` przewinięcie wyznacza tylko cel, a scena idzie do niego we własnym tempie: najwyżej
 * „całe przejście w ms”, z miękkim ruszeniem (pełna prędkość po 0,25 s) i hamowaniem równo w celu, więc nie rusza
 * skokiem ani nie staje jak wryta. Strona nigdy na nią nie czeka. Bez `ms` scena idzie 1:1 za przewinięciem.
 * `ms` może też być funkcją (postęp na scenie, odległość do celu: + w przód) → ms: tempo zależne od miejsca sceny (stała z modułu, jak span).
 * onProgress pisze prosto w DOM (zmienne CSS, klasy) bez re-renderu i czyta tylko refy,
 * więc wystarcza wersja z pierwszego renderu. Zwraca funkcję, która każe przeliczyć cel bez przewijania (scena, której cel
 * zmienia zegar, jak rachunek).
 */
export function useSceneProgress(
  section: RefObject<HTMLElement | null>,
  span: number | ((r: number, user: boolean) => number),
  onProgress: (p: number) => void,
  ms: number | ((shown: number, dir: number) => number) = 0,
) {
  const poke = useRef(() => {});
  useEffect(() => {
    if (reducedMotion()) return;
    const paced = (typeof ms === 'function' || ms > 0) && stopsOn();
    // przed pierwszym ruchem użytkownika stronę przewija przeglądarka (pozycja po odświeżeniu, wejście z kotwicą): scena od razu w celu
    let user = false;
    let goal = 0; // postęp z przewinięcia
    let shown = 0; // postęp na scenie
    let vel = 0; // prędkość sceny, postęp na ms
    let frame = 0;
    let last = 0; // czas poprzedniej klatki pętli; 0 po postoju
    let gap = 1000 / 60; // poprzednia przerwa między klatkami
    const loop = (t: number) => {
      // krok nie dłuższy niż poprzednia przerwa: długa klatka albo powrót z ukrytej karty nie przeskakuje przejścia,
      // a przy 30 Hz (iPhone oszczędza baterię) trwa ono tyle samo
      const dt = last ? t - last : 1000 / 60;
      const step = Math.max(0, Math.min(dt, gap));
      gap = dt;
      const dist = goal - shown;
      const vmax = 1 / (typeof ms === 'number' ? ms : ms(shown, dist));
      // hamowanie z prędkości, którą scena ma: gdy tempo spada (koniec przyspieszonego przeskoku etapów), dalej miękko w 0,25 s
      const acc = Math.max(vmax, Math.abs(vel)) / 250;
      // najszybciej, jak się da, ale tak, żeby zdążyć wyhamować do celu
      const want = Math.sign(dist) * Math.min(vmax, Math.sqrt(2 * acc * Math.abs(dist)));
      vel = vel < want ? Math.min(want, vel + acc * step) : Math.max(want, vel - acc * step);
      const next = Math.min(1, Math.max(0, shown + vel * step));
      // cel osiągnięty albo minięty w stronę jazdy: stoi w celu
      if (Math.abs(dist) < 1e-4 || (dist > 0 ? next >= goal : dist < 0 && next <= goal)) {
        shown = goal;
        vel = 0;
      } else shown = next;
      onProgress(shown);
      if (shown === goal) frame = last = 0;
      else {
        last = t;
        frame = requestAnimationFrame(loop);
      }
    };
    const update = () => {
      const el = section.current;
      const h = el?.firstElementChild?.getBoundingClientRect().height;
      if (!el || !h) return;
      const box = el.getBoundingClientRect();
      const r = -box.top / h;
      goal = Math.min(1, Math.max(0, typeof span === 'number' ? r / span : span(r, user)));
      // pętla przy celu rysuje jedną klatkę i staje; tak po zmianie rozmiaru scena przelicza się, nawet gdy postęp stoi.
      // Sekcji nie widać (skok o kilka ekranów): scena od razu w celu, bez grania poza ekranem
      if (paced && user && box.bottom > 0 && box.top < innerHeight) frame ||= requestAnimationFrame(loop);
      else {
        cancelAnimationFrame(frame);
        frame = last = vel = 0;
        onProgress((shown = goal));
      }
    };
    // skok do kotwicy (logo, „Umów spotkanie”), „Wstecz” i „Dalej” między kotwicami oraz klawisze Home i End (na Macu ⌘ ze
    // strzałką w górę albo w dół) przewija znowu przeglądarka: scena idzie z nimi 1:1, inaczej po dojeździe na górę stoper
    // cofałby się jeszcze przez sekundę; następne dotknięcie przywraca tempo
    const start = (e: Event) => {
      const { key, metaKey } = e as KeyboardEvent;
      user = !(['Home', 'End'].includes(key) || (metaKey && ['ArrowUp', 'ArrowDown'].includes(key)));
    };
    const jump = (e: Event) => {
      if (e.type === 'hashchange' || (e.target as Element).closest?.('a[href^="#"]')) user = false;
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    if (paced) {
      for (const e of INPUT) addEventListener(e, start, { passive: true });
      addEventListener('click', jump, true);
      addEventListener('hashchange', jump);
    }
    poke.current = update;
    return () => {
      poke.current = () => {};
      cancelAnimationFrame(frame);
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
      for (const e of INPUT) removeEventListener(e, start);
      removeEventListener('click', jump, true);
      removeEventListener('hashchange', jump);
    };
  }, [section, span, ms]);
  return useCallback(() => poke.current(), []);
}

/**
 * Skok do kotwicy z kurtyną (jak na /btm i /enklawa): ekran ściemnia się, strona przeskakuje bez przelatywania przez sceny
 * i rozjaśnia się już na miejscu. Bliżej niż 1,2 ekranu zostaje zwykłe płynne przewijanie, przy ograniczonym ruchu
 * skok od razu (bez kurtyny). Sceny same rozpoznają kliknięcie w kotwicę (nasłuch w fazie capture),
 * więc tu tylko przewinięcie; scena idzie wtedy 1:1 za stroną.
 */
export function useCurtainJump(curtain: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let busy = false;
    const timers: number[] = [];
    const onClick = (e: MouseEvent) => {
      // nowa karta, zaznaczanie, środkowy przycisk: przeglądarka robi swoje
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute('href');
      if (href == null) return;
      const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
      if (href.length > 1 && !target) return;
      const top = target ? target.getBoundingClientRect().top + scrollY : 0;
      const far = Math.abs(top - scrollY) >= 1.2 * innerHeight;
      if (!far && !reducedMotion()) return; // blisko: zwykłe płynne przewijanie
      e.preventDefault();
      if (busy) return;
      const go = () => {
        // adres przed przewinięciem: przeglądarka, widząc nową kotwicę, sama przewinęłaby jeszcze raz
        if (location.hash !== href && !(href === '#' && !location.hash)) history.pushState(null, '', href === '#' ? location.pathname + location.search : href);
        scrollTo({ top, behavior: 'instant' });
        if (target) {
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      };
      if (!far || reducedMotion() || !curtain.current) return go();
      busy = true;
      const el = curtain.current;
      el.classList.add('jest');
      timers.push(
        window.setTimeout(() => {
          go();
          // dwie klatki po skoku: nowe miejsce zdążyło się narysować, zanim kurtyna zejdzie
          requestAnimationFrame(() => requestAnimationFrame(() => {
            el.classList.remove('jest');
            busy = false;
          }));
        }, 300),
      );
    };
    addEventListener('click', onClick);
    return () => {
      removeEventListener('click', onClick);
      timers.forEach(clearTimeout);
      curtain.current?.classList.remove('jest');
    };
  }, [curtain]);
}

// Logo Timelly to stoper: pierścień z przerwą i klawiszem. Kąt klawisza w stopniach od godziny 12, zgodnie z zegarem.
const R = 140;
const GAP = 18;
const point = (a: number) => [(R * Math.sin((a * Math.PI) / 180)).toFixed(2), (-R * Math.cos((a * Math.PI) / 180)).toFixed(2)];

export function ringArc(th: number) {
  const [x1, y1] = point(th + GAP);
  const [x2, y2] = point(th + 360 - GAP);
  return `M${x1} ${y1}A${R} ${R} 0 1 1 ${x2} ${y2}`;
}

export const ringTab = (th: number) => `rotate(${th.toFixed(2)}) translate(0 ${-(R + 6)})`;

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="-200 -200 400 400" className={className} aria-hidden="true">
      <path d={ringArc(40)} fill="none" stroke="currentColor" strokeWidth={52} />
      <rect x={-22} y={-40} width={44} height={81} rx={15} fill="currentColor" transform={ringTab(40)} />
    </svg>
  );
}
