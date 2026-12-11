/** Galaktyka za stoperem (galaktyka.js): rysuje się w `host` i sprząta po sobie w destroy(). */
export function mountGalaxy(
  host: HTMLElement,
  opts: {
    firms: { slug: string; name: string; kind: string; city: string }[];
    logo: (slug: string) => string;
    photo: (file: string) => string;
    /** prostokąty (z getBoundingClientRect), których podpisy gwiazd mają nie zasłaniać */
    avoid?: () => DOMRect[];
  },
): { destroy(): void; setSolo(on: boolean): void };
