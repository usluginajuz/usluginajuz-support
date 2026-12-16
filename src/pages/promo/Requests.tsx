import { useEffect, useRef } from 'react';
import './prosby.css';

// [data, prośba salonu, co jest w apce]
const WPISY = [
  ['PAŹ 2026', <>Każda stylizacja trwa inaczej, a&nbsp;zdobienia zmieniają cenę.</>, <>Przy wpisywaniu wizyty zmieniacie jej czas i&nbsp;cenę, a&nbsp;zdobienia dodajecie jako dodatek.</>],
  ['LIS 2026', <>Tydzień rano, tydzień po południu. Grafik trzeba było przepisywać co tydzień.</>, <>Grafik zmianowy: cykl 2–4 tygodni ustawiacie raz i&nbsp;powtarza się sam.</>],
  ['LIS 2026', <>Klienci zostawiali w&nbsp;grafiku krótkie okienka, w&nbsp;które nikt już nie wchodził.</>, <>Możecie ustawić, żeby między wizytami nie zostawały krótkie dziury.</>],
  ['GRU 2026', <>Kalendarz miesiąca z&nbsp;boku i&nbsp;osobny kolor dla każdej osoby.</>, <>Na komputerze kalendarz miesiąca stoi po lewej, a&nbsp;każda osoba ma swój kolor.</>],
  ['GRU 2026', <>Osobny rodzaj usługi dla pedicure.</>, <>Kto szuka pedicure, nie trafia już na manicure.</>],
] as const;

/**
 * „Prosicie. Dokładamy.”: funkcje dołożone tej jesieni na prośbę salonów, na końcu miejsce na Waszą.
 * Węzły osi zapalają się po kolei, gdy wpis wjedzie w kadr, i zostają zapalone; do tego czasu wpis jest przygaszony, ale czytelny.
 */
export default function Requests() {
  const osRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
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
    for (const el of osRef.current!.children) io.observe(el);
    return () => {
      io.disconnect();
      zapalaSie.forEach((t) => clearTimeout(t));
    };
  }, []);

  return (
    <section className="prosby">
      <div className="prosby-w">
        <div className="prosby-opis">
          <p className="nadtytul">Funkcje na Waszą prośbę</p>
          <h2>
            Prosicie.
            <br />
            Dokładamy.
          </h2>
          <p>
            Timelly robi mały zespół z&nbsp;Białegostoku. Prośba salonu nie czeka w&nbsp;kolejce zgłoszeń, tylko trafia prosto do osoby,
            która pisze aplikację. Tak było tej jesieni:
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
                  <span className="et">W APCE ✓ </span>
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
        <div className="prosby-cta">
          <p>Nie każdą prośbę zrobimy od ręki.</p>
          <a className="btn" href="#termin">
            Powiedzcie, czego Wam brakuje
          </a>
        </div>
      </div>
    </section>
  );
}
