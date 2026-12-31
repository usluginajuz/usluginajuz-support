import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react';
import { CONTACT_PHONE } from '../../lib/constants';
import { FIRMS } from './firms';
import { mountGalaxy } from './galaktyka/galaktyka.js';
import { asset, Countdown, PHONE_SHOWN, PROMO_ACTIVE, reducedMotion, ringArc, ringTab, splitLeft, stopsOn, useSceneProgress, useSecondsLeft } from './shared';
import './galaktyka/galaktyka.css';

// ten sam próg co układ telefonu w promo.css i galaktyce
const PHONE = '(max-width: 820px)';
// od tego postępu sceny pierścień stopera już zgasł za ekranem (promo.css, --zgas w .stoper .zegar)
const RING_GONE = 0.55;
// salony beauty: ich gwiazdy składają się za „Oni już są w Timelly” w pas Timelly (galaktyka.js, pas())
const BEAUTY = ['Barber', 'Fryzjer', 'Solarium', 'Studio urody', 'Podologia'];
const SALONS = FIRMS.flatMap((f, i) => (BEAUTY.includes(f.kind) ? [i] : []));
// Przeskok (odmiana D): cel dalej niż sąsiedni etap (1 → 3, 4 → 1) albo przewija sama przeglądarka (Home, logo) nie gra etapów
// pośrednich (planeta wpadała i wypadała w przyspieszeniu): scena gaśnie pod zasłoną (.zaslona w promo.css), pod nią staje od
// razu w celu i zapala się już na nowym ekranie. Cała zasłona JUMP ms (szybsze przewinięcie: do 1,6× krócej), połowa na gaśnięcie
const JUMP = 800;
// „prawie na ekranie” liczy się jak na nim: dograne w 3/4 przejście do sąsiada i dalej do następnego gra zwykle, nie przeskokiem
const NEAR = 0.25;
let shown = NaN; // etap na scenie (postęp 0..1 jak STAGE); NaN do pierwszej klatki: po odświeżeniu scena staje w celu bez zasłony
let held = -1; // postęp trzymany pod gasnącą zasłoną; -1 bez przeskoku
let land = false; // zasłona zgasła: scena skacze do celu w jednej klatce (PACE)
let scene: HTMLElement | null = null;
let poke = () => {};
const veil = (on: boolean, ms: number) => {
  scene?.style.setProperty('--zt', `${Math.round(ms)}ms`);
  scene?.classList.toggle('przeskok', on);
};
const jump = (k: number) => {
  held = shown;
  const ms = JUMP / Math.min(1.6, k);
  veil(true, ms * 0.45);
  setTimeout(() => {
    held = -1;
    land = true;
    poke();
    // dwie klatki: pętla sceny dojeżdża do celu w pierwszej, galaktyka rysuje go w drugiej
    requestAnimationFrame(() => requestAnimationFrame(() => {
      land = false;
      veil(false, ms * 0.55);
    }));
  }, ms * 0.45);
};

// Prędkość przewijania (px/s z ostatnich 200 ms) → mnożnik tempa 1–4: dzisiejsze tempo to najwolniejsze, mocne machnięcie gra
// do 4× szybciej. boost trzyma największy mnożnik od początku przejścia, więc w trakcie nie zwalnia, gdy palec już puścił
let marks: [number, number][] = [];
let boost = 1;
const speed = () => {
  const t = performance.now();
  marks = [...marks.filter(([m]) => t - m < 200), [t, scrollY]];
  const [t0, y0] = marks[0];
  const v = t - t0 < 30 ? 0 : (Math.abs(scrollY - y0) / (t - t0)) * 1000;
  return Math.min(4, Math.max(1, v / 1000));
};

// tempo sceny (useSceneProgress, ms na cały postęp 0..1): przejście ~1,2 s, a „Oni już są w Timelly” w przód ~2 s, bo gra
// po kolei planetę, kamerę z gwiazdami, linie, czubek i podpis (promo.css, --p2). Szybsze przewijanie dzieli tempo przez boost,
// poza pierwszym przejściem stoper → „10 minut”, które rusza samo w swoim tempie
const PACE = (r: number, d: number) => {
  if (land) return 1;
  const ms = d > 0 && r > 1 / 3 - 1e-3 && r < 2 / 3 ? 5400 : 3600;
  return Math.max(r, r + d) > 1 / 3 + 1e-3 ? ms / boost : ms;
};

// Etapy (stoper, „10 minut”, „Oni już są”, „Twój salon”) co STEP wysokości sceny przewinięcia (.stoper w promo.css: 80svh na
// etap). Przewinięcie o ENTER za początek odcinka przełącza etap, a przejście dogrywa się samo na zegarze (PACE), niezależnie od
// siły przewijania: strona nie staje i nie czeka. Cofnięcie wraca etap dopiero BACK przed progiem, żeby drgnięcie na progu nie
// grało przejścia tam i z powrotem. Pierwszy próg jest blisko góry: małe przewinięcie otwiera „10 minut” jak okno Enklawy
const STEP = 0.8;
const ENTER = 0.08;
const BACK = 0.05;
let stage = 0;
const STAGE = (r: number, user: boolean) => {
  while (stage < 3 && r > stage * STEP + ENTER) stage++;
  while (stage > 0 && r < (stage - 1) * STEP + ENTER - BACK) stage--;
  const k = speed();
  if (held >= 0) return held;
  const gap = Math.abs(stage - 3 * shown);
  if (!land && stopsOn() && gap > (user ? 1 + NEAR : 1e-3)) {
    jump(k);
    return held;
  }
  boost = gap < 1e-3 ? 1 : Math.max(boost, k);
  return stage / 3;
};

