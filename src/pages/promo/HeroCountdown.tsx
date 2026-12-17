import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { CONTACT_PHONE } from '../../lib/constants';
import { FIRMS } from './firms';
import { mountGalaxy } from './galaktyka/galaktyka.js';
import { asset, Countdown, PHONE_SHOWN, reducedMotion, ringArc, ringTab, splitLeft, useSceneProgress, useSecondsLeft } from './shared';
import './galaktyka/galaktyka.css';

// ten sam próg co układ telefonu w promo.css i galaktyce
const PHONE = '(max-width: 820px)';
// od tego postępu sceny pierścień stopera już zgasł za ekranem (promo.css, --zgas w .stoper .zegar)
const RING_GONE = 0.55;
// salony beauty: ich gwiazdy składają się za „Oni już są w Timelly” w pas Timelly (galaktyka.js, pas())
const BEAUTY = ['Barber', 'Fryzjer', 'Solarium', 'Studio urody', 'Podologia'];
const SALONS = FIRMS.flatMap((f, i) => (BEAUTY.includes(f.kind) ? [i] : []));
// tempo sceny (useSceneProgress, ms na cały postęp 0..1): przejście ~1,2 s, a „Oni już są w Timelly” w przód ~3 s, bo gra
// po kolei planetę, kamerę z gwiazdami, linie, czubek i podpis (promo.css, --p2); cofanie zawsze szybkie
const PACE = (r: number, dir: number) => (dir > 0 && r > 1 / 3 - 1e-3 && r < 2 / 3 ? 9000 : 3600);

// napis aktywny (klikalny, w kolejności klawisza Tab) tylko na swoim ekranie; niewidoczne są inert
const layer = (ref: RefObject<HTMLElement | null>, on: boolean) => {
  const el = ref.current;
  if (!el) return;
  el.classList.toggle('aktywny', on);
  el.inert = !on;
};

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
 * Cztery ekrany jednej sceny, jak strony (useSceneStops(3) w Promo.tsx), na jednej galaktyce z gwiazdami firm, które już są
 * w Timelly (galaktyka/galaktyka.js); gwiazdy mrugają na każdym ekranie.
 * 1. Logo Timelly jako stoper odlicza czas do końca roku, klawisz chodzi jak sekundnik.
 * 2. „Wystarczy nam nawet 10 minut”: znak rośnie i pierścień przelatuje za ekran, biała tarcza maleje w gwiazdę, która
 *    odpływa na księżyc, a z dolnego ramienia pasa galaktyki wychodzi planeta z napisem (promo.css, .tarcza, .gwiazda, .planeta).
 * 3. „Oni już są w Timelly”: planeta wraca do pasa, gwiazdy salonów składają się w pas Timelly z pustym miejscem, w którym
 *    staje księżyc: to gwiazda 23.
 * 4. „Tu jest miejsce na Twój salon”: kamera dojeżdża do niej (kropka „OBIEKT 23”), galaktyka różowieje (świt).
 */
