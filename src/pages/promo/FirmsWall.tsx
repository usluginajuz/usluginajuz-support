import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { FIRMS, PHOTOS } from './firms';
import { mountDawn } from './galaktyka/galaktyka.js';
import { asset, Countdown, reducedMotion, stopsOn, useSceneProgress } from './shared';

// na ścianie tylko salony beauty (galaktyka na pierwszym ekranie dalej pokazuje wszystkie firmy z firms.ts)
const BEAUTY = ['Barber', 'Fryzjer', 'Solarium', 'Studio urody', 'Podologia'];
const SALONS = FIRMS.filter((f) => BEAUTY.includes(f.kind));
const firmOfPhoto = (photo: string) => photo.replace(/-\d+$/, '');
const SALON_PHOTOS = PHOTOS.filter((p) => SALONS.some((f) => f.slug === firmOfPhoto(p)));
const nameOf = (slug: string) => SALONS.find((f) => f.slug === slug)?.name ?? '';
// osobne kafelki z logo dostają salony bez zdjęć; te ze zdjęciami mają logo w podpisie zdjęcia
const LOGO_FIRMS = SALONS.filter((f) => !SALON_PHOTOS.some((p) => firmOfPhoto(p) === f.slug));

// 5 kolumn po 8 kafelków na przemian zdjęcie / logo. Kolumna c bierze kolejne zdjęcia od 4c i kolejne loga od c: w kolumnie
// nic się nie powtarza (4 z 15 zdjęć, 4 z 5 log), obok w tym samym wierszu też nie, a przy 4–5 kolumnach na ścianie są
// wszystkie zdjęcia (na telefonie, przy 3 kolumnach, 12 z 15)
type TileData = { photo: string } | { logo: (typeof FIRMS)[number] };
const COLUMNS: TileData[][] = Array.from({ length: 5 }, (_, c) =>
  Array.from({ length: 8 }, (_, j) =>
    j % 2
      ? { logo: LOGO_FIRMS[(c + (j - 1) / 2) % LOGO_FIRMS.length] }
      : { photo: SALON_PHOTOS[(4 * c + j / 2) % SALON_PHOTOS.length] },
  ),
);

function Tile({ tile }: { tile: TileData }) {
  if ('photo' in tile) {
    const slug = firmOfPhoto(tile.photo);
    return (
      <div className="kafel foto">
        <img src={asset(`f/${tile.photo}.webp`)} alt="" width={600} height={800} loading="lazy" />
        <span className="znak">
          <img src={asset(`l/${slug}.webp`)} alt="" width={160} height={160} loading="lazy" />
          {nameOf(slug)}
        </span>
      </div>
    );
  }
  return (
    <div className="kafel logo">
      <img src={asset(`l/${tile.logo.slug}.webp`)} alt="" width={160} height={160} loading="lazy" />
      <b>{tile.logo.name}</b>
    </div>
  );
}

/**
 * Ściana salonów beauty, które już są w Timelly, z wolnym miejscem „Twój salon”. Strona staje na ścianie (bramka w
 * useSceneStops, atrybut data-bramka), kafelek sam rośnie na cały ekran jak okno na galaktykę spod stopera i pojawia się
 * „Tu jest miejsce na Twój salon.”; gdy zakryje ekran, galaktyka różowieje (świt, mountDawn w galaktyka.js) i zapala się
 * „obiekt 23”, wolne miejsce w galaktyce firm. Potem rachunek wjeżdża na to jak karta. Raz powiększony zostaje.
 */