// podpis Staśka pod „10 minut”: kreski pióra w kolejności pisania [ścieżka, opóźnienie ms, czas ms]; czas proporcjonalny do
// długości kreski, między kreskami oderwanie pióra. Rysuje go promo.css (.podpis .reka), gdy ekran wjeżdża
const PODPIS: [string, number, number][] = [
  ['M83.5 92.4C94.3 79.2 117.3 65.1 141.3 60.4C159 57.3 161.2 66.7 143.6 69.8C123.6 72.9 100.4 69.8 102.7 79.2C104.6 90.1 140.9 97.9 135.5 118.2C129.6 140 95.9 149.4 68.6 143.9C48 140 48.9 127.5 64.2 124.4', 0, 396],
  ['M133.7 133.8C148.2 124.4 164.4 108.8 176.6 90.1C166.8 108.8 156.5 129.1 156.8 136.9C157.6 143.1 170 141.6 181.7 133.8C191 126 203.1 116.6 205.5 116.6C197.7 111.9 183 119.7 181.5 132.2C180.4 143.1 193.8 140 202.5 127.5C204.2 121.3 205.5 116.6 207.9 116.6C203.4 124.4 197.6 136.9 204 140C210.8 141.6 220.1 133.8 226.5 127.5C232.7 118.2 240.7 110.4 245.5 110.4C251.1 116.6 250.1 129.1 240.8 136.9C234.4 143.1 222.8 141.6 221.6 136.9C230.4 140 243.7 135.3 252.5 129.1C259 122.8 262.7 118.2 265.5 116.6C261 124.4 253.3 135.3 259.2 140C266 141.6 274.9 135.3 280.9 130.6C290.9 129.1 301.8 124.4 301.1 118.2C300.3 111.9 285.5 113.5 280.6 122.8C275.3 133.8 280.4 141.6 292.8 140C302.8 138.4 312.5 129.1 323.5 115C334.9 99.4 344.3 82.3 338.7 76C333.2 69.8 323.5 79.2 319.7 93.2C315.6 108.8 308.1 127.5 302.4 140C310.1 129.1 321.8 121.3 334.2 119.7C346.7 118.2 346.5 127.5 334.1 129.1C324.1 130.6 314.9 129.1 315.3 127.5C321.3 132.2 326 141.6 340.4 141.6C359.6 141.6 373.1 144.7 374.3 149.4C375 155.6 331 158.7 271.4 157.2C223.8 155.6 175.8 155.6 148.6 158.7', 536, 1397],
  ['M161.4 106.5C172.6 104.9 186.1 103.7 199.5 103', 2053, 90],
  ['M271.2 102.8C273.2 101.6 275.4 100.6 277.4 100.2', 2243, 90],
];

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
  const [big, word, small] = PROMO_ACTIVE ? [days, daysWord, clock] : ['10', 'minut', 'u Was'];
  return (
    <div className="licznik">
      <b>{big}</b>
      <i>{word}</i>
      <span>{small}</span>
    </div>
  );
}

