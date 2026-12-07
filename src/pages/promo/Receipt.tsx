import { useEffect, useRef } from 'react';
import { Countdown, LogoMark, pad, useSceneProgress, useSecondsLeft } from './shared';

// Tylko to, co salon zna z każdego systemu rezerwacji; bez szczegółów, jak coś działa w środku.
const ITEMS: { name: string; note?: string }[] = [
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
  { name: 'Link do rezerwacji w Google Maps i na Instagramie' },
  { name: 'Przeniesienie danych', note: 'z obecnego systemu' },
  { name: 'Wdrożenie u Was w salonie' },
  { name: 'Magazyn' },
  { name: 'Pracownicy', note: 'bez limitu' },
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

/** Z drukarki wychodzi rachunek: każda funkcja po 0,00 zł, przewijanie drukuje kolejne pozycje. */
export default function Receipt() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);

  useSceneProgress(sectionRef, 1.8, (p) => sceneRef.current?.style.setProperty('--p', p.toFixed(4)));

  useEffect(() => {
    const paper = paperRef.current;
    const scene = sceneRef.current;
    if (!paper || !scene) return;
    const measure = () => {
      // na starcie z drukarki wystaje sama głowa rachunku (logo, miasto, data), reszta drukuje się przy przewijaniu
      const h = paper.offsetHeight;
      const head = (paper.querySelector<HTMLElement>('.k')?.offsetTop ?? 0) + 6;
      scene.style.setProperty('--ukryte', `${h - head}px`);
      scene.style.setProperty('--H', `${h}px`);
      // na komputerze paragon mniejszy, a cały wydruk mieści się pod paskiem u góry; telefon bez zmian
      const bottom = parseFloat(getComputedStyle(paper).bottom) || 0;
      const sk = innerWidth < 820 ? 1 : Math.min(0.85, (innerHeight - 88) / (h + bottom));
      scene.style.setProperty('--sk', sk.toFixed(3));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(paper);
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
            <h2>Wszystko, co masz dziś w&nbsp;swoim systemie.</h2>
            <p>
              Rezerwacje online, kalendarz całego zespołu, SMS-y do klientów i baza z historią wizyt. Dane z obecnego
              systemu przeniesiemy za Was.
            </p>
          </div>
          <div className="b">
            <h2>Pół roku za 0&nbsp;zł.</h2>
            <p>
              Liczone od startu systemu w salonie, potem 50 zł miesięcznie za cały salon, bez względu na liczbę pracowników.
              Wystarczy umówić spotkanie do 31 grudnia. Zostało <Countdown />.
            </p>
            <a className="btn" href="#termin">
              Wybierz termin
            </a>
          </div>
        </div>
        <div className="drukarka">
          <div className="papier" ref={paperRef}>
            <div className="glowa">
              <LogoMark />
              <b>TIMELLY</b>
              <span>Białystok · zrobione tutaj</span>
              <PrintedAt />
            </div>
            <div className="k" />
            <div className="tytul">RACHUNEK DLA SALONU BEAUTY</div>
            <div className="k" />
            {ITEMS.map((it) => (
              <div className="w" key={it.name}>
                <span>
                  {it.name}
                  {it.note ? <small>{it.note}</small> : null}
                </span>
                <i />
                <span>0,00</span>
              </div>
            ))}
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