export default function FirmsWall() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const dawn = useRef<ReturnType<typeof mountDawn> | null>(null);
  const core = useRef<[number, number]>([0, 0]); // jądro galaktyki: środek kafelka
  const maxScale = useRef(1);
  const played = useRef(false);

  useEffect(() => {
    const scene = sceneRef.current;
    const text = textRef.current;
    if (!scene || !text) return;
    const measure = () => {
      const W = scene.clientWidth;
      const H = scene.clientHeight;
      let w = Math.min(230, W * 0.16);
      let cx = W * 0.72;
      let cy = H * 0.48;
      // telefon (ten sam próg co w promo.css): tekst zajmuje dół ekranu, więc kafelek dostaje miejsce między paskiem a tekstem
      const phone = matchMedia('(max-width: 700px)').matches;
      if (phone) {
        const top = (document.querySelector<HTMLElement>('.promo .pasek')?.offsetHeight ?? 56) + 16;
        const bottom = text.offsetTop - 16;
        w = Math.min(150, W * 0.38, ((bottom - top) * 3) / 4);
        cx = W / 2;
        cy = (top + bottom) / 2;
      }
      scene.style.setProperty('--mw', `${w}px`);
      scene.style.setProperty('--mx', `${cx}px`);
      scene.style.setProperty('--my', `${cy}px`);
      // galaktyka w kafelku ma wymiary sceny (promo.css, .kosmos), jądro na środku kafelka
      scene.style.setProperty('--sw', `${W}px`);
      scene.style.setProperty('--sh', `${H}px`);
      core.current = [cx, cy];
      dawn.current?.layout();
      // skala, przy której kafelek zakrywa cały ekran, licząc od swojego środka (2 = od środka do krawędzi, reszta to zapas:
      // przy 4 kafelek zakrywa ekran przy ~0,7 postępu, zanim wejdzie napis)
      maxScale.current = 4 * Math.max(Math.max(cx, W - cx) / w, Math.max(cy, H - cy) / ((w * 4) / 3));
      // najniższe telefony (375×548): kafelek węższy niż 120 px, wciśnięty między pasek a tekst, ledwo mieści napis
      // „Twój salon” (ok. 91 px), więc go nie ma; na komputerze 701–749 px (112–120 px) stoi obok tekstu i zostaje
      scene.classList.toggle('bez-miejsca', phone && w < 120);
      // bez kafelka nie ma czego grać: bramka znika (także w trakcie, po obrocie telefonu — strona od razu rusza)
      if (phone && w < 120) sectionRef.current?.removeAttribute('data-bramka');
    };
    const ro = new ResizeObserver(measure);
    ro.observe(text);
    addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      removeEventListener('resize', measure);
    };
  }, []);

  // r: o ile ekranów sekcja minęła górę okna. Strona minęła ścianę bez bramki (kotwica, powrót od dołu, przeglądarka bez
  // przystanków): od razu powiększony. Na najniższych telefonach kafelka nie ma, więc i sceny
  const shape = useCallback((r: number) => {
    if (sceneRef.current?.classList.contains('bez-miejsca')) return 0;
    if (r > 0.6 || (!stopsOn() && r > -0.01)) {
      played.current = true;
      sectionRef.current?.removeAttribute('data-bramka');
    }
    return played.current ? 1 : 0;
  }, []);
  const replay = useSceneProgress(
    sectionRef,
    shape,
    (p) => {
      sceneRef.current?.style.setProperty('--p', p.toFixed(4));
      slotRef.current?.style.setProperty('--s', (1 + (maxScale.current - 1) * p ** 2.4).toFixed(3));
      innerRef.current?.classList.toggle('aktywny', p > 0.8);
      innerRef.current?.toggleAttribute('inert', p <= 0.8); // niewidoczny przycisk nie łapie fokusu (Tab)
      if (p > 0) dawn.current?.prime();
      if (p === 1) {
        sectionRef.current?.removeAttribute('data-bramka'); // zagrane: strona jedzie dalej
        sceneRef.current?.classList.add('swit');
        dawn.current?.play();
      }
    },
    1200,
  );
  // galaktyka w kafelku: bez ruchu kafelka i napisu nie ma (promo.css), więc i jej
  useEffect(() => {
    if (reducedMotion()) return;
    // napis „Tu jest miejsce…” w układzie sceny (host galaktyki leży w kafelku, ale w wymiarach i miejscu sceny)
    const avoid = () => {
      const s = sceneRef.current?.getBoundingClientRect();
      const rs = [...(innerRef.current?.children ?? [])].map((c) => c.getBoundingClientRect());
      if (!s || !rs.length) return null;
      return {
        x0: Math.min(...rs.map((r) => r.left)) - s.left,
        x1: Math.max(...rs.map((r) => r.right)) - s.left,
        y0: Math.min(...rs.map((r) => r.top)) - s.top,
        y1: Math.max(...rs.map((r) => r.bottom)) - s.top,
      };
    };
    const d = mountDawn(skyRef.current!, { photo: (file) => asset(`m31/${file}`), center: () => core.current, avoid });
    dawn.current = d;
    return () => {
      d.destroy();
      dawn.current = null;
    };
  }, []);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !stopsOn() || sceneRef.current?.classList.contains('bez-miejsca')) return;
    section.setAttribute('data-bramka', '');
    const play = () => {
      played.current = true;
      replay();
    };
    section.addEventListener('bramka', play);
    return () => {
      section.removeEventListener('bramka', play);
      section.removeAttribute('data-bramka');
    };
  }, [replay]);

  return (
    <section className="wejscie sasiedzi" ref={sectionRef}>
      <div className="scena" ref={sceneRef}>
        <div className="sciana" aria-hidden="true">
          {COLUMNS.map((col, c) => (
            <div className="kolumna" key={c} style={{ '--t': `${80 + c * 13}s`, marginTop: `${c % 2 ? -9 : -2}%` } as CSSProperties}>
              {[0, 1].map((copy) => col.map((tile, j) => <Tile key={`${copy}-${j}`} tile={tile} />))}
            </div>
          ))}
        </div>
        <div className="cien" />
        <div className="mrok" />
        <div className="tekst" ref={textRef}>
          <h2>Oni już są w&nbsp;Timelly.</h2>
          <p>
            Barberzy, fryzjerzy, studio urody, podologia i&nbsp;solarium z&nbsp;Białegostoku i&nbsp;okolic. Timelly powstało
            tutaj, w&nbsp;naszym mieście.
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
        <div className="miejsce" ref={slotRef}>
          <div className="kosmos" ref={skyRef} aria-hidden="true" />
          <span className="plus">+</span>
          <b>Twój salon</b>
        </div>
        <div className="srodek" ref={innerRef}>
          {/* jak gwiazda 23 z finału niespodzianki za stoperem: kolejny numer po firmach w galaktyce, też prowadzi do terminu */}
          <a className="obiekt" href="#termin" aria-label={`Obiekt ${FIRMS.length + 1}, wolne miejsce. Wybierz termin spotkania`}>
            <i />
            OBIEKT {FIRMS.length + 1} · WOLNE MIEJSCE
          </a>
          <h2>Tu jest miejsce na Twój salon.</h2>
          <p>
            Umówcie spotkanie do 31 grudnia: pół roku za 0 zł od startu systemu, potem 50 zł miesięcznie za cały salon.
            Przyjadę, pokażę wszystko w 10 minut i przeniosę Wasze dane.
          </p>
          <a className="btn" href="#termin">
            Wybierz termin
          </a>
        </div>
      </div>
    </section>
  );
}
