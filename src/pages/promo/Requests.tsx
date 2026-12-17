import { useEffect, useRef, type CSSProperties } from 'react';
import { useOdslona } from './odslona';
import './prosby.css';

// [data, prośba salonu, co jest w apce]
const WPISY = [
  ['PAŹ 2026', <>Klienci dzwonili i&nbsp;pytali, które miejsce jest jeszcze wolne.</>, <>Wrzucacie zdjęcie lokalu, zaznaczacie na nim stanowiska, a&nbsp;klient wybiera miejsce prosto ze&nbsp;zdjęcia.</>],
  ['LIS 2026', <>Tydzień rano, tydzień po południu. Grafik trzeba było przepisywać co tydzień.</>, <>Grafik zmianowy: cykl 2–4 tygodni ustawiacie raz i&nbsp;powtarza się&nbsp;sam.</>],
  ['LIS 2026', <>Klienci zostawiali w&nbsp;grafiku krótkie okienka, w&nbsp;które nikt już nie wchodził.</>, <>Ustawiacie najkrótszą dopuszczalną przerwę, a&nbsp;przy zapisie online apka nie da klientowi godziny, która zostawiłaby krótszą.</>],
  ['LIS 2026', <>Podnosimy ceny, ale umówieni już klienci mają zapłacić po staremu.</>, <>Przy zmianie ceny wybieracie, czy umówione wizyty zostają po starej cenie, czy przechodzą na&nbsp;nową.</>],
  ['LIS 2026', <>Studenci mają u&nbsp;nas stałą zniżkę i&nbsp;za każdym razem liczyliśmy ją ręcznie.</>, <>Rabat przypinacie klientowi raz, a&nbsp;apka sama dolicza go przy każdej jego wizycie, także gdy umawia się&nbsp;sam.</>],
  ['GRU 2026', <>Ktoś zarezerwował na dziś, kiedy nikt nie patrzył w&nbsp;telefon, i&nbsp;przegapiliśmy&nbsp;to.</>, <>Rezerwacja na dziś świeci na każdym ekranie apki firmy, dopóki ktoś jej nie odhaczy.</>],
] as const;

/**
 * „Prosicie. Dokładamy.”: funkcje dołożone tej jesieni na prośbę firm (każda trafia do panelu wszystkich), na końcu miejsce
 * na Waszą.
 * Węzły osi zapalają się po kolei, gdy wpis wjedzie w kadr, i zostają zapalone; do tego czasu wpis jest przygaszony, ale czytelny.
 */
export default function Requests() {
  const ref = useRef<HTMLElement>(null);
  const osRef = useRef<HTMLOListElement>(null);
  useOdslona(ref);

  useEffect(() => {
    const os = osRef.current!;
    // „W APCE ✓” przygasza do zapalenia dopiero ta klasa (prosby.css), więc bez skryptu napis stoi jak reszta wpisu
    os.classList.add('stemple');
    // przy ograniczonym ruchu przygaszenie wyłącza CSS (prosby.css), więc klasa niczego tam nie zmienia
    // wpis w trakcie zapalania → jego licznik; zapala się na stałe dopiero, gdy przejście dograło się w kadrze
    const zapalaSie = new Map<Element, number>();
    const io = new IntersectionObserver(
      (entries) => {
        // kilka wpisów naraz (duży ekran, skok do kotwicy): zapalają się jeden po drugim, nie wszystkie w tej samej klatce
        let i = 0;
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) {
            const opoznienie = i++ * 150;
            el.style.setProperty('--opoznienie', `${opoznienie}ms`);
            el.classList.add('zapalony');
            // 600 ms = przejście w prosby.css
            const t = window.setTimeout(() => {
              zapalaSie.delete(el);
              io.unobserve(el);
            }, opoznienie + 600);
            zapalaSie.set(el, t);
          } else if (zapalaSie.has(el)) {
            // wyjechał z kadru przed końcem (szybkie machnięcie): gaśnie i zapali się, gdy ktoś do niego wróci
            clearTimeout(zapalaSie.get(el));
            zapalaSie.delete(el);
            el.classList.remove('zapalony');
          }
        }
      },
      // wpis musi wejść kawałek nad dolną krawędź okna, żeby było widać, jak się zapala
      { rootMargin: '0px 0px -12% 0px' },
    );
    for (const el of os.children) io.observe(el);
    return () => {
      io.disconnect();
      os.classList.remove('stemple');
      zapalaSie.forEach((t) => clearTimeout(t));
    };
  }, []);

  return (
    <section className="prosby" ref={ref}>
      <div className="prosby-w">
        <div className="prosby-opis">
          <p className="nadtytul" data-odsl="gora">
            Funkcje na Waszą prośbę
          </p>
          <h2 data-odsl="slowa">
            <span className="slowo" style={{ '--i': 0 } as CSSProperties}>
              Prosicie.
            </span>
            <br />
            <span className="slowo" style={{ '--i': 2 } as CSSProperties}>
              Dokładamy.
            </span>
          </h2>
          <p data-odsl="gora">
            Prośba nie czeka w&nbsp;kolejce zgłoszeń, tylko trafia prosto do osoby, która pisze aplikację. A&nbsp;to, o&nbsp;co poprosi
            jedna firma, trafia do panelu wszystkich: salon dostaje też to, czego potrzebowała restauracja albo klub&nbsp;bilardowy.
          </p>
        </div>
        <ol className="prosby-os" ref={osRef}>
          {WPISY.map(([data, prosba, wApce], i) => (
            <li className="wpis" key={i}>
              <span className="data">{data}</span>
              <div>
                <p className="prosba">
                  <span className="et">PROŚBA · </span>
                  {prosba}
                </p>
                <p className="w-apce">
                  <span className="et">
                    <span className="stempel">W APCE ✓</span>{' '}
                  </span>
                  {wApce}
                </p>
              </div>
            </li>
          ))}
          <li className="wpis wasza">
            <span className="data">2027</span>
            <p>Wasza prośba. Powiedzcie o&nbsp;niej na spotkaniu albo napiszcie do nas w&nbsp;aplikacji.</p>
          </li>
        </ol>
        {/* od 1181 px w lewej kolumnie pod opisem, w węższych oknach pod osią */}
        <div className="prosby-cta" data-odsl="gora">
          <p>Nie każdą prośbę zrobimy od ręki.</p>
          <a className="btn" href="#termin">
            Powiedzcie, czego Wam brakuje
          </a>
        </div>
      </div>
    </section>
  );
}