/**
 * Cztery ekrany jednej sceny (etapy STAGE), na jednej galaktyce z gwiazdami firm, które już są
 * w Timelly (galaktyka/galaktyka.js); gwiazdy mrugają na każdym ekranie.
 * 1. Logo Timelly jako stoper odlicza czas do końca roku (po promocji „10 minut” na tarczy), klawisz chodzi jak sekundnik.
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

  // postęp całej sceny (0..1 na trzy przejścia, etapy: STAGE) dzieli się na trzy: --p, --p2, --p3 (tempo: PACE)
  poke = useSceneProgress(sectionRef, STAGE, (r) => {
    shown = r;
    const p = Math.min(1, 3 * r);
    const p2 = Math.min(1, Math.max(0, 3 * r - 1));
    const p3 = Math.max(0, 3 * r - 2);
    progress.current = p;
    if (p < RING_GONE) wake.current();
    // przewinięcie w dół wychodzi z trybu galaktyki: strona idzie dalej jak zwykle
    if (p > 0.01 && soloRef.current) setSolo(false);
    const style = sceneRef.current?.style;
    style?.setProperty('--p', p.toFixed(4));
    style?.setProperty('--p2', p2.toFixed(4));
    style?.setProperty('--p3', p3.toFixed(4));
    if (ukladRef.current) ukladRef.current.inert = p > 0.25;
    // podpis Staśka rysuje się raz na wizytę: po pierwszym zejściu z „10 minut” stoi już podpisany (promo.css, .podpisany)
    if (!(p > 0.8 && p2 < 0.2) && innerRef.current?.classList.contains('aktywny')) innerRef.current.classList.add('podpisany');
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
      <div className={solo ? 'scena gx-solo' : 'scena'} ref={(el) => { sceneRef.current = scene = el; }} onClick={onSky}>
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
              {PROMO_ACTIVE ? (
                <>
                  Pół roku Timelly <span className="zero">za&nbsp;0&nbsp;zł<sup>*</sup></span>
                </>
              ) : (
                <>
                  Cały salon <span className="zero">za&nbsp;50&nbsp;zł</span>
                </>
              )}
            </h1>
            {/* zdanie o terminie tylko na szerokim ekranie (.szeroki): na telefonie brakuje miejsca, a czas do końca pokazuje tarcza */}
            <p className="lead">
              Rezerwacje, kalendarz i&nbsp;SMS-&#8288;y jak w&nbsp;każdym systemie.{' '}
              <b>Do&nbsp;tego przyjedziemy do salonu, przeniesiemy dane i&nbsp;dołożymy to, o&nbsp;co poprosicie.</b>{' '}
              {PROMO_ACTIVE ? (
                <>
                  <span className="szeroki">Umówcie spotkanie do&nbsp;31&nbsp;grudnia, a&nbsp;pierwsze pół roku od startu macie za darmo. </span>
                  Potem 50&nbsp;zł miesięcznie za cały salon.
                </>
              ) : (
                <>50&nbsp;zł miesięcznie, bez względu na liczbę osób.</>
              )}
            </p>
            <div className="akcja">
              <a className="btn cta" href="#termin">
                {PROMO_ACTIVE ? 'Odbierz pół roku za 0 zł' : 'Umów spotkanie'}
              </a>
              {/* klienci salonów szukali, jak wejść do apki: obok oferty, ale jako przycisk drugiego rzędu */}
              <a className="btn obrys" href="#aplikacja">
                Otwórz aplikację
              </a>
              <p className="zadzwon">
                albo zadzwoń: <a href={`tel:${CONTACT_PHONE}`}>{PHONE_SHOWN}</a>
              </p>
            </div>
            {PROMO_ACTIVE && <p className="przypis">* Promocja obejmuje jedynie salony beauty.</p>}
          </div>
          <div
            className="zegar"
            ref={dialRef}
            role={PROMO_ACTIVE ? 'timer' : 'img'}
            aria-label={PROMO_ACTIVE ? 'Czas do końca promocji' : 'Pokaz Timelly trwa 10 minut'}
          >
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
            <svg className="reka" viewBox="48 55 331 108" strokeWidth={3.6} role="img" aria-label="Stasiek">
              {PODPIS.map(([d, delay, t]) => (
                <path key={delay} d={d} pathLength={1} style={{ '--d': `${delay}ms`, '--t': `${t}ms` } as CSSProperties} />
              ))}
            </svg>
            <small>twórca Timelly</small>
          </p>
          <a className="btn" href="#termin">
            Wybierz termin
          </a>
        </div>
        <div className="srodek s3" ref={s3Ref}>
          {/* loga wszystkich firm krążą po pochylonej orbicie nad napisem: każda karta ma ten sam ruch, przesunięty o swoje miejsce (--i) */}
          <div className="loga" aria-hidden="true">
            <div className="orbita" style={{ '--n': FIRMS.length } as CSSProperties}>
              {FIRMS.map((f, i) => (
                <img
                  key={f.slug}
                  src={asset(`l/${f.slug}.webp`)}
                  style={{ '--i': i } as CSSProperties}
                  alt=""
                  width={160}
                  height={160}
                  decoding="async"
                />
              ))}
            </div>
          </div>
          <h2>Oni już są w&nbsp;Timelly.</h2>
          <p>
            Barberzy, fryzjerzy, studia urody, podologia, solarium, restauracje i&nbsp;kluby bilardowe z&nbsp;Białegostoku
            i&nbsp;okolic.
          </p>
          <div className="rzad">
            <a className="btn" href="#termin">
              Dołącz do nich
            </a>
            {PROMO_ACTIVE && (
              <span className="chip">
                Promocja kończy się za <Countdown />
              </span>
            )}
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
            Dołączcie do firm, które już nam zaufały. Przyjadę, pokażę wszystko na miejscu i&nbsp;przeniosę Wasze dane.
          </p>
          <a className="btn" href="#termin">
            Wybierz termin
          </a>
          {/* pas logo na dole: lista podwójna, przesunięcie o połowę wraca do początku bez szwu */}
          <div className="pas-log" aria-hidden="true">
            <div className="tasma">
              {[...FIRMS, ...FIRMS].map((f, k) => (
                <img
                  key={k}
                  className={k < FIRMS.length ? undefined : 'kopia'}
                  src={asset(`l/${f.slug}.webp`)}
                  alt=""
                  width={160}
                  height={160}
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </div>
          </div>
        </div>
        {solo ? (
          <button type="button" className="gx-wroc" ref={backRef} onClick={() => setSolo(false)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
            Wróć do strony
          </button>
        ) : null}
        {/* zasłona przeskoku kilku etapów (jump) */}
        <i className="zaslona" aria-hidden="true" />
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
