import { useEffect, useRef, type CSSProperties } from 'react';
import { FIRMS, PHOTOS } from './firms';
import { asset, Countdown } from './shared';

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

/** Ściana salonów beauty, które już są w Timelly, z wolnym miejscem „Twój salon”; stoi, a rachunek wjeżdża na nią jak karta. */
export default function FirmsWall() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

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
      // najniższe telefony (375×548): kafelek węższy niż 120 px, wciśnięty między pasek a tekst, ledwo mieści napis
      // „Twój salon” (ok. 91 px), więc go nie ma; na komputerze 701–749 px (112–120 px) stoi obok tekstu i zostaje
      scene.classList.toggle('bez-miejsca', phone && w < 120);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(text);
    addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      removeEventListener('resize', measure);
    };
  }, []);

  return (
    <section className="wejscie sasiedzi">
      <div className="scena" ref={sceneRef}>
        <div className="sciana" aria-hidden="true">
          {COLUMNS.map((col, c) => (
            <div className="kolumna" key={c} style={{ '--t': `${80 + c * 13}s`, marginTop: `${c % 2 ? -9 : -2}%` } as CSSProperties}>
              {[0, 1].map((copy) => col.map((tile, j) => <Tile key={`${copy}-${j}`} tile={tile} />))}
            </div>
          ))}
        </div>
        <div className="cien" />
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
        <div className="miejsce">
          <span className="plus">+</span>
          <b>Twój salon</b>
        </div>
      </div>
    </section>
  );
}
