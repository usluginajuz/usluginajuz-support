import { useEffect, useRef, type CSSProperties } from 'react';
import { LogoMark } from './shared';

const DZ = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];
const DZ_PELNE = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

/** Pięć najbliższych dni od jutra, bez niedziel: pokaz zawsze ma świeże daty. */
function najblizszeDni(): Date[] {
  const out: Date[] = [];
  const d = new Date();
  while (out.length < 5) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) out.push(new Date(d));
  }
  return out;
}

const OSOBY = [
  { imie: 'Ania', kolor: '#EC4899' },
  { imie: 'Kasia', kolor: '#A855F7' },
  { imie: 'Ola', kolor: '#0EA5E9' },
];

// Kolory usług z palety apki (utils/colorUtils.ts).
const RZESY = '#A855F7';
const BRWI = '#F97316';
const PAZNOKCIE = '#EC4899';
const STOPY = '#14B8A6';

// [kolumna, start (godzin od 9:00), długość w godzinach, kolor usługi, klientka, usługa]
const KAFLE: [number, number, number, string, string, string][] = [
  [0, 2.5, 1.5, RZESY, 'Ewa', 'Przedłużanie rzęs'],
  [0, 4.5, 0.5, BRWI, 'Zuzia', 'Henna brwi'],
  [1, 0, 2, RZESY, 'Ola P.', 'Rzęsy 2:1'],
  [1, 3, 0.5, BRWI, 'Kinga', 'Regulacja brwi'],
  [1, 4, 1.5, PAZNOKCIE, 'Monika', 'Manicure hybrydowy'],
  [2, 0.5, 1, STOPY, 'Natalia', 'Pedicure'],
  [2, 2, 1.5, '#0EA5E9', 'Iwona', 'Stylizacja paznokci'],
  [2, 5, 1, STOPY, 'Agata', 'Pedicure'],
];

const GODZINY = ['9:00', '10:00', '11:30', '13:00', '14:30', '16:00'];

/**
 * „Tak to działa”: trzy uproszczone ekrany grają jedną rezerwację — klientka wybiera termin, wizyta wskakuje do
 * kalendarza, a salon dostaje push i kartę w Zleceniach. Animacja w CSS (wspólny cykl 12 s), rusza dopiero na ekranie.
 */
