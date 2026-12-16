import MigrationScene from './MigrationScene';
import { Countdown } from './shared';

/**
 * Jak przejść do Timelly: co przenosimy i że stary system może jeszcze chwilę działać, obok telefon, w którym wizyty
 * z poprzedniego systemu wskakują do kalendarza; pod spodem oś: umówienie spotkania do końca roku, przeniesienie, start w styczniu albo lutym.
 */
export default function Steps() {
  return (
    <section className="przejscie">
      <div className="przejscie-gora">
        <div className="przejscie-glowa">
          <p className="nadtytul">Przejście z innego systemu</p>
          <h2>Przeniesiemy Wasze dane.</h2>
          <p>
            Klientów z&nbsp;numerami telefonów, cennik, historię wizyt i&nbsp;terminy umówione na przyszłość, razem z&nbsp;wizytami
            cyklicznymi, urlopami pracowników i&nbsp;zdjęciami. Robimy to my, a&nbsp;salon w&nbsp;tym czasie pracuje normalnie.
          </p>
          <p>
            Starego systemu nie musicie wyłączać od razu. Przypomnienia SMS z&nbsp;Timelly włączamy dopiero wtedy, gdy wyłączycie
            je w&nbsp;starym, żeby nikt nie dostał dwóch.
          </p>
        </div>
        <MigrationScene />
      </div>
      <ol className="kroki">
        <li>
          <span className="kiedy">Do 31 grudnia</span>
          <p>Umawiacie spotkanie. Wpadam do salonu, także w&nbsp;styczniu, i&nbsp;pokazuję całe Timelly.</p>
          <span className="zostalo">
            Zostało <Countdown />
          </span>
        </li>
        <li>
          <span className="kiedy">Po spotkaniu</span>
          <p>Przenosimy dane za Was.</p>
        </li>
        <li>
          <span className="kiedy">Styczeń albo luty</span>
          <p>Startujecie. Od tego dnia liczymy pół&nbsp;roku za 0&nbsp;zł.</p>
        </li>
      </ol>
    </section>
  );
}
