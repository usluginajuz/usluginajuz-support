import { useEffect, useState, type RefObject } from 'react';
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
 * Przystanki (useSceneStops) i sceny grające we własnym tempie (useSceneProgress z `ms`) działają razem, w dwóch trybach:
 * „dotyk” (telefon i tablet) dociąga przeglądarka przez scroll-snap, „mysz” (komputer: mysz, gładzik, klawiatura) dowozi skrypt
 * po postoju. null: bez przystanków. Bez jednostki svh (Chrome < 108, Safari < 15.4) sceny nie mają wysokości z promo.css
 * i przystanki zatrzymałyby stronę.
 */
export const stopsMode = () =>
  reducedMotion() || !CSS.supports('height', '1svh') ? null : matchMedia('(pointer: coarse)').matches ? 'dotyk' : 'mysz';

// po tych zdarzeniach stronę przewija już człowiek, a nie sama przeglądarka
const INPUT = ['pointerdown', 'wheel', 'keydown'];

/**
 * Postęp sceny 0..1 z przewinięcia sekcji: 1 po `span` wysokościach sceny (100svh).
 * Wysokość sceny, nie okna: na telefonie okno rośnie, gdy chowa się pasek adresu, a przystanki (useSceneStops) stoją co 100svh.
 * Z `ms`, tam gdzie są przystanki, przewinięcie wyznacza tylko cel, a scena idzie do niego najwyżej z prędkością
 * „całe przejście w ms”: powolne ciągnięcie palcem prowadzi ją 1:1, ale gdy po puszczeniu przeglądarka dociąga stronę
 * do przystanku w 0,2–0,4 s, przejście nie miga w paru klatkach, tylko gra we własnym tempie. Z myszą celem jest od razu
 * przystanek, na którym strona stanie (aim): jeden ząbek kółka gra całe przejście, zanim strona dojedzie, bez „ruszyło,
 * stanęło na postój, ruszyło”. Bez przystanków scena idzie 1:1 za przewinięciem.
 * onProgress pisze prosto w DOM (zmienne CSS, klasy) bez re-renderu i czyta tylko refy,
 * więc wystarcza wersja z pierwszego renderu.
 */
export function useSceneProgress(section: RefObject<HTMLElement | null>, span: number, onProgress: (p: number) => void, ms = 0) {
  useEffect(() => {
    if (reducedMotion()) return;
    const paced = ms > 0 ? stopsMode() : null;
    // przed pierwszym ruchem użytkownika stronę przewija przeglądarka (pozycja po odświeżeniu, wejście z kotwicą): scena od razu w celu
    let user = false;
    let goal = 0; // postęp z przewinięcia
    let shown = 0; // postęp na scenie
    let frame = 0;
    let last = 0; // czas poprzedniej klatki pętli; 0 po postoju
    let gap = 1000 / 60; // poprzednia przerwa między klatkami
    let lastY = scrollY;
    let dir = 0; // kierunek ostatniego ruchu strony
    const loop = (t: number) => {
      // po postoju krok jednej klatki, więc powolne ciągnięcie nie zostaje w tyle. Krok nie dłuższy niż poprzednia przerwa:
      // długa klatka albo powrót z ukrytej karty nie przeskakuje przejścia, a przy 30 Hz (iPhone oszczędza baterię) trwa ono tyle samo
      const dt = last ? t - last : 1000 / 60;
      const d = Math.max(0, Math.min(dt, gap)) / ms;
      gap = dt;
      shown = goal > shown ? Math.min(goal, shown + d) : Math.max(goal, shown - d);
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
      const d = scrollY - lastY;
      if (d) dir = d > 0 ? 1 : -1;
      lastY = scrollY;
      const ahead = paced === 'mysz' && user ? aim(scrollY, h, dir) * h - scrollY : 0; // o ile przystanek, na którym strona stanie, wyprzedza pozycję
      goal = Math.min(1, Math.max(0, (ahead - el.getBoundingClientRect().top) / (h * span)));
      // pętla przy celu rysuje jedną klatkę i staje; tak po zmianie rozmiaru scena przelicza się, nawet gdy postęp stoi
      if (paced && user) frame ||= requestAnimationFrame(loop);
      else onProgress((shown = goal));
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
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
      for (const e of INPUT) removeEventListener(e, start);
      removeEventListener('click', jump, true);
      removeEventListener('hashchange', jump);
    };
  }, [section, span, ms]);
}

