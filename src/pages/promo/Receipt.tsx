import { useCallback, useEffect, useRef, useState } from 'react';
import { Countdown, LogoMark, pad, PHONE_SHOWN, PROMO_ACTIVE, stopsOn, useSceneProgress } from './shared';

type Item = { name: string; note?: string };

// Paragon 2 (drugi, bo ten po wydruku zostaje na telefonie na wierzchu i widać go najdłużej): za co salon płaci gdzie indziej, a u nas nie, ani w promocji, ani po niej
const FREE: Item[] = [
  { name: 'Prowizja od nowego klienta', note: 'ani od żadnej innej wizyty' },
  { name: 'Dopłata za pracownika', note: 'cały salon w\u00a0jednej cenie' },
  { name: 'Przeniesienie danych', note: 'robimy to za Was' },
  { name: 'Wdrożenie u\u00a0Was w\u00a0salonie', note: 'przyjeżdżamy i\u00a0pokazujemy' },
  { name: 'Telefon do twórców apki', note: PHONE_SHOWN },
  { name: 'Nowa funkcja', note: 'na Waszą prośbę' },
];

// Paragon 1: tylko to, co salon zna z każdego systemu rezerwacji; bez szczegółów, jak coś działa w środku.
const ITEMS: Item[] = [
  { name: 'Rezerwacje online 24/7' },
  { name: 'Kalendarz całego zespołu' },
  // SMS-y po jednym w linii: tak, jak salon włącza je w ustawieniach
  { name: 'Potwierdzenie wizyty SMS' },
  { name: 'Przypomnienie SMS 24 h' },
  { name: 'Przypomnienie SMS 1 h' },
  { name: 'SMS o zmianie terminu' },
  { name: 'SMS o odwołaniu wizyty' },
  { name: 'Pakiet SMS', note: 'bez limitu' },
  { name: 'Baza klientów z historią' },
  { name: 'Opinie po wizycie' },
  { name: 'Statystyki salonu' },
  { name: 'Linki do rezerwacji', note: 'z licznikiem wejść' },
  { name: 'Magazyn' },
];

const WEEKDAYS = ['nd', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'];

// fazy rachunku na komputerze: [--q, ile ms scena na niej stoi, zanim sama pójdzie dalej]; telefon liczy swoje w Receipt.
// Na wydrukowanym paragonie 1 krótki postój: dłuższy czytał się jak koniec i ludzie przewijali dalej, zanim się oderwał,
// a 0,3 s (przy druku w 0,8 s) wyglądało, jakby paragon od razu się odrywał, nie drukował (Mateusz, 17.12)
const WIDE: [number, number][] = [[0, 0], [0.78, 800], [2.8, 0]];
// tempo sceny (ms na cały postęp): druk paragonu 1 (do --q 0,78) wolniej, ok. 1,7 s, żeby było widać, że się drukuje
const PACE = (shown: number) => (shown < 0.78 / 2.8 - 1e-6 ? 6000 : 2800);


/** Data i godzina „wydruku”; idzie co sekundę. */
function PrintedAt() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span>
      {WEEKDAYS[now.getDay()]} {now.getDate()}.{now.getMonth() + 1}.{now.getFullYear()} {pad(now.getHours())}:
      {pad(now.getMinutes())}
    </span>
  );
}

function Rows({ items }: { items: Item[] }) {
  return items.map((it) => (
    <div className="w" key={it.name}>
      <span>
        {it.name}
        {it.note ? <small>{it.note}</small> : null}
      </span>
      <i />
      <span>0,00</span>
    </div>
  ));
}

/**
 * Jedna drukarka, dwa paragony. Gdy rachunek wjedzie na ekran, sam drukuje się pierwszy (każda funkcja po 0,00 zł), po chwili kartka
 * sama się odrywa i odjeżdża (na szerokim ekranie zostaje obok drukarki), a drukarka drukuje drugi: czego nie zapłacicie.
 * Strona w tym czasie przewija się swobodnie. Gdy oderwany paragon 1 nie zostaje obok drukarki (telefon, wąskie okno), po
 * wydruku strzałki po bokach przełączają paragony.
 */
