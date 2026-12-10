import Reveal from '../../components/Reveal';
import MigrationScene from './MigrationScene';
import { Countdown } from './shared';

/**
 * Jak przejść do Timelly: spotkanie umówione do końca roku, dane przenosimy my, start w styczniu albo lutym.
 * Obok tekstu telefon: wizyty z poprzedniego systemu wskakują do kalendarza.
 */
export default function Steps() {
  return (
    <section className="przejscie">
      <div className="przejscie-gora">
        <div className="przejscie-glowa">
          <p className="nadtytul">Przejście z innego systemu</p>
          <h2>Przeniesiemy Wasze dane.</h2>
          <p>
            Klienci z numerami telefonów, usługi z cenami i wizyty, także te umówione na przyszłość, przejdą do Timelly
            z Waszego obecnego systemu. Nic nie przepisujecie.
          </p>
        </div>
        <MigrationScene />
      </div>
      <ol className="kroki">
        <li>
          <span className="nr">1</span>
          <Reveal className="krok">
            <span className="kiedy">Do 31 grudnia</span>
            <b>Umawiacie spotkanie</b>
            <p>Wybieracie dzień i godzinę. Wpadam do salonu i w 10 minut pokazuję całe Timelly.</p>
            <span className="zostalo">
              Zostało <Countdown />
            </span>
          </Reveal>
        </li>
        <li>
          <span className="nr">2</span>
          <Reveal className="krok" delay={0.12}>
            <span className="kiedy">Po spotkaniu</span>
            <b>Przenosimy dane</b>
            <p>Klientów, usługi i wizyty przenosimy za Was. Salon w tym czasie pracuje normalnie.</p>
          </Reveal>
        </li>
        <li>
          <span className="nr">3</span>
          <Reveal className="krok" delay={0.24}>
            <span className="kiedy">Styczeń albo luty</span>
            <b>Startujecie</b>
            <p>Wtedy, kiedy Wam wygodnie. Od tego dnia liczymy pół roku za 0 zł.</p>
          </Reveal>
        </li>
      </ol>
    </section>
  );
}
