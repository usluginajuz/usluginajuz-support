import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { CONTACT_PHONE } from '../../lib/constants';

/**
 * Koniec promocji: 1.01.2027, 00:00 w Polsce. Do tej chwili strona główna to oferta
 * dla salonów; potem wraca sam landing dla klientów (App.tsx), bez wdrażania.
 * Ten sam termin pilnuje zapisów w bazie (polityka INSERT na firm_leads, migracja 20261207a).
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
 * Przystanki (useSceneStops) i sceny grające we własnym tempie (useSceneProgress z `ms`) działają razem. Wyłączone przy
 * ograniczonym ruchu i bez jednostki svh (Chrome < 108, Safari < 15.4): wtedy sceny nie mają wysokości z promo.css
 * i przystanki zatrzymałyby stronę.
 */
export const stopsOn = () => !reducedMotion() && CSS.supports('height', '1svh');

// po tych zdarzeniach stronę przewija już człowiek, a nie sama przeglądarka
const INPUT = ['pointerdown', 'wheel', 'keydown', 'touchstart'];

// pozycja w px przystanku, do którego strona właśnie dojeżdża (ustawia useSceneStops na czas dojazdu): sceny grają od razu do niego
let heading: number | null = null;

/**
 * Postęp sceny 0..1 z przewinięcia sekcji. r = o ile wysokości sceny (100svh) góra sekcji minęła górę okna (ujemne, gdy
 * sekcja dopiero wjeżdża). `span`: postęp = r / span, albo własna funkcja r → postęp (przycinana do 0..1; stała z modułu,
 * bo jak onProgress brana jest z pierwszego renderu).
 * Wysokość sceny, nie okna: na telefonie okno rośnie, gdy chowa się pasek adresu, a przystanki stoją co 100svh.
 * Z `ms` (sceny przy przystankach) przewinięcie wyznacza tylko cel, a scena idzie do niego we własnym tempie: najwyżej
 * „całe przejście w ms”, z miękkim ruszeniem (pełna prędkość po 0,25 s) i hamowaniem równo w celu, więc nie rusza
 * skokiem ani nie staje jak wryta. Wolne ciągnięcie palcem prowadzi ją prawie 1:1. W trakcie dojazdu do przystanku celem
 * jest od razu przystanek: scena gra całe przejście, zanim strona dojedzie. Bez `ms` scena idzie 1:1 za przewinięciem.
 * `ms` może też być funkcją (postęp na scenie, kierunek: + w przód) → ms: tempo zależne od miejsca sceny (stała z modułu, jak span).
 * onProgress pisze prosto w DOM (zmienne CSS, klasy) bez re-renderu i czyta tylko refy,
 * więc wystarcza wersja z pierwszego renderu. Zwraca funkcję, która każe przeliczyć cel bez przewijania (scena, której cel
 * zmienia zegar, jak rachunek).
 */
