/** Galaktyka za stoperem (galaktyka.js): rysuje się w `host` i sprząta po sobie w destroy(). */
export function mountGalaxy(
  host: HTMLElement,
  opts: {
    firms: { slug: string; name: string; kind: string; city: string }[];
    logo: (slug: string) => string;
    photo: (file: string) => string;
    /** prostokąty (z getBoundingClientRect), których podpisy gwiazd mają nie zasłaniać */
    avoid?: () => DOMRect[];
    /** indeksy firm, których gwiazdy składają się za „Oni już są w Timelly” w pas Timelly */
    salons?: number[];
  },
): { destroy(): void; setSolo(on: boolean): void; /** świt ekranu 4, malowany kawałkami */ prime(): void };

/** Świt za „Tu jest miejsce na Twój salon.” (galaktyka.js): rysuje się w `host`, play() gra falę i przejście w świt. */
export function mountDawn(
  host: HTMLElement,
  opts: {
    photo: (file: string) => string;
    /** jądro galaktyki w układzie hosta */
    center: () => [number, number];
    /** prostokąt napisu w układzie hosta: trasa wyprawy pod nim gaśnie */
    avoid?: () => { x0: number; x1: number; y0: number; y1: number } | null;
  },
): { play(): void; prime(): void; layout(): void; destroy(): void };
