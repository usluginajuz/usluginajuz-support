import { Fragment, useLayoutEffect, type CSSProperties, type RefObject } from 'react';
import { reducedMotion } from './shared';

// Jedna klatka na przewinięcie dla całej strony (jak klatka() na stronie Enklawy): wejścia i zakrywane karty liczone z pozycji
// na ekranie, więc ruch idzie 1:1 za palcem, cofnięcie strony go cofa i nic nie gra po czasie
const wejscia = new Set<HTMLElement>();
const karty = new Set<HTMLElement>();
const ostatnie = new WeakMap<HTMLElement, string>();
let czeka = false;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

function ustaw(el: HTMLElement, nazwa: string, v: number) {
  const s = v.toFixed(3);
  if (ostatnie.get(el) === s) return;
  ostatnie.set(el, s);
  el.style.setProperty(nazwa, s);
}

function klatka() {
  czeka = false;
  const vh = innerHeight;
  // najpierw wszystkie odczyty, potem zapisy. Wejście: 0, gdy góra elementu jest na dolnej krawędzi okna, 1, gdy wjechał cały
  // (wysoki: ćwierć okna) i jeszcze 40 px; tyle zostaje pod treścią karty przyklejonej dołem, więc jej ostatni element też dochodzi do 1.
  // Element nad oknem (skok do kotwicy, powrót od dołu) ma 1
  const w = [...wejscia].map((el) => {
    const r = el.getBoundingClientRect();
    return [el, clamp((vh - r.top) / (Math.min(r.height, vh / 4) + 40))] as const;
  });
  // karta: ile przykryła ją następna sekcja (jej prawdziwa góra na ekranie)
  const k = [...karty].map((s) => {
    const nast = s.parentElement?.nextElementSibling;
    const nad = nast?.matches('.karta-wjazd') ? nast.firstElementChild : nast;
    return [s, nad ? clamp(1 - nad.getBoundingClientRect().top / vh) : 0] as const;
  });
  for (const [el, p] of w) ustaw(el, '--p', p);
  for (const [s, p] of k) ustaw(s, '--pod', p);
}

/** Do wywołania też po zmianie wysokości strony bez przewijania: inaczej to, co wjechało na ekran, zostaje niewidoczne. */
export function zaplanuj() {
  if (!czeka) {
    czeka = true;
    requestAnimationFrame(klatka);
  }
}

/** Dopisuje elementy do wspólnej klatki; bez skryptu i przy ograniczonym ruchu zmiennych nie ma, więc wszystko stoi od razu. */
function useKlatka(ref: RefObject<HTMLElement | null>, zbior: Set<HTMLElement>, selektor: string) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reducedMotion()) return;
    const els = [...root.querySelectorAll<HTMLElement>(selektor)];
    if (!wejscia.size && !karty.size) {
      addEventListener('scroll', zaplanuj, { passive: true });
      addEventListener('resize', zaplanuj);
    }
    for (const el of els) zbior.add(el);
    klatka(); // przed pierwszym malowaniem: element pod oknem nie mignie
    return () => {
      for (const el of els) {
        zbior.delete(el);
        ostatnie.delete(el);
        el.style.removeProperty('--p');
        el.style.removeProperty('--pod');
      }
      if (!wejscia.size && !karty.size) {
        removeEventListener('scroll', zaplanuj);
        removeEventListener('resize', zaplanuj);
      }
    };
  }, [ref, zbior, selektor]);
}

/**
 * Wejścia w sekcjach po pierwszych scenach: element z `data-odsl` dostaje --p (0..1) z klatki; wygląd z niego liczy promo.css
 * (wariant to wartość atrybutu).
 */
export function useOdslona(ref: RefObject<HTMLElement | null>) {
  useKlatka(ref, wejscia, '[data-odsl]');
}

/** Karty przyklejone dołem (.podglad-wjazd, .karta-wjazd): --pod = ile przykryła je następna; zmniejszenie i mrok w promo.css. */
export function useKarty(ref: RefObject<HTMLElement | null>) {
  useKlatka(ref, karty, ':is(.podglad-wjazd, .karta-wjazd) > section');
}

/** Nagłówek słowo po słowie (każde wysuwa się spod maski, promo.css); twarda spacja zostaje w słowie. */
export function Slowa({ children }: { children: string }) {
  return children.split(' ').map((w, i) => (
    <Fragment key={i}>
      {i ? ' ' : null}
      <span className="slowo" style={{ '--i': i } as CSSProperties}>
        {w}
      </span>
    </Fragment>
  ));
}
