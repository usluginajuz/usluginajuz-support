import { useEffect, useState, type RefObject } from 'react';

/**
 * Koniec promocji: 1.01.2027, 00:00 w Polsce. Do tej chwili strona główna to oferta
 * dla salonów; potem wraca sam landing dla klientów (App.tsx), bez wdrażania.
 * Ten sam termin pilnuje zapisów w bazie (polityka INSERT na firm_leads, migracja 20261207a).
 */
export const PROMO_END = Date.UTC(2026, 11, 31, 23, 0, 0);
export const PROMO_ACTIVE = Date.now() < PROMO_END;

const secondsLeft = () => Math.max(0, Math.floor((PROMO_END - Date.now()) / 1000));

/** Sekundy do końca promocji, odświeżane co sekundę. */
export function useSecondsLeft(): number {
  const [s, setS] = useState(secondsLeft);
  useEffect(() => {
    const id = setInterval(() => setS(secondsLeft()), 1000);
    return () => clearInterval(id);
  }, []);
  return s;
}

export const pad = (n: number) => String(n).padStart(2, '0');

export function splitLeft(s: number) {
  const days = Math.floor(s / 86400);
  return {
    days,
    daysWord: days === 1 ? 'dzień' : 'dni',
    clock: `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`,
  };
}

/** „24 dni 06:52:08” — odliczanie w środku zdania. */
export function Countdown() {
  const { days, daysWord, clock } = splitLeft(useSecondsLeft());
  return (
    <span className="odlicz">
      {days} {daysWord} {clock}
    </span>
  );
}

/** Zdjęcia i logo firm z public/promo; BASE_URL, bo podgląd może leżeć poza korzeniem domeny. */
export const asset = (path: string) => `${import.meta.env.BASE_URL}promo/${path}`;

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Postęp sceny 0..1 z przewinięcia sekcji: 1 po `span` wysokościach okna.
 * onProgress pisze prosto w DOM (zmienne CSS, klasy) bez re-renderu i czyta tylko refy,
 * więc wystarcza wersja z pierwszego renderu.
 */
export function useSceneProgress(section: RefObject<HTMLElement | null>, span: number, onProgress: (p: number) => void) {
  useEffect(() => {
    if (reducedMotion()) return;
    const update = () => {
      const el = section.current;
      if (el) onProgress(Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (innerHeight * span))));
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    return () => {
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
    };
  }, [section, span]);
}

// Logo Timelly to stoper: pierścień z przerwą i klawiszem. Kąt klawisza w stopniach od godziny 12, zgodnie z zegarem.
const R = 140;
const GAP = 18;
const point = (a: number) => [(R * Math.sin((a * Math.PI) / 180)).toFixed(2), (-R * Math.cos((a * Math.PI) / 180)).toFixed(2)];

export function ringArc(th: number) {
  const [x1, y1] = point(th + GAP);
  const [x2, y2] = point(th + 360 - GAP);
  return `M${x1} ${y1}A${R} ${R} 0 1 1 ${x2} ${y2}`;
}

export const ringTab = (th: number) => `rotate(${th.toFixed(2)}) translate(0 ${-(R + 6)})`;

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="-200 -200 400 400" className={className} aria-hidden="true">
      <path d={ringArc(40)} fill="none" stroke="currentColor" strokeWidth={52} />
      <rect x={-22} y={-40} width={44} height={81} rx={15} fill="currentColor" transform={ringTab(40)} />
    </svg>
  );
}