export default function HeroCountdown() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<SVGPathElement>(null);
  const tabRef = useRef<SVGRectElement>(null);
  const ukladRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const s3Ref = useRef<HTMLDivElement>(null);
  const s4Ref = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const galaxyRef = useRef<ReturnType<typeof mountGalaxy> | null>(null);
  // tryb samej galaktyki (telefon): tekst i tarcza gasną, gwiazdy firm da się zbadać palcem
  const [solo, setSolo] = useState(false);
  const soloRef = useRef(false);
  soloRef.current = solo;
  const progress = useRef(0);
  const wake = useRef(() => {});

  // postęp całej sceny (0..1 na trzy przejścia) dzieli się na trzy: --p, --p2, --p3 (tempo: PACE)
  useSceneProgress(sectionRef, 3, (r) => {
    const p = Math.min(1, 3 * r);
    const p2 = Math.min(1, Math.max(0, 3 * r - 1));
    const p3 = Math.max(0, 3 * r - 2);
    progress.current = p;
    if (p < RING_GONE) wake.current();
    // przewinięcie w dół wychodzi z trybu galaktyki: strona idzie dalej jak zwykle
    if (p > 0.01 && soloRef.current) setSolo(false);
    // świt ekranu 4 maluje się kawałkami, gdy strona rusza do „Oni już są”
    if (p2 > 0) galaxyRef.current?.prime();
    const style = sceneRef.current?.style;
    style?.setProperty('--p', p.toFixed(4));
    style?.setProperty('--p2', p2.toFixed(4));
    style?.setProperty('--p3', p3.toFixed(4));
    if (ukladRef.current) ukladRef.current.inert = p > 0.25;
    layer(innerRef, p > 0.8 && p2 < 0.2);
    layer(s3Ref, p2 > 0.65 && p3 < 0.2);
    layer(s4Ref, p3 > 0.8);
  }, PACE);

  // galaktyka rysuje się sama w tle sceny, postęp sceny czyta z jej stylu (--p), a ograniczenie ruchu obsługuje u siebie
  useEffect(() => {
    const avoid = () => [soloRef.current ? backRef.current?.getBoundingClientRect() : undefined].filter((r) => r !== undefined);
    const galaxy = mountGalaxy(skyRef.current!, { firms: FIRMS, salons: SALONS, logo: (slug) => asset(`l/${slug}.webp`), photo: (file) => asset(`m31/${file}`), avoid });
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
    let th = -1; // kąt klawisza na tarczy
    // pościg: po powrocie do karty przeglądarki klawisz nie przeskakuje na bieżącą sekundę, tylko dobiega do niej w przód,
    // z miękkim ruszeniem i hamowaniem
    let chase: { from: number; t0: number; ms: number } | null = null;
    const tick = (t: number) => {
      // klawisz chodzi, dopóki pierścień widać (także gdy rośnie i odlatuje, i gdy wraca), więc po powrocie na górę nie
      // musi niczego doganiać (nagranie 17.12: pościg po każdym powrocie szarpał). Za „10 minut” pętla staje (strona
      // w spoczynku nie budzi się co klatkę); powrót sceny budzi ją przez wake
      raf = progress.current >= RING_GONE ? 0 : requestAnimationFrame(tick);
      if (!raf) return;
      const now = ((Date.now() / 1000) % 60) * 6;
      const ahead = (now - th + 360) % 360;
      // pierścień powiększony za ekran: klawisz staje od razu na swoim miejscu, zanim pierścień wróci
      if (progress.current > 0.3) {
        chase = null;
        th = now;
      } else if (chase) {
        const k = Math.min(1, (t - chase.t0) / chase.ms);
        const e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
        th = (chase.from + e * ((now - chase.from + 360) % 360)) % 360;
        if (k === 1) chase = null;
      } else if (th >= 0 && ahead > 2 && ahead < 358) chase = { from: th, t0: t, ms: 500 + ahead * 2.5 };
      else th = now;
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
        <i className="planeta" aria-hidden="true" />
        <i className="gwiazda" aria-hidden="true">
          <b data-n={FIRMS.length + 1} />
        </i>
        <div className="uklad" ref={ukladRef}>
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
          {/* pisanka: ledwo widoczne zaproszenie do zbadania galaktyki (tylko telefon; na komputerze uczy kafelek odkryć w rogu) */}
          <button type="button" className="zbadaj" onClick={() => setSolo(true)} aria-label={`Zbadaj galaktykę: ${FIRMS.length} firmy w Timelly`}>
            <span>✦</span> {FIRMS.length} / ZBADAJ
          </button>
        </div>
        <div className="srodek s2" ref={innerRef}>
          <h2>
            Wystarczy nam
            <br />
            nawet 10 minut.
          </h2>
          <p>
            Tyle starczy, żeby pokazać całe Timelly. Wpadnę do Waszego salonu choćby między dwiema wizytami i odpowiem na
            pytania. Zapiszę też, czego Wam brakuje.
          </p>
          <p className="podpis">
            <span className="reka">Stasiek</span>
            <small>twórca Timelly</small>
          </p>
          <a className="btn" href="#termin">
            Wybierz termin
          </a>
        </div>
        <div className="srodek s3" ref={s3Ref}>
          {/* loga salonów płyną nad napisem (komputer); lista podwójna, żeby pętla nie miała szwu */}
          <div className="loga" aria-hidden="true">
            {[0, 4].map((shift) => {
              const order = [...SALONS.slice(shift), ...SALONS.slice(0, shift)];
              return (
                <div className="tor" key={shift}>
                  {[...order, ...order].map((i, k) => (
                    <img
                      key={k}
                      className={k < order.length ? undefined : 'kopia'}
                      src={asset(`l/${FIRMS[i].slug}.webp`)}
                      alt=""
                      width={160}
                      height={160}
                      decoding="async"
                    />
                  ))}
                </div>
              );
            })}
          </div>
          <h2>Oni już są w&nbsp;Timelly.</h2>
          <p>
            Barberzy, fryzjerzy, studia urody, podologia, solarium, restauracje i&nbsp;kluby bilardowe z&nbsp;Białegostoku
            i&nbsp;okolic. Timelly powstało tutaj, w&nbsp;naszym mieście.
          </p>
          <div className="rzad">
            <a className="btn" href="#termin">
              Dołącz do nich
            </a>
            <span className="chip">
              Promocja kończy się za <Countdown />
            </span>
          </div>
        </div>
        <div className="srodek s4" ref={s4Ref}>
          {/* gwiazda 23 z pasa Timelly: kolejny numer po firmach w galaktyce, też prowadzi do terminu */}
          <a className="obiekt" href="#termin" aria-label={`Obiekt ${FIRMS.length + 1}, wolne miejsce. Wybierz termin spotkania`}>
            <i />
            OBIEKT {FIRMS.length + 1} · WOLNE MIEJSCE
          </a>
          <h2>Tu jest miejsce na Twój salon.</h2>
          <p>
            Dołączcie do firm, które już nam zaufały. Umówcie spotkanie do 31 grudnia: pół roku za 0 zł od startu systemu,
            potem 50 zł miesięcznie za cały salon. Przyjadę, pokażę wszystko w 10 minut i przeniosę Wasze dane.
          </p>
          <a className="btn" href="#termin">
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
