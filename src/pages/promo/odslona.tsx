import { Fragment, useLayoutEffect, type CSSProperties, type RefObject } from 'react';
import { reducedMotion } from './shared';

/**
 * Wejścia w sekcjach po pierwszych scenach: element z `data-odsl` wchodzi raz, gdy wjedzie w kadr (przejścia w promo.css,
 * wariant to wartość atrybutu). Chowa go dopiero klasa `odsl-czeka`, którą zakłada ten hook, więc bez skryptu, przy
 * ograniczonym ruchu i w elemencie dołożonym po pierwszym renderze nic nie zostaje schowane.
 */
export function useOdslona(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reducedMotion()) return;
    const els = [...root.querySelectorAll<HTMLElement>('[data-odsl]')];
    const io = new IntersectionObserver(
      (entries) => {
        // kilka naraz (wysokie okno, skok do kotwicy): wchodzą po kolei w kolejności strony, nie w jednej klatce;
        // od czwartego razem, żeby kolejka nie wydłużała wejścia sekcji
        let i = 0;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          // formularz (cel każdego „Umów spotkanie”) nie czeka w kolejce
          if (el.dataset.odsl !== 'karta') el.style.setProperty('--o', `${Math.min(i++, 3) * 70}ms`);
          el.classList.replace('odsl-czeka', 'odsl-jest');
          io.unobserve(el);
        }
      },
      // element musi wejść kawałek nad dolną krawędź okna, żeby było widać ruch
      { rootMargin: '0px 0px -8% 0px' },
    );
    for (const el of els) {
      el.classList.add('odsl-czeka');
      io.observe(el);
    }
    return () => {
      io.disconnect();
      for (const el of els) el.classList.remove('odsl-czeka');
    };
  }, [ref]);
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