export function useSceneProgress(
  section: RefObject<HTMLElement | null>,
  span: number | ((r: number) => number),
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
      const acc = vmax / 250;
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
      const ahead = paced && user && heading !== null ? heading - scrollY : 0; // o ile przystanek, do którego strona jedzie, wyprzedza jej pozycję
      const box = el.getBoundingClientRect();
      const r = (ahead - box.top) / h;
      goal = Math.min(1, Math.max(0, typeof span === 'number' ? r / span : span(r)));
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

// poniżej tylu pikseli ruch palca to drgnięcie przy stuknięciu, nie pociągnięcie
const PULL = 24;

// zdarzenie kółka mocniejsze niż tyle px to wyraźne machnięcie; delikatny gładzik daje kilka-kilkanaście px na zdarzenie
const FLICK = 20;

// przystanek (numer na liście), na którym strona ostatnio stanęła
let stood = 0;

/**
 * Pierwsze ekrany przewijają się jak strony: jedno pociągnięcie palcem, jeden ruch kółka albo gładzika, jedna strzałka
 * = jeden ekran, zawsze w tym samym tempie (ok. 0,9 s na ekran, z miękkim hamowaniem), niezależnie od siły machnięcia.
 * Wcześniej dociągała przeglądarka (scroll-snap) albo skrypt po postoju, i mocne machnięcie przelatywało kilka scen
 * naraz, a słabe dojeżdżało w 0,2 s i stawało jak wryte (nagrania 16.12.2026).
 * Przystanki: 0..count co wysokość sceny (100svh), a dalej strony `pages` (selektor, w kolejności na stronie; każda
 * następna wjeżdża na poprzednią jak karta). Strona staje na górze każdej z nich; wyższa niż ekran przewija się w środku
 * swobodnie aż do swojego dołu (tam zaczyna na nią wjeżdżać następna) i tam staje drugi raz. Ostatnia (formularz) kończy
 * przystanki: pod nią strona przewija się swobodnie. Wcześniej karta stała cała na ekranie tylko przez chwilę, bo
 * następna wjeżdżała od razu (nagranie 17.12.2026).
 *
 * W części z przystankami skrypt przejmuje wejście (preventDefault):
 * - palec: strona idzie za palcem (najwyżej do sąsiedniego przystanku), po puszczeniu jedzie do następnego przystanku
 *   w stronę ruchu, ruszając z prędkością palca. Drgnięcie do PULL px i cofnięcie palca zostają na miejscu.
 * - kółko i gładzik: pierwsze zdarzenie gestu rusza dojazd, reszta gestu (rozpęd gładzika, ząbki w szybkiej serii) jest
 *   połykana. Nowy gest to przerwa ponad 160 ms, zmiana kierunku albo wyraźny wzrost siły ponad FLICK (nowe machnięcie
 *   w trakcie rozpędu, który już przygasł). W trakcie dojazdu nowy gest zmienia cel najwyżej o jeden przystanek przed
 *   stroną, a w stronę dojazdu tylko wyraźnym machnięciem: słaby ruch po przerwie to ten sam gest (palec przystanął).
 * - strzałki, PageUp/PageDown i spacja: jak gest kółka.
 * Swobodne odcinki (środek wysokiej strony, pod ostatnim przystankiem) przewija przeglądarka; ruch, który wyjechałby
 * z nich za przystanek (kółko, gładzik, klawisz, palec, rozpęd), staje na nim (na iOS przewinięcie skryptem przerywa
 * rozpęd, w Chromie gasi go chwilowe overflow: hidden). Każdy inny ruch strony (pasek przewijania, szukanie na stronie,
 * fokus, odtworzenie pozycji po odświeżeniu) domyka postój: dojazd do przystanku z aim.
 * Nie przejmujemy: dwóch palców i powiększonego widoku, pociągnięcia w dół na samej górze (odświeżanie strony),
 * Home/End, skoków do kotwic (useCurtainJump), ograniczonego ruchu.
 */
export function useSceneStops(count: number, pages: string) {
  useEffect(() => {
    if (!stopsOn()) return;
    const scene = document.querySelector<HTMLElement>('.promo .scena');
    const main = document.querySelector<HTMLElement>('.promo main');
    if (!scene || !main) return;
    const scale0 = visualViewport?.scale ?? 1; // „wersja na komputer” w telefonie startuje pomniejszona
    let H = 0; // wysokość sceny = odstęp przystanków pierwszych ekranów
    let P: number[] = []; // przystanki w px, rosnąco
    let open: boolean[] = []; // open[j]: odcinek P[j]..P[j+1] przewija przeglądarka (wysoka strona); ostatni = pod przystankami
    let dir = 0; // kierunek ostatniego ruchu strony
    let lastY = scrollY;
    let glide = 0; // klatka dojazdu
    let goingTo: number | null = null; // przystanek, do którego jedzie dojazd
    let setY = 0; // pozycja ustawiona przez dojazd w ostatniej klatce
    let speed = 0; // prędkość dojazdu w px/ms, > 0 w dół (zmiana celu w trakcie rusza z nią, bez szarpnięcia)
    let fingers = 0;
    let pinch = false; // w tym dotyku był drugi palec
    // pivot, way: kierunek ostatniego ruchu palca o ponad 16 px (cofnięcie przy puszczeniu = rozmyślił się)
    // start: gdzie palec dotknął (do odróżnienia stuknięcia od pociągnięcia)
    let drag: { start: number; y0: number; s0: number; base: number; own: boolean | null; pts: [number, number][]; pivot: number; way: number } | null = null;
    let touchAt = -1e9; // czas puszczenia ostatniego palca: po nim przewija jeszcze rozpęd
    let wheelAt = -1e9; // czas ostatniego zdarzenia kółka
    let wheelDir = 0;
    let wheelOwn = false; // trwający gest kółka należy do przystanków
    let wheelPeak = 0; // najmocniejsze zdarzenie trwającego gestu kółka
    const recent: number[] = []; // siła ostatnich zdarzeń kółka
    let timer = 0;
    let frame = 0;
    let held = false; // przycisk myszy wciśnięty (zaznaczanie, suwak paska przewijania): postój czeka na puszczenie
    let user = false; // człowiek już czegoś dotknął; wcześniej przewija przeglądarka (pozycja po odświeżeniu)
    let free = false; // stronę przewija przeglądarka na prośbę człowieka (kotwica, Home/End): nie wtrącamy się do następnego wejścia
    let jumping = false; // skok do kotwicy za przystanki: postój go nie domyka
    let pending: number | null = null; // rozpęd wyjechał ze swobodnego odcinka: kończy na tym przystanku, choćby zjechał dalej
    const html = document.documentElement.style;

    // Przystanki z układu: pierwsze ekrany, potem każda strona na swojej górze i, gdy jest wyższa niż ekran, jeszcze na
    // dole (następna wjeżdża na nią od pozycji swojej góry minus ekran: sticky bottom:0, odstęp 100svh, margines -100svh).
    // Elementy z `pages` nie mogą być sticky: ich góra w dokumencie to ich miejsce, nie pozycja na ekranie
    const build = (h: number) => {
      const P = Array.from({ length: count + 1 }, (_, k) => k * h);
      const open = P.map(() => false);
      const tops = [...document.querySelectorAll<HTMLElement>(`.promo :is(${pages})`)].map((el) => Math.round(el.getBoundingClientRect().top + scrollY));
      tops.forEach((t, i) => {
        const rest = i + 1 < tops.length ? tops[i + 1] - h : t;
        for (const y of rest > t ? [t, rest] : [rest]) {
          if (y <= P[P.length - 1] + 2) continue;
          P.push(y);
          open.push(false);
        }
        if (rest > t + 2) open[P.length - 2] = true; // wysoka strona: od góry do dołu swobodnie
      });
      open[P.length - 1] = true; // pod ostatnim przystankiem swobodnie
      return { P, open };
    };
    const last = () => P.length - 1;
    const seg = (y: number) => Math.max(0, P.filter((p) => p <= y + 2).length - 1); // odcinek, w którym jest y
    const stopAt = (y: number) => {
      const j = P.findIndex((p) => Math.abs(y - p) <= 2);
      return j < 0 ? null : j;
    };
    // odcinek, przez który idzie ruch z y w stronę d, jeśli jest swobodny; inaczej -1
    const freeSeg = (y: number, d: number) => {
      const at = stopAt(y);
      const a = at === null ? seg(y) : d > 0 ? at : at - 1;
      return a >= 0 && open[a] ? a : -1;
    };
    // pierwszy przystanek między from a to, za którym (w stronę ruchu) zaczyna się odcinek z przystankami: tam ruch staje
    const edge = (from: number, to: number) => {
      const d = Math.sign(to - from);
      for (let j = d > 0 ? 0 : last(); d && j >= 0 && j <= last(); j += d)
        if (d * (P[j] - from) > 2 && d * (to - P[j]) >= -1 && !(d > 0 ? open[j] : (open[j - 1] ?? true))) return j;
      return null;
    };
    // pozycja w numerach przystanków (1,5 = w pół drogi z 1 na 2)
    const fidx = (y: number) => {
      const j = seg(y);
      return j >= last() ? last() : j + (y - P[j]) / (P[j + 1] - P[j]);
    };
    /**
     * Przystanek po ruchu, którego nie zrobił skrypt (pasek przewijania, szukanie na stronie, rozpęd, któremu Chrome nie dał
     * się zatrzymać; dir = kierunek ruchu, 0 = nieznany, np. odtworzenie pozycji po odświeżeniu). Tylko między przystankami
     * poza swobodnym odcinkiem. Bliżej niż PULL od przystanku, na którym strona stała, wraca na niego; poza tym następny
     * przystanek w stronę ruchu.
     */
    const aim = (y: number, dir: number) => {
      if (Math.abs(y - P[stood]) <= PULL) return stood;
      const j = seg(y);
      const near = y - P[j] < P[j + 1] - y ? j : j + 1;
      return Math.abs(y - P[near]) <= 2 || !dir ? near : dir > 0 ? j + 1 : j;
    };
    const active = () => H > 0 && !reducedMotion() && (visualViewport?.scale ?? 1) < scale0 * 1.01;

    const land = (k: number) => {
      glide = 0;
      goingTo = heading = null;
      speed = 0;
      stood = k;
      pending = null;
    };
    const stopGlide = () => {
      cancelAnimationFrame(glide);
      glide = 0;
      goingTo = heading = null;
      speed = 0;
    };
    // Dojazd: własna animacja, bo tempo behavior 'smooth' i scroll-snapa jest inne w każdej przeglądarce i za szybkie.
    // Ok. 0,9 s na cały ekran, krócej na resztkę drogi. Krzywa Hermite'a: rusza z prędkością v0 (palec, trwający dojazd),
    // kończy z zerową, bez przestrzelenia
    const glideTo = (k: number, v0 = 0) => {
      cancelAnimationFrame(glide);
      const from = scrollY;
      const to = P[k];
      const dist = to - from;
      goingTo = k;
      heading = to;
      if (Math.abs(dist) < 1) {
        scrollTo({ top: to, behavior: 'instant' }); // na <html> jest scroll-behavior: smooth
        return land(k);
      }
      const ms = 450 + 450 * Math.min(1, Math.abs(dist) / H);
      const m0 = Math.min(3, Math.max(0, (v0 * ms) / Math.abs(dist)));
      const t0 = performance.now();
      setY = from;
      const step = (t: number) => {
        glide = 0;
        // ktoś inny ruszył stronę (pasek przewijania, rozpęd Chrome'a): ustępujemy, dalej decyduje postój
        if (Math.abs(scrollY - setY) > 2) {
          stopGlide();
          return later();
        }
        const x = Math.min(1, Math.max(0, t - t0) / ms);
        const e = 3 * x ** 2 - 2 * x ** 3 + (x ** 3 - 2 * x ** 2 + x) * m0;
        speed = ((6 * x - 6 * x ** 2 + (3 * x ** 2 - 4 * x + 1) * m0) * dist) / ms;
        scrollTo({ top: x === 1 ? to : from + dist * e, behavior: 'instant' });
        setY = scrollY; // przeglądarka zaokrągla do pikseli urządzenia
        if (x === 1) return land(k);
        glide = requestAnimationFrame(step);
      };
      glide = requestAnimationFrame(step);
    };

    // Ruch wyjechał ze swobodnego odcinka za przystanek: staje na nim. Chrome nie przerywa rozpędu palca ani płynnego
    // przewijania kółkiem przewinięciem skryptem, a przy overflow: hidden gasną (miejsce na pasek przewijania zostaje)
    const landOn = (k: number) => {
      pending = k; // resztka rozpędu potrafi przesunąć stronę i dojazd ustępuje; postój ma wtedy wrócić na ten przystanek
      html.scrollbarGutter = 'stable';
      html.overflow = 'hidden';
      requestAnimationFrame(() => requestAnimationFrame(() => (html.overflow = html.scrollbarGutter = '')));
      glideTo(k);
    };

    // Jeden krok w stronę d (gest kółka, klawisz); next = gdzie strona byłaby po ruchu przeglądarki.
    // Zwraca, czy ruch należy do przystanków (wtedy preventDefault)
    const step = (d: number, next: number) => {
      const y = scrollY;
      if (goingTo === null && freeSeg(y, d) >= 0) {
        const e = edge(y, next);
        if (e === null) return false; // w środku wysokiej strony albo pod przystankami: swobodnie
        landOn(e); // ruch wyjechałby za przystanek: staje na nim (bez overflow: hidden płynne przewijanie Chrome'a zatrzymywało dojazd)
        return true;
      }
      // od celu trwającego dojazdu, od przystanku, na którym strona stoi, a między przystankami (np. po pasku przewijania)
      // od tego, za którym następny w stronę ruchu jest najbliższy
      const base = goingTo ?? stopAt(y) ?? (d > 0 ? seg(y) : seg(y) + 1);
      const k = base + d;
      // na górze w górę: nic; w stronę swobodnego odcinka (dojazd do góry wysokiej strony, do formularza): dojazd kończy się
      // na jego brzegu, a dalej przewija już przeglądarka
      if (k < 0 || open[d > 0 ? base : k]) return true;
      if (Math.abs(k - fidx(y)) > 1.5) return true; // najwyżej jeden przystanek przed stroną
      glideTo(k, Math.max(0, speed * Math.sign(P[k] - y)));
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      // ctrlKey: szczypanie na gładziku (powiększanie)
      if (e.ctrlKey || !active()) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
      const dy = e.deltaY * unit;
      if (!dy || Math.abs(e.deltaX * unit) > Math.abs(dy)) return; // przewijanie w bok niczego nie rusza
      const d = Math.sign(dy);
      const a = Math.abs(dy);
      const prev = recent.slice(-3);
      // szybkie kręcenie kółkiem to też jeden gest: rozpoznawanie ząbków po odstępach myliło się z gładzikiem przy
      // przyciętych klatkach i przeskakiwało ekran. Wzrost siły to nowe machnięcie tylko ponad FLICK i po przygaśnięciu
      // rozpędu: drgania delikatnego gładzika (3, 3, 3, 7) przeskakiwały drugi przystanek (nagranie 17.12.2026)
      let fresh =
        e.timeStamp - wheelAt > 160 ||
        d !== wheelDir ||
        (prev.length === 3 && a > FLICK && a > 1.6 * Math.max(...prev) && Math.max(...prev) < wheelPeak / 2);
      // w trakcie dojazdu słaby ruch w jego stronę po przerwie to ten sam gest (palec przystanął na gładziku), nie nowy:
      // powrót spod ostatniego przystanku jechał dalej na poprzedni
      if (fresh && d === wheelDir && a <= FLICK && goingTo !== null && Math.sign(P[goingTo] - scrollY) === d) {
        fresh = false;
        wheelOwn = true;
      }
      wheelAt = e.timeStamp;
      if (fresh) recent.length = wheelPeak = 0;
      wheelPeak = Math.max(wheelPeak, a);
      recent.push(a);
      if (recent.length > 6) recent.shift();
      if (fresh) {
        wheelDir = d;
        wheelOwn = step(d, scrollY + dy);
      } else if (!wheelOwn && edge(scrollY, scrollY + dy) !== null) {
        // rozpęd gładzika w swobodnym odcinku wyjechałby za przystanek: staje na nim, resztę gestu połykamy
        wheelOwn = step(d, scrollY + dy);
      }
      if (wheelOwn) e.preventDefault();
    };

    const KEYS: Record<string, number> = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
    const onKey = (e: KeyboardEvent) => {
      const d = e.key === ' ' && e.shiftKey ? -1 : KEYS[e.key];
      if (!d || e.altKey || e.ctrlKey || e.metaKey || !active()) return;
      if ((e.target as Element).closest?.('input, textarea, select, button, [contenteditable]')) return;
      if (step(d, scrollY + d * (e.key.startsWith('Arrow') ? 40 : 0.85 * innerHeight))) e.preventDefault();
    };

    const onTouchStart = (e: TouchEvent) => {
      fingers = e.touches.length;
      if (fingers > 1) {
        // drugi palec to powiększanie, nie pociągnięcie
        pinch = true;
        drag = null;
        return;
      }
      if (!active()) return;
      // dotyk w trakcie dojazdu: bez ruchu palca dojazd jedzie dalej; base = przystanek, na który strona wróci,
      // jeśli pociągnięcie nic nie zmieni (ten, na którym stoi, albo cel dojazdu)
      const base = goingTo ?? stopAt(scrollY) ?? Math.round(fidx(scrollY));
      const y0 = e.touches[0].clientY;
      drag = { start: y0, y0, s0: scrollY, base, own: null, pts: [], pivot: scrollY, way: 0 };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!drag || pinch || e.touches.length !== 1) return;
      const dy = drag.y0 - e.touches[0].clientY; // > 0: palec w górę, strona w dół
      if (drag.own === null) {
        // do 4 px to jeszcze stuknięcie (przycisk ma zadziałać); przeglądarka zaczyna przewijać dopiero dalej
        if (Math.abs(dy) < 4) return;
        const s = drag.s0;
        // nasze: ruch po odcinku z przystankami; nie: swobodny odcinek i na samej górze w dół (odświeżanie)
        drag.own = active() && e.cancelable && freeSeg(s, Math.sign(dy)) < 0 && !(s <= 1 && dy < 0);
        if (!drag.own) return;
        // palec łapie stronę w trakcie dojazdu: od tej chwili strona idzie za palcem z miejsca, w którym była
        stopGlide();
        drag.s0 = drag.pivot = scrollY;
        drag.y0 = e.touches[0].clientY;
        drag.pts.push([e.timeStamp, scrollY]);
        return e.preventDefault();
      }
      if (!drag.own) return;
      // przeglądarka mimo wszystko przewija: oddajemy jej ten dotyk
      if (!e.cancelable) {
        drag.own = false;
        return later();
      }
      e.preventDefault();
      // najwyżej do sąsiedniego przystanku w każdą stronę (złapana w trakcie dojazdu: do tych dwóch, między którymi stoi),
      // a w swobodny odcinek wcale
      const s0 = drag.s0;
      const hiI = P.filter((p) => p <= s0 + 0.01 * H).length - 1;
      const loI = P.findIndex((p) => p >= s0 - 0.01 * H);
      const lo = loI > 0 && !open[loI - 1] ? P[loI - 1] : P[Math.max(0, loI)];
      const hi = hiI < last() && !open[hiI] ? P[hiI + 1] : P[hiI];
      scrollTo({ top: Math.min(hi, Math.max(lo, drag.s0 + dy)), behavior: 'instant' });
      drag.pts.push([e.timeStamp, scrollY]);
      if (drag.pts.length > 8) drag.pts.shift();
      if (Math.abs(scrollY - drag.pivot) > 16) {
        drag.way = Math.sign(scrollY - drag.pivot);
        drag.pivot = scrollY;
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      fingers = e.touches.length;
      if (fingers) return;
      touchAt = performance.now();
      const d = drag;
      drag = null;
      // pociągnięcie, nie stuknięcie: przycisk pod palcem nie klika (bez przystanków przeglądarka przewijałaby już stronę
      // i też nie kliknęłaby); do 8 px to stuknięcie z drgnięciem i klika
      if (d?.own && e.cancelable && Math.abs(e.changedTouches[0].clientY - d.start) > 8) e.preventDefault();
      if (pinch || !d?.own) {
        pinch = false;
        // palec ciągnięty po swobodnym odcinku wyjechał już za przystanek (przeglądarka przewijała, więc nie dało się go przejąć)
        const k = d ? edge(d.s0, scrollY) : null;
        if (k !== null && active()) return landOn(k);
        return later();
      }
      // prędkość strony z ostatnich 100 ms ruchu palca, px/ms (> 0 w dół strony); palec stał przed puszczeniem = 0
      const pts = d.pts.length ? d.pts : [[e.timeStamp, scrollY] as [number, number]];
      const [tEnd, yEnd] = pts[pts.length - 1];
      let i = pts.length - 1;
      while (i > 0 && tEnd - pts[i - 1][0] <= 100) i--;
      const v = e.timeStamp - tEnd > 100 || tEnd === pts[i][0] ? 0 : (yEnd - pts[i][1]) / (tEnd - pts[i][0]);
      const y = scrollY;
      const moved = y - d.s0;
      // bez wyraźnego ruchu, albo gdy palec na końcu cofał się (rozmyślił się): tam, gdzie strona stała albo dokąd jechała.
      // Pociągnięcie ponad PULL albo krótkie szybkie machnięcie: następny przystanek w stronę ruchu
      let k = d.base;
      const back = d.way * moved < 0 || (v * moved < 0 && Math.abs(v) > 0.15);
      if (!back && (Math.abs(moved) > PULL || (Math.abs(moved) > 10 && Math.abs(v) > 0.5)))
        k = moved > 0 ? P.findIndex((p) => p >= y - 0.01 * H) : P.filter((p) => p <= y + 0.01 * H).length - 1;
      k = Math.min(last(), Math.max(0, k));
      glideTo(k, Math.max(0, v * Math.sign(P[k] - y)));
    };

    // postój = 140 ms bez zdarzeń przewijania i ta sama pozycja przez dwie klatki
    const later = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      timer = window.setTimeout(still, 140);
    };
    const still = () => {
      const y = scrollY;
      let n = 2;
      const check = () => {
        if (--n) return (frame = requestAnimationFrame(check));
        if (scrollY !== y) return later();
        settle();
      };
      frame = requestAnimationFrame(check);
    };
    const settle = () => {
      if (fingers || held || jumping || glide || !active()) return;
      const y = scrollY;
      const at = stopAt(y);
      if (at !== null) stood = at;
      // na przystanku, w swobodnym odcinku (środek wysokiej strony, pod przystankami) i nad stroną: zostaje
      if (at !== null || open[seg(y)] || y < 0) return;
      // przywrócenie pozycji przez przeglądarkę (odświeżenie) to nie ruch w żadną stronę: najbliższy przystanek
      glideTo(pending ?? aim(y, user ? dir : 0));
    };
    const onScroll = () => {
      const y = scrollY;
      const d = y - lastY;
      if (d) dir = d > 0 ? 1 : -1;
      // rozpęd palca właśnie wyjechał ze swobodnego odcinka za przystanek: staje na nim
      const into = performance.now() - touchAt < 3000 ? edge(lastY, y) : null;
      lastY = y;
      if (y >= P[last()] - 1) jumping = false; // skok do kotwicy dojechał za przystanki
      if (glide || drag?.own) return; // ruch zrobiony przez nas
      if (into !== null && !fingers && !held && !free && active()) return landOn(into);
      later();
    };
    // człowiek ma pierwszeństwo: przycisk myszy wstrzymuje postój do puszczenia, każde wejście kończy skok do kotwicy.
    // Ruch myszy bez wciśniętego przycisku zwalnia „held”, gdyby puszczenie (np. po suwaku paska) nie doszło do strony
    const onInput = (e: Event) => {
      if (e.type === 'pointermove' && (!held || (e as PointerEvent).buttons)) return;
      const { key, metaKey } = e as KeyboardEvent;
      user = true;
      held = e.type === 'pointerdown' && (e as PointerEvent).pointerType === 'mouse';
      jumping = false;
      pending = null;
      // Home/End, ⌘ ze strzałką, Tab (przewija do fokusu) i szukanie na stronie: przewija przeglądarka
      free =
        e.type === 'keydown' &&
        (['Home', 'End', 'Tab', 'F3'].includes(key) ||
          (metaKey && ['ArrowUp', 'ArrowDown'].includes(key)) ||
          ((metaKey || (e as KeyboardEvent).ctrlKey) && ['f', 'F'].includes(key)));
      if (free) stopGlide();
      if (e.type === 'pointerup' || e.type === 'pointercancel' || e.type === 'pointermove') later();
    };
    // skok do kotwicy (#termin, logo) ma dojechać do celu, a nie stanąć na najbliższym przystanku
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute('href');
      if (href == null) return;
      const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
      stopGlide();
      free = true;
      jumping = !!target && target.getBoundingClientRect().top + scrollY >= P[last()] - 1;
      later();
    };
    // wysokość sceny (obrót, okno) i wysokości stron (zdjęcia, czcionki, kalendarz w formularzu) zmieniają przystanki
    const measure = () => {
      const h = scene.getBoundingClientRect().height;
      const n = build(h);
      if (h === H && n.P.length === P.length && n.P.every((p, i) => Math.abs(p - P[i]) < 1)) return;
      // dojazd liczył cel ze starych przystanków: strona staje od razu na swoim
      const k = goingTo ?? stopAt(scrollY);
      stopGlide();
      H = h;
      ({ P, open } = n);
      if (k !== null && k <= last()) scrollTo({ top: P[k], behavior: 'instant' });
      later();
    };
    const sizes = new ResizeObserver(measure);

    measure();
    sizes.observe(main);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', measure);
    addEventListener('wheel', onWheel, { passive: false });
    addEventListener('keydown', onKey);
    addEventListener('touchstart', onTouchStart, { passive: true });
    addEventListener('touchmove', onTouchMove, { passive: false });
    addEventListener('touchend', onTouchEnd, { passive: false });
    addEventListener('touchcancel', onTouchEnd, { passive: true });
    addEventListener('click', onClick, true);
    const INPUTS = [...INPUT, 'pointerup', 'pointercancel', 'pointermove'];
    for (const e of INPUTS) addEventListener(e, onInput, { passive: true, capture: true });
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      stopGlide();
      sizes.disconnect();
      for (const e of INPUTS) removeEventListener(e, onInput, { capture: true });
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', measure);
      removeEventListener('wheel', onWheel);
      removeEventListener('keydown', onKey);
      removeEventListener('touchstart', onTouchStart);
      removeEventListener('touchmove', onTouchMove);
      removeEventListener('touchend', onTouchEnd);
      removeEventListener('touchcancel', onTouchEnd);
      removeEventListener('click', onClick, true);
    };
  }, [count, pages]);
}

/**
 * Skok do kotwicy z kurtyną (jak na /btm i /enklawa): ekran ściemnia się, strona przeskakuje bez przelatywania przez sceny
 * i rozjaśnia się już na miejscu. Bliżej niż 1,2 ekranu zostaje zwykłe płynne przewijanie, przy ograniczonym ruchu
 * skok od razu (bez kurtyny). Przystanki i sceny same rozpoznają kliknięcie w kotwicę (nasłuch w fazie capture),
 * więc tu tylko przewinięcie; scena idzie wtedy 1:1 za stroną, a skok do #termin ląduje za przystankami.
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