export default function Receipt() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLDivElement>(null);
  const secondRef = useRef<HTMLDivElement>(null);
  const printerRef = useRef<HTMLDivElement>(null);

  // Rachunek drukuje się sam, gdy prawie cały wjedzie na ekran, we własnym tempie: przewijanie go nie przyspiesza ani nie
  // zatrzymuje (strona nie staje: blokada na 4–7 s przeszkadzała, 16.12.2026). Fazy w --q (ruch paragonów, rozpiska w promo.css przy
  // .rachunek .p1): głowa paragonu 1 (0), paragon 1 wydrukowany (0,78), paragon 2 wydrukowany (2,8). Na telefonie tekst stoi
  // nad drukarką, więc są jeszcze dwie: paragon 1 tuż pod nagłówkiem „Wszystko, co znacie.” (inaczej kartka zasłoniłaby
  // go po sekundzie) i napis „Czego u nas nie zapłacicie.” w całości nad drukującym się paragonem 2 (inaczej mignąłby w przejściu). Na
  // każdej fazie poza ostatnią scena stoi chwilę do przeczytania. Raz wydrukowane zostają: powrót w górę niczego nie powtarza.
  const stops = useRef(WIDE);
  const phase = useRef(0); // 0: jeszcze nie grał; potem numer fazy, do której scena idzie
  const timer = useRef(0);
  const next = () => {
    timer.current = 0;
    if (phase.current < stops.current.length - 1) {
      // z wydrukowanego paragonu 1: szarpnięcie przy oderwaniu (promo.css, .rwie), zanim odjedzie
      if (stops.current[phase.current][0] === 0.78) {
        sceneRef.current?.classList.remove('rwie');
        void sceneRef.current?.offsetWidth;
        sceneRef.current?.classList.add('rwie');
      }
      phase.current++;
      replay();
    }
  };
  // r: o ile ekranów sekcja minęła górę okna (od 0 do 1 scena stoi cała na ekranie, od 1 do 2 wjeżdża na nią następna sekcja).
  // Druk rusza dopiero, gdy drukarka naprawdę wyjedzie na ekran (połowa nad dolną krawędzią okna).
  // Strona minęła go, zanim się dodrukował (kotwica,
  // szybki zjazd), albo przeglądarka bez tempa scen: od razu oba wydrukowane. Postęp sceny = --q / 2,8, tempo w PACE
  const shape = useCallback((r: number) => {
    const q = stops.current;
    if (r > 2 || (!stopsOn() && r > -0.01)) phase.current = q.length - 1;
    else if (!phase.current) {
      const box = printerRef.current?.getBoundingClientRect();
      // bez wymiarów (układ bez drukarki w promo.css): jak dotąd, od wjazdu sekcji
      if (box?.height ? box.top + box.height / 2 < innerHeight : r > -0.1) phase.current = 1;
    }
    return q[Math.min(phase.current, q.length - 1)][0] / 2.8;
  }, []);
  const replay = useSceneProgress(
    sectionRef,
    shape,
    (p) => {
      sceneRef.current?.style.setProperty('--q', (2.8 * p).toFixed(4));
      const q = stops.current;
      const i = Math.min(phase.current, q.length - 1);
      if (i === 0 || Math.abs(p - q[i][0] / 2.8) > 1e-6) return;
      if (i === q.length - 1) sceneRef.current?.classList.add('karuzela'); // oba wydrukowane: strzałki (promo.css)
      else timer.current ||= window.setTimeout(next, q[i][1]); // faza dograna: po chwili na przeczytanie następna
    },
    PACE,
  );
  useEffect(() => () => clearTimeout(timer.current), []);
  // strzałki po wydruku: który paragon widać (klasy na scenie, ruch w promo.css); .ruch dopiero od pierwszego kliknięcia,
  // żeby paragon 1, który odjechał w górę, przeszedł na swoje miejsce z boku bez przejazdu przez ekran
  const show = (n: 1 | 2) => {
    const scene = sceneRef.current;
    scene?.classList.add('ruch');
    scene?.classList.toggle('pokaz-1', n === 1);
  };

  useEffect(() => {
    const first = firstRef.current;
    const second = secondRef.current;
    const scene = sceneRef.current;
    const text = scene?.querySelector<HTMLElement>('.tekst');
    if (!first || !second || !scene || !text) return;
    // telefon i komputer mają inne listy faz: przy przejściu (obrót tabletu, zwężenie okna) scena zostaje tam, gdzie była,
    // a nie na fazie o tym samym numerze (zagrany rachunek nie może się cofnąć i drukować od nowa)
    const setStops = (next: [number, number][]) => {
      const was = stops.current[Math.min(phase.current, stops.current.length - 1)][0];
      if (phase.current && next.length !== stops.current.length) phase.current = next.findIndex(([q]) => q >= was - 1e-6);
      stops.current = next;
      replay();
    };
    const measure = () => {
      const h1 = first.offsetHeight;
      const h2 = second.offsetHeight;
      // na starcie z drukarki wystaje sama głowa paragonu 1 (logo, miasto), reszta drukuje się przy przewijaniu
      const head = (first.querySelector<HTMLElement>('.k')?.offsetTop ?? 0) + 6;
      scene.style.setProperty('--u1', `${h1 - head}px`);
      scene.style.setProperty('--H2', `${h2}px`);
      const bottom = parseFloat(getComputedStyle(second).bottom) || 0;
      const W = scene.clientWidth;
      const H = scene.clientHeight;
      const tilt = (4 * Math.PI) / 180;
      const textRight = text.getBoundingClientRect().right;
      // Oderwany paragon 1 zostaje obok drukarki (przechylony o 4°), jeśli między tekstem a drukarką przesuniętą w prawo
      // (84% szerokości) mieści się z odstępem 24 px z każdej strony; skFit to największa skala paragonów, przy której się mieści
      const skFit = (0.84 * W - textRight - 48) / ((first.offsetWidth + 56) / 2 + first.offsetWidth * Math.cos(tilt) + h1 * Math.sin(tilt));
      // na komputerze paragony mniejsze, a dłuższy z dwóch (paragon 1) mieści się cały pod paskiem u góry; telefon bez zmian
      const skH = innerWidth < 820 ? 1 : Math.min(0.85, (innerHeight - 88) / (Math.max(h1, h2) + bottom));
      // gdy kartce brakuje miejsca obok drukarki, paragony maleją do skFit, ale nie poniżej 0,6 (tyle mają już przy oknie 600 px
      // wysokości); przy jeszcze węższym oknie paragon 1 odjeżdża w górę poza ekran jak na telefonie
      const wide = innerWidth >= 820 && skFit >= Math.min(skH, 0.6);
      const sk = wide ? Math.min(skH, skFit) : skH;
      scene.style.setProperty('--sk', sk.toFixed(3));
      const printerLeft = 0.84 * W - ((first.offsetWidth + 56) * sk) / 2;
      scene.classList.toggle('szeroko', wide);
      // przesunięcie liczone w układzie drukarki (przeskalowanej o sk), od miejsca, w którym paragon 1 kończy druk
      const y0 = H - (bottom + h1 / 2) * sk;
      const fx = wide ? ((textRight + printerLeft) / 2 - 0.84 * W) / sk : 0;
      const fy = wide ? (H / 2 - y0) / sk : -(H / sk - bottom + 80);
      scene.style.setProperty('--fx', `${fx.toFixed(1)}px`);
      scene.style.setProperty('--fy', `${fy.toFixed(1)}px`);
      scene.style.setProperty('--fr', wide ? '-4deg' : '-8deg');
      // telefon: tekst nad drukarką gaśnie, zanim dosięgnie go górna krawędź kartki (z odstępem 16 px); postęp --q, przy którym
      // paragon 1 (drukowany 0–0,78) albo paragon 2 (--s2–2,8) dochodzi do dołu tekstu. Pole od dołu ekranu do tekstu w układzie drukarki
      const top = scene.getBoundingClientRect().top;
      const room = (el: HTMLElement | null) => (H - ((el?.getBoundingClientRect().bottom ?? 0) - top + 16)) / sk - bottom;
      if (matchMedia('(max-width: 820px)').matches) {
        // najniższe okna (iPhone SE w Safari): paragon 2 rusza dopiero, gdy paragon 1 odjedzie, bo inaczej dochodzi do tekstu
        // „Czego u nas nie zapłacicie.”, ledwie ten się zapali. H to 100svh, więc nie skacze, gdy Safari chowa pasek adresu
        const s2 = H <= 600 ? 1.3 : 1;
        scene.style.setProperty('--s2', String(s2));
        const qa = Math.max(0.12, (0.78 * (room(text.querySelector('.a p')) - head)) / (h1 - head));
        scene.style.setProperty('--qa', qa.toFixed(3));
        const qb = s2 + ((2.8 - s2) * room(text.querySelector('.b p'))) / h2;
        scene.style.setProperty('--qb', qb.toFixed(3));
        // tekst .b zapala się dopiero, gdy dół odjeżdżającego paragonu 1 minie górę tekstu: dół jedzie liniowo od -18 px
        // (szarpnięcie, --q 0,91) do --fy (--q 1,3), a przechył do 8° opuszcza jego róg o najwyżej szerokość/2 · sin 8°
        const textTop = (text.querySelector('.b h2')?.getBoundingClientRect().top ?? 0) - top;
        const dip = (first.offsetWidth / 2) * Math.sin((8 * Math.PI) / 180) - 18;
        const f = (H - bottom * sk + dip * sk - textTop) / (-(fy + 18) * sk);
        const qb0 = Math.max(1.06, 0.91 + 0.39 * f);
        scene.style.setProperty('--qb0', qb0.toFixed(3));
        // nagłówek gaśnie przy 8 · (qa − q) < 1, więc paragon 1 staje przy qa − 0,125. Faza z napisem „Czego u nas…”: napis
        // już w pełni (10 · (q − qb0) ≥ 1), paragon 2 jeszcze go nie gasi (8 · (qb − q) ≥ 1); gdzie takiego miejsca nie ma,
        // w połowie między zapaleniem a zgaszeniem
        setStops([
          [0, 0],
          [Math.max(0, qa - 0.125), 600],
          [0.78, 800],
          [qb - 0.125 >= qb0 + 0.1 ? qb - 0.125 : (qb0 + qb) / 2, 700],
          [2.8, 0],
        ]);
      } else {
        setStops(WIDE);
        scene.style.removeProperty('--s2');
        scene.style.removeProperty('--qa');
        scene.style.removeProperty('--qb');
        scene.style.removeProperty('--qb0');
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(first);
    ro.observe(second);
    ro.observe(text);
    addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      removeEventListener('resize', measure);
    };
  }, []);

  return (
    <section className="wejscie rachunek" ref={sectionRef}>
      <div className="scena" ref={sceneRef}>
        <div className="tekst">
          <div className="a">
            <h2>Wszystko, co&nbsp;znacie.</h2>
            <p>
              Rezerwacje online, kalendarz całego zespołu, SMS-y do klientów i&nbsp;baza z&nbsp;historią wizyt.{' '}
              {PROMO_ACTIVE ? (
                <>Pół roku za 0&nbsp;zł od startu, potem 50&nbsp;zł miesięcznie.</>
              ) : (
                <>Wszystko za 50&nbsp;zł miesięcznie.</>
              )}
            </p>
          </div>
          <div className="b">
            <h2>Czego u&nbsp;nas nie zapłacicie.</h2>
            <p>
              {PROMO_ACTIVE ? 'Ani przez pół roku, ani potem. Po pół roku płacicie' : 'Płacicie'} tylko 50&nbsp;zł miesięcznie za cały
              salon.
            </p>
          </div>
          <a className="btn" href="#termin">
            Wybierz termin
          </a>
        </div>
        <div className="drukarka" ref={printerRef}>
          <div className="papier p1" ref={firstRef}>
            <div className="glowa">
              <LogoMark />
              <b>TIMELLY</b>
              <span>Białystok · zrobione tutaj</span>
              <PrintedAt />
            </div>
            <div className="k" />
            <div className="tytul">RACHUNEK DLA SALONU BEAUTY</div>
            <div className="k" />
            <Rows items={ITEMS} />
            <div className="k" />
            {PROMO_ACTIVE ? (
              <>
                <div className="suma">
                  <span>
                    RAZEM
                    <br />6 miesięcy
                  </span>
                  <b>0,00 zł</b>
                </div>
                <div className="k" />
                <div className="w">
                  <span>
                    Od 7. miesiąca<small>za cały salon</small>
                  </span>
                  <i />
                  <span>50,00/mies.</span>
                </div>
                <div className="k" />
                <div className="male">
                  Oferta ważna jeszcze
                  <br />
                  <b>
                    <Countdown />
                  </b>
                </div>
              </>
            ) : (
              <>
                <div className="w">
                  <span>
                    Abonament<small>za cały salon</small>
                  </span>
                  <i />
                  <span>50,00</span>
                </div>
                <div className="k" />
                <div className="suma">
                  <span>
                    RAZEM
                    <br />
                    miesięcznie
                  </span>
                  <b>50,00 zł</b>
                </div>
                <div className="k" />
                <div className="male">Bez względu na liczbę osób</div>
              </>
            )}
          </div>
          <div className="papier p2" ref={secondRef}>
            <div className="glowa">
              <LogoMark />
              <b>TIMELLY</b>
              <span>Białystok · zrobione tutaj</span>
            </div>
            <div className="k" />
            <div className="tytul">TEGO NIE ZAPŁACICIE</div>
            <div className="k" />
            <Rows items={FREE} />
            <div className="k" />
            <div className="suma">
              <span>
                RAZEM
                <br />
                zawsze
              </span>
              <b>0,00 zł</b>
            </div>
          </div>
          <div className="szczelina" />
          <a className="btn druk-btn" href="#termin">
            Wybierz termin
          </a>
        </div>
        <button type="button" className="strzalka lewa" onClick={() => show(1)} aria-label="Paragon 1: rachunek dla salonu">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 6-6 6 6 6" />
          </svg>
        </button>
        <button type="button" className="strzalka prawa" onClick={() => show(2)} aria-label="Paragon 2: czego nie zapłacicie">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}