export default function AppPreview() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('gra', e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const dni = najblizszeDni();
  const dzien = dni[1];
  const krotko = (d: Date) => `${DZ[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}`;
  const kafel = (kol: string, start: number, dlugosc: number) =>
    ({ '--k': kol, '--t': `${kol}24`, top: `calc(${start} * var(--h))`, height: `calc(${dlugosc} * var(--h) - 3px)` }) as CSSProperties;

  return (
    <section className="podglad" ref={ref}>
      <div className="podglad-glowa">
        <p className="nadtytul">Tak to działa</p>
        <h2>Klientka klika, wizyta sama wpada do&nbsp;kalendarza.</h2>
        <p>
          Nikt nie odbiera telefonu w trakcie zabiegu. Klientka wybiera usługę i godzinę, wizyta od razu trafia do
          kalendarza właściwej osoby, a Wy dostajecie powiadomienie.
        </p>
      </div>

      <ol className="telefony">
        <li>
          <div className="tel" aria-hidden="true">
            <div className="ekran">
              <div className="status">
                <span>9:41</span>
                <span>●●●</span>
              </div>
              <div className="salon">
                <b>Twój salon</b>
                <span>Paznokcie · Rzęsy · Brwi</span>
              </div>
              <div className="blok">
                <span className="etykieta">Usługa</span>
                <div className="usluga anim pk-usluga stuk" style={{ '--d': '1.6s' } as CSSProperties}>
                  <span>
                    Manicure hybrydowy<small>1 h</small>
                  </span>
                  <b>120 zł</b>
                </div>
                <div className="usluga">
                  <span>
                    Przedłużanie rzęs<small>2 h</small>
                  </span>
                  <b>180 zł</b>
                </div>
              </div>
              <div className="blok">
                <span className="etykieta">Termin</span>
                <div className="dni">
                  {dni.map((d, i) => (
                    <span
                      key={i}
                      className={i === 1 ? 'anim pk-dzien stuk' : undefined}
                      style={i === 1 ? ({ '--d': '3s' } as CSSProperties) : undefined}
                    >
                      {DZ[d.getDay()]}
                      <b>{d.getDate()}</b>
                    </span>
                  ))}
                </div>
                <div className="godziny">
                  {GODZINY.map((g) => (
                    <span
                      key={g}
                      className={g === '10:00' ? 'anim pk-godzina stuk' : undefined}
                      style={g === '10:00' ? ({ '--d': '4.4s' } as CSSProperties) : undefined}
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rezerwuj anim stuk" style={{ '--d': '5.9s' } as CSSProperties}>
                Zarezerwuj
              </div>
              <div className="sukces anim">
                <div className="ok">✓</div>
                <b>Zarezerwowano</b>
                <p>
                  {krotko(dzien)}, 10:00 · Manicure hybrydowy
                  <br />
                  Potwierdzenie przyjdzie SMS-em.
                </p>
              </div>
            </div>
          </div>
          <div className="podpis">
            <b>Klientka rezerwuje</b>
            <p>W aplikacji albo z linku na Instagramie i w Google Maps.</p>
          </div>
        </li>

        <li>
          <div className="tel" aria-hidden="true">
            <div className="ekran">
              <div className="status">
                <span>9:41</span>
                <span>●●●</span>
              </div>
              <div className="kal-glowa">
                <small>Kalendarz</small>
                <b>
                  {DZ_PELNE[dzien.getDay()]}, {dzien.getDate()} {MIES[dzien.getMonth()]}
                </b>
              </div>
              <div className="osoby">
                <span />
                {OSOBY.map((o) => (
                  <span key={o.imie}>
                    <i style={{ background: o.kolor }}>{o.imie[0]}</i>
                    {o.imie}
                  </span>
                ))}
              </div>
              <div className="siatka">
                <div className="godz">
                  {[9, 10, 11, 12, 13, 14].map((h) => (
                    <span key={h}>{h}:00</span>
                  ))}
                </div>
                {OSOBY.map((o, k) => (
                  <div className="kolumna" key={o.imie}>
                    {KAFLE.filter((t) => t[0] === k).map(([, start, dl, kol, kto, co]) => (
                      <div className="kafel" key={kto} style={kafel(kol, start, dl)}>
                        <b>{kto}</b>
                        {dl > 0.5 ? co : null}
                      </div>
                    ))}
                    {k === 0 ? (
                      <div className="kafel nowy anim" style={kafel(PAZNOKCIE, 1, 1)}>
                        <b>Marta K.</b>
                        Manicure hybrydowy
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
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
              <div className="baner anim">
                <span className="ikona">
                  <LogoMark />
                </span>
                <span>
                  <small>
                    <span>Timelly</span>
                    <span>teraz</span>
                  </small>
                  <b>Nowa rezerwacja</b>
                  <p>Marta K. · Manicure hybrydowy · {krotko(dzien)}, 10:00</p>
                </span>
              </div>
              <div className="status">
                <span>9:41</span>
                <span>●●●</span>
              </div>
              <div className="zl-glowa">Zlecenia</div>
              <div className="zakladki">
                <span>Nowe</span>
                <span>Nadchodzące</span>
                <span>Historia</span>
              </div>
              <div className="okno">
                <div className="lista anim">
                  <Karta nowa kiedy={dzien} godz="10:00" kto="Marta K." co="Manicure hybrydowy" osoba={0} />
                  <Karta kiedy={dzien} godz="11:00" kto="Iwona S." co="Stylizacja paznokci" osoba={2} />
                  <Karta kiedy={dni[0]} godz="12:00" kto="Kinga W." co="Regulacja brwi" osoba={1} />
                  <Karta kiedy={dni[2]} godz="9:30" kto="Natalia R." co="Pedicure" osoba={2} />
                  <Karta kiedy={dzien} godz="11:30" kto="Ewa M." co="Przedłużanie rzęs" osoba={0} />
                  <Karta kiedy={dni[3]} godz="13:30" kto="Zuzia B." co="Henna brwi" osoba={0} />
                </div>
              </div>
            </div>
          </div>
          <div className="podpis">
            <b>Dostajecie powiadomienie</b>
            <p>Push na telefon, a wizyta czeka w Zleceniach.</p>
          </div>
        </li>
      </ol>
    </section>
  );
}

function Karta(p: { nowa?: boolean; kiedy: Date; godz: string; kto: string; co: string; osoba: number }) {
  const o = OSOBY[p.osoba];
  return (
    <div className={p.nowa ? 'karta nowa' : 'karta'}>
      <span className="kiedy">
        {p.godz}
        <small>
          {DZ[p.kiedy.getDay()]} {p.kiedy.getDate()}.{p.kiedy.getMonth() + 1}
        </small>
      </span>
      <span>
        <b>{p.kto}</b>
        <small>{p.co}</small>
      </span>
      <i style={{ background: o.kolor }} title={o.imie}>
        {o.imie[0]}
      </i>
    </div>
  );
}