// poniżej tylu pikseli ruch strony to drgnięcie palca przy stuknięciu, nie pociągnięcie
const PULL = 24;

// przystanek, na którym strona ostatnio stała (ustawia useSceneStops)
let stood = 0;

/**
 * Tryb „mysz”: przystanek, na którym strona stanie po tym ruchu (H = odstęp przystanków, dir = kierunek ruchu).
 * Jedno źródło dla dojazdu (useSceneStops) i scen (useSceneProgress), więc scena od razu gra to, do czego strona dojedzie.
 * Drgnięcie bliżej niż PULL od przystanku, na którym strona stała, wraca na niego; poza tym następny przystanek w stronę
 * ruchu, także gdy kółko minęło przystanek o włos: strona nie cofa się wtedy wbrew ruchowi.
 */
const aim = (y: number, H: number, dir: number) => {
  const near = Math.round(y / H);
  if (Math.abs(y - stood * H) <= PULL) return stood;
  return Math.abs(y - near * H) <= 2 || !dir ? near : dir > 0 ? Math.ceil(y / H) : Math.floor(y / H);
};

/**
 * Pierwsze ekrany przewijają się jak strony. Gdy przewijanie ustaje, strona sama dochodzi do pełnego ekranu,
 * więc animacji nie da się zostawić w połowie (pusta tarcza w pół drogi wyglądała jak zacięcie).
 *
 * Telefon i tablet (tryb „dotyk”):
 * Przystanki 0..count stoją co wysokość sceny (znaczniki w promo.css), dociąga do nich przeglądarka: scroll-snap
 * włączany klasą „przystanki” na <html>. Skrypt robi trzy rzeczy, których sam CSS nie umie:
 * zdejmuje klasę tam, gdzie strona ma się przewijać swobodnie (za ostatnim przystankiem, przy skoku do #termin,
 * przy powiększeniu palcami), po pociągnięciu puszczonym w miejscu jedzie dalej w stronę ruchu zamiast wracać
 * do bliższego przystanku, i domyka ruch, gdy przeglądarka stanęła między przystankami.
 * Na iPhonie i iPadzie klasa jest tylko pod palcem (powód przy stałej „ios”), poza tym działa to tak samo.
 *
 * Komputer (tryb „mysz”, także gładzik i klawiatura): bez scroll-snapa, bo po jednym ząbku kółka Chrome wraca na bliższy
 * przystanek, a Safari skacze. Po postoju strona sama dojeżdża do przystanku z aim. Nic nie jest blokowane: kółko w stronę
 * dojazdu (kolejny ząbek, rozpęd gładzika) dodaje się do niego, a każde inne wejście człowieka (poza kółkiem w bok) od razu go przerywa i po
 * kolejnym postoju dojazd rusza od nowa. Po dojechaniu przystanek wchłania jeszcze gasnący rozpęd (razem najwyżej PULL).
 */
