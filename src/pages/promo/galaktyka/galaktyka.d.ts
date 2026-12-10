/** Galaktyka za stoperem (galaktyka.js): rysuje się w `host` i sprząta po sobie w destroy(). */
export function mountGalaxy(
  host: HTMLElement,
  opts: {
    firms: { slug: string; name: string; kind: string; city: string }[];
    logo: (slug: string) => string;
    photo: (file: string) => string;
  },
): { destroy(): void };
