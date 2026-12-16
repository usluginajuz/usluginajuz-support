import { useRef } from 'react';
import MigrationScene from './MigrationScene';
import { Slowa, useOdslona } from './odslona';
import { Countdown } from './shared';

/**
 * Jak przejść do Timelly: co przenosimy i że stary system może jeszcze chwilę działać, obok telefon, w którym wizyty
 * z poprzedniego systemu wskakują do kalendarza; pod spodem oś: umówienie spotkania do końca roku, przeniesienie, start w styczniu albo lutym.
 */
export default function Steps() {
  const ref = useRef<HTMLElement>(null);
  useOdslona(ref);
  return (
    <section className="przejscie" ref={ref}>
      <div className="przejscie-gora">
        <div className="przejscie-glowa">
          <p className="nadtytul" data-odsl="gora">
            Przejście z innego systemu
          </p>
          <h2 data-odsl="slowa">
            <Slowa>Przeniesiemy Wasze dane.</Slowa>
          </h2>
          <p data-odsl="gora">
            Klientów z&nbsp;numerami telefonów, cennik, historię wizyt i&nbsp;terminy umówione na przyszłość, razem z&nbsp;wizytami
            cyklicznymi, urlopami pracowników i&nbsp;zdjęciami. Robimy to my, a&nbsp;salon w&nbsp;tym czasie pracuje normalnie.
          </p>
          <p data-odsl="gora">
            Starego systemu nie musicie wyłączać od razu. Przypomnienia SMS z&nbsp;Timelly włączamy dopiero wtedy, gdy wyłączycie
            je w&nbsp;starym, żeby nikt nie dostał dwóch.
          </p>
        </div>
        <MigrationScene />
      </div>
      <ol className="kroki" data-odsl="kroki">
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
