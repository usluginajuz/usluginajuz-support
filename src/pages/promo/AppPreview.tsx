import { useEffect, useMemo, useRef } from 'react';
import { BookingsScreen, CalendarScreen, ClientScreen, demoDates } from './AppScreens';
import './apka.css';

/**
 * „Tak to działa”: trzy telefony z prawdziwymi ekranami aplikacji (AppScreens.tsx) grają jedną rezerwację —
 * klient umawia wizytę, kafelek wskakuje do kalendarza salonu, właściciel dostaje push i kartę w Rezerwacjach.
 * Animacja w CSS (apka.css, wspólny cykl 16 s), rusza dopiero, gdy telefony są na ekranie.
 */
export default function AppPreview() {
  const ref = useRef<HTMLElement>(null);
  const phones = useRef<HTMLOListElement>(null);
  const dates = useMemo(demoDates, []);

  useEffect(() => {
    const el = ref.current;
    const list = phones.current;
    if (!el || !list) return;
    // patrzymy na telefony, nie na całą sekcję: nagłówek wchodzi na ekran wcześniej i pokaz zaczynałby się poza widokiem
    const io = new IntersectionObserver(([e]) => el.classList.toggle('gra', e.isIntersecting), { threshold: 0.35 });
    io.observe(list);
    return () => io.disconnect();
  }, []);

  return (
    <section className="podglad" ref={ref}>
      <div className="podglad-glowa">
        <p className="nadtytul">Tak to działa</p>
        <h2>Klient klika, wizyta sama wpada do&nbsp;kalendarza.</h2>
        <p>
          Nikt nie odbiera telefonu w trakcie zabiegu. Klient wybiera usługę i godzinę, wizyta od razu trafia do
          kalendarza właściwej osoby, a Wy dostajecie powiadomienie.
        </p>
      </div>

      <ol className="telefony" ref={phones}>
        <li>
          <div className="tel" aria-hidden="true">
            <div className="ekran">
              <ClientScreen d={dates} />
            </div>
          </div>
          <div className="podpis">
            <b>Klient rezerwuje</b>
            <p>W aplikacji albo z linku na Instagramie i w Google Maps.</p>
          </div>
        </li>

        <li>
          <div className="tel" aria-hidden="true">
            <div className="ekran">
              <CalendarScreen d={dates} />
            </div>
          </div>
          <div className="podpis">
            <b>Wizyta wpada do kalendarza</b>
            <p>Od razu, w kolumnie osoby, która ją wykona.</p>
          </div>
        </li>

        <li>
          <div className="tel" aria-hidden="true">
            <div className="ekran">
              <BookingsScreen d={dates} />
            </div>
          </div>
          <div className="podpis">
            <b>Dostajecie powiadomienie</b>
            <p>Push na telefon, a wizyta czeka w Rezerwacjach.</p>
          </div>
        </li>
      </ol>
    </section>
  );
}
