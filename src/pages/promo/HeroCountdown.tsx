import { useEffect, useRef } from 'react';
import { APP_STORE_URL, GOOGLE_PLAY_URL, WEB_APP_URL } from '../../components/StoreButtons';
import { reducedMotion, ringArc, ringTab, splitLeft, useSceneProgress, useSecondsLeft } from './shared';

/** Dni i zegar na tarczy; sam się odświeża co sekundę, reszta sceny nie re-renderuje. */
function DialCounter() {
  const { days, daysWord, clock } = splitLeft(useSecondsLeft());
  return (
    <div className="licznik">
      <b>{days}</b>
      <i>{daysWord}</i>
      <span>{clock}</span>
    </div>
  );
}

/**
 * Pierwszy ekran: logo Timelly jako stoper odlicza czas do końca roku, klawisz chodzi
 * jak sekundnik. Przewinięcie wciąga do środka tarczy: „Wystarczy nam nawet 10 minut”.
 */
export default function HeroCountdown() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<SVGPathElement>(null);
  const tabRef = useRef<SVGRectElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);

  useSceneProgress(sectionRef, 1, (p) => {
    progress.current = p;
    sceneRef.current?.style.setProperty('--p', p.toFixed(4));
    innerRef.current?.classList.toggle('aktywny', p > 0.8);
  });

  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      // przy wlatywaniu w tarczę wskazówka stoi: nie przerysowujemy powiększonej warstwy co klatkę
      if (progress.current > 0.01) return;
      const th = ((Date.now() / 1000) % 60) * 6;
      arcRef.current?.setAttribute('d', ringArc(th));
      tabRef.current?.setAttribute('transform', ringTab(th));
      dialRef.current?.style.setProperty('--a', th.toFixed(2));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section className="wejscie stoper" ref={sectionRef}>
      <div className="scena" ref={sceneRef}>
        <div className="tlo" />
        <div className="uklad">
          {/* bez reklamy też ma być jasne: co to jest, dla kogo i ile kosztuje; klient salonu od razu trafia do apki */}
          <div className="tresc">
            <p className="nadtytul">System rezerwacji dla salonów beauty</p>
            <h1>
              Pół roku Timelly <span className="zero">za&nbsp;0&nbsp;zł</span>
            </h1>
            <p className="lead">
              Rezerwacje online, kalendarz i&nbsp;SMS-y dla Twojego salonu. Wystarczy umówić spotkanie do&nbsp;31&nbsp;grudnia:
              pół roku liczymy od startu systemu, potem 50&nbsp;zł miesięcznie za cały salon.
            </p>
            <a className="btn cta" href="#termin">
              Odbierz pół roku za 0 zł
            </a>
            <p className="klienci">
              Szukasz wizyty? <a href={WEB_APP_URL}>Otwórz Timelly</a> albo pobierz na <a href={APP_STORE_URL}>iPhone’a</a>{' '}
              lub <a href={GOOGLE_PLAY_URL}>Androida</a>.
            </p>
          </div>
          <div className="zegar" ref={dialRef} role="timer" aria-label="Czas do końca promocji">
            <div className="tarcza" />
            <svg viewBox="-200 -200 400 400" aria-hidden="true">
              <defs>
                <linearGradient id="promo-pierscien" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#9ccbf3" />
                  <stop offset="1" stopColor="#5d94d0" />
                </linearGradient>
              </defs>
              <path ref={arcRef} d={ringArc(40)} fill="none" stroke="url(#promo-pierscien)" strokeWidth={52} />
              <rect ref={tabRef} x={-22} y={-40} width={44} height={81} rx={15} fill="url(#promo-pierscien)" transform={ringTab(40)} />
            </svg>
            <DialCounter />
          </div>
        </div>
        <div className="srodek" ref={innerRef}>
          <h2>
            Wystarczy nam
            <br />
            nawet 10 minut.
          </h2>
          <p>
            Tyle starczy, żeby pokazać całe Timelly. Wpadnę do Waszego salonu choćby między dwiema wizytami i odpowiem na
            pytania. <span className="podpis">Stasiek, twórca Timelly</span>
          </p>
          <a className="btn ciemny" href="#termin">
            Wybierz termin
          </a>
        </div>
        {/* znika przy pierwszym ruchu strony (--p) */}
        <div className="dalej" aria-hidden="true">
          <span>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
            <b className="dotyk">Przesuń w dół, by iść dalej</b>
            <b className="mysz">Przewiń w dół, by iść dalej</b>
          </span>
        </div>
      </div>
    </section>
  );
}
