import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { CONTACT_PHONE } from '../../lib/constants';
import { FIRMS } from './firms';
import { mountGalaxy } from './galaktyka/galaktyka.js';
import { asset, PHONE_SHOWN, reducedMotion, ringArc, ringTab, splitLeft, useSceneProgress, useSecondsLeft } from './shared';
import './galaktyka/galaktyka.css';

// ten sam próg co układ telefonu w promo.css i galaktyce
const PHONE = '(max-width: 820px)';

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
 * W tle galaktyka z gwiazdami firm, które już są w Timelly (galaktyka/galaktyka.js).
 */
export default function HeroCountdown() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<SVGPathElement>(null);
  const tabRef = useRef<SVGRectElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const galaxyRef = useRef<ReturnType<typeof mountGalaxy> | null>(null);
  // tryb samej galaktyki (telefon): tekst i tarcza gasną, gwiazdy firm da się zbadać palcem
  const [solo, setSolo] = useState(false);
  const soloRef = useRef(false);
  soloRef.current = solo;
  const progress = useRef(0);
  const wake = useRef(() => {});

  useSceneProgress(sectionRef, 1, (p) => {
    progress.current = p;
    if (p <= 0.01) wake.current();
    // przewinięcie w dół wychodzi z trybu galaktyki: strona idzie dalej jak zwykle
    else if (soloRef.current) setSolo(false);
    sceneRef.current?.style.setProperty('--p', p.toFixed(4));
    innerRef.current?.classList.toggle('aktywny', p > 0.8);
  }, 1200);

  // galaktyka rysuje się sama w tle sceny, postęp sceny czyta z jej stylu (--p), a ograniczenie ruchu obsługuje u siebie
  useEffect(() => {
    const avoid = () => [soloRef.current ? backRef.current?.getBoundingClientRect() : undefined].filter((r) => r !== undefined);
    const galaxy = mountGalaxy(skyRef.current!, { firms: FIRMS, logo: (slug) => asset(`l/${slug}.webp`), photo: (file) => asset(`m31/${file}`), avoid });
    galaxyRef.current = galaxy;
    return () => galaxy.destroy();
  }, []);

  // po renderze: przycisk „Wróć” już stoi, więc galaktyka rozstawia gwiazdy z dala od niego
  useEffect(() => {
    galaxyRef.current?.setSolo(solo);
    if (solo) backRef.current?.focus({ preventScroll: true });
  }, [solo]);

  // stuknięcie w puste niebo pierwszego ekranu na telefonie (nie w tekst, tarczę, link ani przycisk) włącza tryb galaktyki
  const onSky = (e: MouseEvent) => {
    if (solo || progress.current > 0.01 || reducedMotion() || !matchMedia(PHONE).matches) return;
    if ((e.target as Element).closest('a, button, h1, .lead, .akcja, .przypis')) return;
    // poświata tarczy sięga prawie do krawędzi ekranu: liczy się tylko sama tarcza z pierścieniem
    const d = dialRef.current!.getBoundingClientRect();
    if (Math.hypot(e.clientX - d.left - d.width / 2, e.clientY - d.top - d.height / 2) < d.width / 2) return;
    setSolo(true);
  };

  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0;
    const tick = () => {
      // przy wlatywaniu w tarczę i dalej wskazówka stoi, a pętla staje (nie przerysowujemy powiększonej warstwy
      // i strona w spoczynku nie budzi się co klatkę); powrót sceny do zera budzi ją przez wake
      raf = progress.current > 0.01 ? 0 : requestAnimationFrame(tick);
      if (!raf) return;
      const th = ((Date.now() / 1000) % 60) * 6;
      arcRef.current?.setAttribute('d', ringArc(th));
      tabRef.current?.setAttribute('transform', ringTab(th));
      dialRef.current?.style.setProperty('--a', th.toFixed(2));
    };
    wake.current = () => (raf ||= requestAnimationFrame(tick));
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      wake.current = () => {};
    };
  }, []);

  return (
    <section className="wejscie stoper" ref={sectionRef}>
      <div className={solo ? 'scena gx-solo' : 'scena'} ref={sceneRef} onClick={onSky}>
        <div className="tlo" ref={skyRef} />
        <div className="uklad">
          {/* bez reklamy też ma być jasne: co to jest, dla kogo i ile kosztuje; nadtytuł widać tylko na szerokim ekranie */}
          <div className="tresc">
            <p className="nadtytul">System rezerwacji dla salonów beauty</p>
            <h1>
              Pół roku Timelly <span className="zero">za&nbsp;0&nbsp;zł<sup>*</sup></span>
            </h1>
            {/* zdanie o terminie tylko na szerokim ekranie (.szeroki): na telefonie brakuje miejsca, a czas do końca pokazuje tarcza */}
            <p className="lead">
              Rezerwacje, kalendarz i&nbsp;SMS-&#8288;y jak w&nbsp;każdym systemie.{' '}
              <b>Do&nbsp;tego przyjedziemy do salonu, przeniesiemy dane i&nbsp;dołożymy to, o&nbsp;co poprosicie.</b>{' '}
              <span className="szeroki">Umówcie spotkanie do&nbsp;31&nbsp;grudnia, a&nbsp;pierwsze pół roku od startu macie za darmo. </span>
              Potem 50&nbsp;zł miesięcznie za cały salon.
            </p>
            <div className="akcja">
              <a className="btn cta" href="#termin">
                Odbierz pół roku za 0 zł
              </a>
              {/* klienci salonów szukali, jak wejść do apki: obok oferty, ale jako przycisk drugiego rzędu */}
              <a className="btn obrys" href="#aplikacja">
                Otwórz aplikację
              </a>
              <p className="zadzwon">
                albo zadzwoń: <a href={`tel:${CONTACT_PHONE}`}>{PHONE_SHOWN}</a>
              </p>
            </div>
            <p className="przypis">* Promocja obejmuje jedynie salony beauty.</p>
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
          {/* pisanka: ledwo widoczne zaproszenie do zbadania galaktyki (tylko telefon; na komputerze uczy legenda przy myszy) */}
          <button type="button" className="zbadaj" onClick={() => setSolo(true)} aria-label={`Zbadaj galaktykę: ${FIRMS.length} firmy w Timelly`}>
            <span>✦</span> {FIRMS.length} / ZBADAJ
          </button>
        </div>
        <div className="srodek" ref={innerRef}>
          <h2>
            Wystarczy nam
            <br />
            nawet 10 minut.
          </h2>
          <p>
            Tyle starczy, żeby pokazać całe Timelly. Wpadnę do Waszego salonu choćby między dwiema wizytami i odpowiem na
            pytania. Zapiszę też, czego Wam brakuje. <span className="podpis">Stasiek, twórca Timelly</span>
          </p>
          <a className="btn ciemny" href="#termin">
            Wybierz termin
          </a>
        </div>
        {solo ? (
          <button type="button" className="gx-wroc" ref={backRef} onClick={() => setSolo(false)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
            Wróć do strony
          </button>
        ) : null}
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