export function useSceneStops(count: number) {
  useEffect(() => {
    const mode = stopsMode();
    if (!mode) return;
    const mouse = mode === 'mysz';
    const root = document.documentElement;
    const scene = document.querySelector<HTMLElement>('.promo .scena');
    if (!scene) return;
    // iPhone i iPad, każda przeglądarka (także ta w Instagramie). WebKit przed iOS 27 pamięta przystanek z ostatniego
    // puszczenia palca i wraca na niego bez animacji, gdy strona stanie po ruchu zrobionym inaczej niż palcem
    // (bugs.webkit.org 245722). Dlatego tam przystanki istnieją tylko pod palcem: wchodzą przy dotknięciu, schodzą przy puszczeniu.
    const ios = CSS.supports('-webkit-touch-callout', 'none');
    const scale0 = visualViewport?.scale ?? 1; // „wersja na komputer” w telefonie startuje pomniejszona
    let H = 0; // wysokość sceny = odstęp przystanków
    let on = false;
    let fingers = 0;
    let dir = 0; // kierunek ostatniego ruchu strony
    let lastY = scrollY;
    let origin: number | null = null; // przystanek, z którego ruszył palec
    let want: number | null = null; // przystanek, do którego strona ma dojechać po puszczeniu
    let jumping = false; // skok do kotwicy za przystankami: nie wtrącamy się, póki nie dojedzie albo ktoś nie dotknie ekranu
    let timer = 0;
    let frame = 0;
    let held = false; // przycisk myszy wciśnięty (zaznaczanie, suwak paska przewijania): dojazd czeka na puszczenie
    let glide = 0; // klatka dojazdu z myszą
    let way = 0; // kierunek trwającego dojazdu, 0 = stoi
    let target = 0; // przystanek, do którego jedzie dojazd
    let user = false; // człowiek już czegoś dotknął; wcześniej przewija przeglądarka (pozycja po odświeżeniu)
    let waiting = false; // biegnie odliczanie postoju
    let pushed = 0; // czas ostatniego zdarzenia kółka
    let quick = false; // ostatnie było pojedynczym ząbkiem kółka

    const snap = (v: boolean) => {
      if (!mouse && v !== on) root.classList.toggle('przystanki', (on = v));
    };
    const stopAt = (y: number) => (H && Math.abs(y - Math.round(y / H) * H) <= 2 ? Math.round(y / H) : null);

    // czy strona jest w części z przystankami (ograniczenie ruchu włączone w trakcie wizyty też je wyłącza)
    const inStops = () => !reducedMotion() && scrollY < count * H - 1 && (visualViewport?.scale ?? 1) < scale0 * 1.01;

    // Dojazd z myszą: własna animacja, bo tempo behavior 'smooth' jest inne w każdej przeglądarce i za szybkie na spokojny
    // wjazd karty. Ok. 0,9 s na cały ekran, krócej na resztkę drogi; szybki start i miękkie wyhamowanie
    const glideTo = (top: number) => {
      const ms = 450 + 450 * Math.min(1, Math.abs(top - scrollY) / H);
      const t0 = performance.now(); // settle biegnie w klatce, więc już pierwszy krok rusza stronę
      let y = scrollY; // pozycja po ostatnim kroku
      let e = 0; // przebyta część krzywej
      let kept = 0; // ile ruchu za cel wchłonął przystanek
      way = Math.sign(top - y);
      target = Math.round(top / H);
      const step = (t: number) => {
        glide = 0;
        const moved = (scrollY - y) * way; // ruch, którego dojazd nie zrobił (w jego stronę > 0)
        const past = (scrollY - top) * way; // o ile człowiek przepchnął stronę za cel
        if (past > 0) kept += past;
        // ktoś cofnął stronę (np. suwak paska bez zdarzeń wskaźnika) albo przepchnął ją za cel: razem dalej niż drgnięcie,
        // jednym ząbkiem (ponad PULL naraz) albo po dojechaniu mocniej niż gasnący rozpęd (ponad 2 px na klatkę).
        // Ustępujemy, dalej decyduje postój
        if (moved < -1 || kept > PULL || (past > 0 && moved > (y === top ? 2 : PULL))) {
          way = 0;
          return;
        }
        const x = Math.min(1, Math.max(0, t - t0) / ms);
        const k = 1 - (1 - x ** 1.5) ** 3;
        // ruch człowieka w tę samą stronę dodaje się do dojazdu: krzywa biegnie dalej od bieżącej pozycji w tym samym czasie,
        // bez skoku i bez rozpędzania od zera; cel minięty najwyżej o PULL = dojechany
        y = past >= 0 || x === 1 ? top : top - ((top - scrollY) * (1 - k)) / (1 - e);
        e = k;
        scrollTo({ top: y, behavior: 'instant' }); // na <html> jest scroll-behavior: smooth
        if (y === top) {
          // dojechany: od razu jego przystanek, więc drgnięcie zaraz po nim wraca tutaj, a nie jedzie dalej
          stood = Math.round(top / H);
          // resztka rozpędu gładzika jeszcze spływa (na końcu pojedyncze piksele co ~170 ms, pod obciążeniem rzadziej):
          // przystanek ją wchłania, zamiast odjechać o kilka pikseli i wracać
          if (t - pushed >= 300) {
            way = 0;
            return;
          }
        } else y = scrollY;
        glide = requestAnimationFrame(step);
      };
      glide = requestAnimationFrame(step);
    };
    const settle = () => {
      if (fingers || held || jumping || way || !H) return;
      want = null;
      const stop = stopAt(scrollY);
      const free = !inStops();
      snap(!ios && !free && stop !== null);
      if (stop !== null) stood = stop;
      if (free || stop !== null || scrollY < 0) return;
      // przywrócenie pozycji przez przeglądarkę (odświeżenie) to nie ruch w żadną stronę: najbliższy przystanek
      if (mouse) return glideTo(aim(scrollY, H, user ? dir : 0) * H);
      const at = scrollY / H;
      const near = Math.round(at);
      // tuż przy przystanku (drgnięcie) strona wraca na niego, inaczej jedzie dalej w stronę ruchu
      scrollTo({ top: (Math.abs(scrollY - near * H) <= PULL ? near : dir > 0 ? Math.ceil(at) : dir < 0 ? Math.floor(at) : near) * H, behavior: 'smooth' });
    };
    // postój = 140 ms bez zdarzeń przewijania i ta sama pozycja przez dwie klatki (po przycięciu strony licznik potrafi wyprzedzić zdarzenia).
    // Z myszą: 80 ms (przy 140 ms karta po ząbku kółka stała ~0,2 s przed dojazdem), po pojedynczym ząbku od razu i przez jedną klatkę,
    // a postój to już ruch najwyżej 2 px przez dwie klatki (po pojedynczym ząbku przez jedną), sprawdzany do skutku; ruch o najwyżej 4 px nie odsuwa odliczania. Dojazd rusza więc,
    // gdy rozpęd gładzika prawie wygasł (zostaje ~30 px, które dojazd wchłania), a nie dopiero po jego rzadkim ogonie
    const later = (d = Infinity) => {
      if (mouse && waiting && Math.abs(d) <= 4) return;
      waiting = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      timer = window.setTimeout(() => still(), mouse ? (quick ? 0 : 80) : 140);
    };
    const still = (frames = mouse && quick ? 1 : 2) => {
      const y = scrollY;
      const check = () => {
        if (--frames) return (frame = requestAnimationFrame(check));
        if (Math.abs(scrollY - y) > (mouse ? 2 : 0)) return mouse ? still() : later();
        waiting = false;
        settle();
      };
      frame = requestAnimationFrame(check);
    };
    const measure = () => {
      // dojazd liczył cel ze starej wysokości i stanąłby przystanek dalej: kończy się od razu na swoim przystanku
      const was = way ? target : stopAt(lastY);
      cancelAnimationFrame(glide);
      way = 0;
      H = scene.getBoundingClientRect().height;
      // z myszą strona zostaje po zmianie rozmiaru okna na swoim przystanku (pod palcem pilnuje tego scroll-snap)
      if (mouse && was !== null && was <= count) scrollTo({ top: was * H, behavior: 'instant' });
      later();
    };
    const onScroll = () => {
      const d = scrollY - lastY;
      if (d) dir = d > 0 ? 1 : -1;
      lastY = scrollY;
      // od razu, nie po postoju: z ostatniego przystanku następny ruch w dół ma być już swobodny
      if (scrollY >= count * H - 1) {
        snap(false);
        jumping = false;
      }
      // przeglądarka cofa stronę do bliższego przystanku, a palec ciągnął w drugą stronę. Na iOS łapiemy też przelot
      // za przystanek: tam skrypt zatrzymuje rozpęd, a w Chromie rozpęd wygrywa i strona tylko by mignęła
      if (want !== null && origin !== null && !fingers && d * (ios ? want * H - scrollY : want - origin) < 0) {
        const top = want * H;
        want = null;
        snap(false); // z przystankami przeglądarka cofnęłaby ten ruch; klasę oddaje settle
        scrollTo({ top, behavior: 'smooth' });
      }
      later(d);
    };
    const onTouch = (e: TouchEvent) => {
      const was = fingers;
      fingers = e.touches.length;
      if (e.type === 'touchstart') {
        jumping = false;
        want = null;
        // drugi palec to powiększanie: to nie pociągnięcie i przystanek nie może ciągnąć powiększonego widoku.
        origin = !was && fingers === 1 && inStops() ? stopAt(scrollY) : null;
        // iOS: tylko równo na przystanku, bo stronę stojącą piksel obok WebKit poprawiłby skokiem
        snap(fingers === 1 && (ios ? origin !== null && Math.abs(scrollY - origin * H) < 1 : on));
        return;
      }
      if (fingers) return;
      if (ios) snap(false);
      const moved = origin === null ? 0 : scrollY - origin * H;
      if (origin !== null && Math.abs(moved) > PULL && Math.sign(moved) === dir && origin + dir >= 0) want = origin + dir;
      later();
    };
    // człowiek ma pierwszeństwo: jego wejście zatrzymuje dojazd i przerwany skok do kotwicy; ruszy po następnym postoju.
    // Wyjątek: kółko pchające w stronę dojazdu (ogon rozpędu, kolejny ząbek) zgadza się z nim i go nie zatrzymuje.
    // Ruch myszy bez wciśniętego przycisku zwalnia „held”, gdyby puszczenie (np. po suwaku paska) nie doszło do strony
    const onInput = (e: Event) => {
      if (e.type === 'pointermove' && (!held || (e as PointerEvent).buttons)) return;
      const w = e.type === 'wheel' ? (e as WheelEvent) : null;
      if (w && !w.deltaY) return; // samo przewijanie w bok niczego nie przerywa ani nie uruchamia
      const now = performance.now();
      // pojedynczy ząbek, nie strumień zdarzeń gładzika (te przychodzą co klatkę)
      quick = !!w && (w.deltaMode > 0 || Math.abs(w.deltaY) >= 50) && now - pushed > 100;
      if (w) pushed = now;
      user = true;
      held = e.type === 'pointerdown';
      jumping = false;
      // ctrlKey: szczypanie na gładziku (powiększanie)
      if (!w || w.ctrlKey || Math.sign(w.deltaY) !== way) {
        cancelAnimationFrame(glide);
        way = 0;
      }
      later(w ? w.deltaY : Infinity);
    };
    // skok do kotwicy (#termin, logo) ma dojechać do celu, a nie stanąć na najbliższym przystanku
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.('a[href^="#"]')?.getAttribute('href');
      if (href == null) return;
      const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
      jumping = !!target && target.getBoundingClientRect().top + scrollY >= count * H;
      snap(false);
      later();
    };
    measure();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', measure);
    addEventListener('touchstart', onTouch, { passive: true });
    addEventListener('touchend', onTouch, { passive: true });
    addEventListener('touchcancel', onTouch, { passive: true });
    addEventListener('click', onClick, true);
    const INPUTS = [...INPUT, 'pointerup', 'pointercancel', 'pointermove', 'touchstart'];
    if (mouse) for (const e of INPUTS) addEventListener(e, onInput, { passive: true });
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(glide);
      for (const e of INPUTS) removeEventListener(e, onInput);
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', measure);
      removeEventListener('touchstart', onTouch);
      removeEventListener('touchend', onTouch);
      removeEventListener('touchcancel', onTouch);
      removeEventListener('click', onClick, true);
      root.classList.remove('przystanki');
    };
  }, [count]);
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
