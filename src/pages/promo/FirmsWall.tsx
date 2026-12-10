import { useEffect, useRef, type CSSProperties } from 'react';
import { FIRMS, PHOTOS } from './firms';
import { asset, Countdown, stopsMode, useSceneProgress } from './shared';

const firmOfPhoto = (photo: string) => photo.replace(/-\d+$/, '');
const nameOf = (slug: string) => FIRMS.find((f) => f.slug === slug)?.name ?? '';
// osobne kafelki z logo dostają firmy bez zdjęć; te ze zdjęciami mają logo w podpisie zdjęcia
const LOGO_FIRMS = FIRMS.filter((f) => !PHOTOS.some((p) => firmOfPhoto(p) === f.slug));

// 40 kafelków na przemian zdjęcie / logo; kolumna c dostaje co piąty od 4c, więc w każdej też na przemian
type TileData = { photo: string } | { logo: (typeof FIRMS)[number] };
const TILES: TileData[] = Array.from({ length: 40 }, (_, i) =>
  i % 2 ? { logo: LOGO_FIRMS[((i - 1) / 2) % LOGO_FIRMS.length] } : { photo: PHOTOS[(i / 2) % PHOTOS.length] },
);
const COLUMNS = Array.from({ length: 5 }, (_, c) => Array.from({ length: 8 }, (_, j) => TILES[(4 * c + 5 * j) % 40]));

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

/** Ściana firm, które już są w Timelly; przewinięcie powiększa puste miejsce „Twój salon” na cały ekran. */
export default function FirmsWall() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const maxScale = useRef(1);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const measure = () => {
      const W = scene.clientWidth;
      const H = scene.clientHeight;
      const phone = W < 700;
      const w = phone ? Math.min(150, W * 0.38) : Math.min(230, W * 0.16);
      const cx = phone ? W / 2 : W * 0.72;
      const cy = H * (phone ? 0.3 : 0.48);
      scene.style.setProperty('--mw', `${w}px`);
      scene.style.setProperty('--mx', `${cx}px`);
      scene.style.setProperty('--my', `${cy}px`);
      // skala, przy której karta zakrywa cały ekran, licząc od swojego środka (2 = od środka do krawędzi, reszta to zapas).
      // Z przystankami przejście gra we własnym tempie i widać jego koniec: przy zapasie 2,1 ciemny pas tła pod kartą
      // zostawał u dołu ekranu do ~0,97 postępu, gdy napis już stał; przy 4 karta zakrywa ekran przy ~0,7, zanim napis wejdzie
      maxScale.current = (stopsMode() ? 4 : 2.1) * Math.max(Math.max(cx, W - cx) / w, Math.max(cy, H - cy) / ((w * 4) / 3));
    };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, []);

  // span 1: powiększenie kończy się równo na przystanku, zanim od dołu wjedzie rachunek
  useSceneProgress(sectionRef, 1, (p) => {
    sceneRef.current?.style.setProperty('--p', p.toFixed(4));
    slotRef.current?.style.setProperty('--s', (1 + (maxScale.current - 1) * p ** 2.4).toFixed(3));
    innerRef.current?.classList.toggle('aktywny', p > 0.8);
  }, 1200);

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
        <div className="tekst">
          <h2>Oni już są w&nbsp;Timelly.</h2>
          <p>
            {FIRMS.length} firmy z Białegostoku i okolic, najwięcej z branży beauty: barberzy, fryzjerzy, solarium,
            podologia. Do tego bilard, restauracje i wypożyczalnie. Timelly powstało tutaj, w naszym mieście.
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
          <span className="plus">+</span>
          <b>Twój salon</b>
        </div>
        <div className="srodek" ref={innerRef}>
          <h2>Tu jest miejsce na Twój salon.</h2>
          <p>
            Umówcie spotkanie do 31 grudnia: pół roku za 0 zł od startu systemu, potem 50 zł miesięcznie za cały salon.
            Przyjadę, pokażę wszystko w 10 minut i przeniosę Wasze dane.
          </p>
          <a className="btn ciemny" href="#termin">
            Wybierz termin
          </a>
        </div>
      </div>
    </section>
  );
}
