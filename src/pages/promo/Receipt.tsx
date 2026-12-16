import { useEffect, useRef } from 'react';
import { Countdown, LogoMark, pad, PHONE_SHOWN, useSceneProgress, useSecondsLeft } from './shared';

type Item = { name: string; note?: string };

// Paragon 1: za co salon płaci gdzie indziej, a u nas nie, ani w promocji, ani po niej
const FREE: Item[] = [
  { name: 'Prowizja od nowego klienta', note: 'ani od żadnej innej wizyty' },
  { name: 'Dopłata za pracownika', note: 'cały salon w\u00a0jednej cenie' },
  { name: 'Przeniesienie danych', note: 'robimy to za Was' },
  { name: 'Wdrożenie u\u00a0Was w\u00a0salonie', note: 'przyjeżdżamy i\u00a0pokazujemy' },
  { name: 'Telefon do twórców apki', note: PHONE_SHOWN },
  { name: 'Nowa funkcja', note: 'na Waszą prośbę' },
];

// Paragon 2: tylko to, co salon zna z każdego systemu rezerwacji; bez szczegółów, jak coś działa w środku.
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

/** Data i godzina „wydruku”; useSecondsLeft tylko po to, żeby godzina szła. */
function PrintedAt() {
  useSecondsLeft();
  const now = new Date();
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
 * Jedna drukarka, dwa paragony. Przewijanie drukuje pierwszy („czego nie zapłacicie”), potem kartka się odrywa
 * i odjeżdża (na szerokim ekranie zostaje obok drukarki), a drukarka drukuje drugi: każda funkcja po 0,00 zł.
 */
export default function Receipt() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLDivElement>(null);
  const secondRef = useRef<HTMLDivElement>(null);

  // 2,8 wysokości sceny: paragon 1 do 1,3, paragon 2 od --s2 (1 albo 1,3) do 2,8 (rozpiska w promo.css przy .rachunek .p1)
  useSceneProgress(sectionRef, 2.8, (p) => sceneRef.current?.style.setProperty('--p', p.toFixed(4)));

  useEffect(() => {
    const first = firstRef.current;
    const second = secondRef.current;
    const scene = sceneRef.current;
    const text = scene?.querySelector<HTMLElement>('.tekst');
    if (!first || !second || !scene || !text) return;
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
      // na komputerze paragony mniejsze, a cały paragon 2 mieści się pod paskiem u góry; telefon bez zmian
      const skH = innerWidth < 820 ? 1 : Math.min(0.85, (innerHeight - 88) / (h2 + bottom));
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
        // „Do tego wszystko…”, ledwie ten się zapali. H to 100svh, więc nie skacze, gdy Safari chowa pasek adresu
        const s2 = H <= 600 ? 1.3 : 1;
        scene.style.setProperty('--s2', String(s2));
        scene.classList.toggle('pozny-druk', s2 > 1);
        scene.style.setProperty('--qa', Math.max(0.12, (0.78 * (room(text.querySelector('.a p')) - head)) / (h1 - head)).toFixed(3));
        scene.style.setProperty('--qb', (s2 + ((2.8 - s2) * room(text.querySelector('.b p'))) / h2).toFixed(3));
        // tekst .b zapala się dopiero, gdy dół odjeżdżającego paragonu 1 minie górę tekstu: dół jedzie liniowo od -18 px
        // (szarpnięcie, --q 0,91) do --fy (--q 1,3), a przechył do 8° opuszcza jego róg o najwyżej szerokość/2 · sin 8°
        const textTop = (text.querySelector('.b h2')?.getBoundingClientRect().top ?? 0) - top;
        const dip = (first.offsetWidth / 2) * Math.sin((8 * Math.PI) / 180) - 18;
        const f = (H - bottom * sk + dip * sk - textTop) / (-(fy + 18) * sk);
        scene.style.setProperty('--qb0', Math.max(1.06, 0.91 + 0.39 * f).toFixed(3));
      } else {
        scene.style.removeProperty('--s2');
        scene.classList.remove('pozny-druk');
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
            <h2>Czego u&nbsp;nas nie zapłacicie.</h2>
            <p>Ani przez pół roku, ani potem. Po pół roku płacicie tylko 50&nbsp;zł miesięcznie za cały salon.</p>
          </div>
          <div className="b">
            <h2>Do tego wszystko, co&nbsp;znacie.</h2>
            <p>
              Rezerwacje online, kalendarz całego zespołu, SMS-y do klientów i&nbsp;baza z&nbsp;historią wizyt. Pół roku za
              0&nbsp;zł od startu, potem 50&nbsp;zł miesięcznie.
            </p>
          </div>
          <a className="btn" href="#termin">
            Wybierz termin
          </a>
        </div>
        <div className="drukarka">
          <div className="papier p1" ref={firstRef}>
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
          <div className="papier p2" ref={secondRef}>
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
          </div>
          <div className="szczelina" />
          <a className="btn druk-btn" href="#termin">
            Wybierz termin
          </a>
        </div>
      </div>
    </section>
  );
}
