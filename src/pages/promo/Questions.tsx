import { useRef } from 'react';
import { CONTACT_PHONE } from '../../lib/constants';
import { useOdslona } from './odslona';
import { PHONE_SHOWN, PROMO_ACTIVE } from './shared';
import './pytania.css';

/** „Zanim się umówicie”: pytania pod formularzem, zawsze otwarte (bez rozwijanych kafelków). */
export default function Questions() {
  const ref = useRef<HTMLElement>(null);
  useOdslona(ref);
  return (
    <section className="pytania" ref={ref}>
      <div className="pytania-w">
        <h2 className="nadtytul" data-odsl="gora">
          Zanim się umówicie
        </h2>
        <div className="pytania-lista">
          <div className="qa" data-odsl="gora">
            <h3>{PROMO_ACTIVE ? 'Ile zapłacimy po pół roku?' : 'Ile zapłacimy?'}</h3>
            <p>
              50&nbsp;zł miesięcznie za cały salon, bez względu na liczbę osób. Bez procentu od wizyt i&nbsp;bez dopłat za nowych
              klientów.{PROMO_ACTIVE && <> Pół roku za 0&nbsp;zł liczymy od dnia startu.</>}
            </p>
          </div>
          <div className="qa" data-odsl="gora">
            <h3>Nasi klienci umawiają się dziś w&nbsp;innej aplikacji.</h3>
            <p>
              Do Timelly nie muszą niczego instalować. Umawiają się w&nbsp;przeglądarce, z&nbsp;linku na Instagramie albo
              w&nbsp;wizytówce Google. Potwierdzają numer kodem SMS i&nbsp;dostają SMS z&nbsp;potwierdzeniem i&nbsp;przypomnieniem.
            </p>
          </div>
          <div className="qa" data-odsl="gora">
            <h3>Skąd wezmą się nowi klienci?</h3>
            <p>
              Z&nbsp;Waszego Instagrama, wizytówki Google i&nbsp;poleceń. Salon dostaje własny adres z&nbsp;nazwą, np.{' '}
              <span className="adres">app.timelly.pl/wasz-salon</span>, a&nbsp;do każdego miejsca możecie zrobić osobny link
              i&nbsp;sprawdzać, ile osób z&nbsp;niego weszło. Od wizyty nowego klienta nie bierzemy procentu.
            </p>
          </div>
          <div className="qa" data-odsl="gora">
            <h3>Kto pomoże, gdy coś nie działa?</h3>
            <p>
              Napiszcie do nas w&nbsp;aplikacji, a&nbsp;zajmiemy się tym bezpośrednio i&nbsp;tak szybko, jak się da. W&nbsp;razie czego
              zawsze możecie zadzwonić do Staśka pod numer <a href={`tel:${CONTACT_PHONE}`}>{PHONE_SHOWN}</a>, a&nbsp;on przekaże
              szczegóły naszemu zespołowi.
            </p>
          </div>
          <div className="qa" data-odsl="gora">
            <h3>Gdzie są dane naszych klientów?</h3>
            <p>
              Bazę danych trzymamy na serwerach w&nbsp;Unii Europejskiej. W&nbsp;Timelly nie ma reklam ani narzędzi śledzących
              Waszych klientów.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
