/**
 * Wszystkie widoczne firmy w Timelly (grudzień 2026). Logo: public/promo/l/<slug>.webp.
 * Branżę i miasto (z bazy, 9.12.2026) pokazuje karta firmy w galaktyce na pierwszym ekranie.
 */
export const FIRMS = [
  { slug: 'mona-lisa', name: 'Mona Lisa Barbershop', kind: 'Barber', city: 'Białystok' },
  { slug: 'em-studio', name: 'Barber Shop eM sTudio', kind: 'Barber', city: 'Białystok' },
  { slug: 'laura', name: 'Laura Salon Fryzjerski', kind: 'Fryzjer', city: 'Białystok' },
  { slug: 'ape', name: 'APE barbershop', kind: 'Barber', city: 'Białystok' },
  { slug: 'czekolada', name: 'Czekolada Solarium', kind: 'Solarium', city: 'Białystok' },
  { slug: 'fuszerka', name: 'Fuszerka Barbershop', kind: 'Barber', city: 'Choroszcz' },
  { slug: 'beauty-concept', name: 'Beauty Concept', kind: 'Studio urody', city: 'Białystok' },
  { slug: 'podologika', name: 'Podologika', kind: 'Podologia', city: 'Białystok' },
  { slug: 'komnata-fryzur', name: 'Komnata Fryzur', kind: 'Fryzjer', city: 'Białystok' },
  { slug: 'bilard-house', name: 'Bilard House', kind: 'Bilard', city: 'Białystok' },
  { slug: 'formoza', name: 'Formoza Bilard Club', kind: 'Bilard', city: 'Białystok' },
  { slug: 'massey', name: 'Massey Bilard Club', kind: 'Bilard', city: 'Białystok' },
  { slug: 'enklawa', name: 'Enklawa', kind: 'Restauracja', city: 'Białystok' },
  { slug: 'soodi', name: 'Soodi Pierogarnia', kind: 'Pierogarnia', city: 'Białystok' },
  { slug: 'szklanki-i-talerze', name: 'Szklanki i Talerze', kind: 'Restauracja', city: 'Białystok' },
  { slug: 'farina', name: 'Farina', kind: 'Restauracja', city: 'Białystok' },
  { slug: 'bella-vita', name: 'Bella Vita', kind: 'Restauracja', city: 'Białystok' },
  { slug: 'geba-w-niebie', name: 'Gęba w niebie', kind: 'Restauracja', city: 'Białystok' },
  { slug: 'ziemniaczek', name: 'Ziemniaczek', kind: 'Restauracja', city: 'Białystok' },
  { slug: 'kjm', name: 'KJM Rent a Car', kind: 'Wypożyczalnia aut', city: 'Zaścianki' },
  { slug: 'rent-moto', name: 'Rent Moto Białystok', kind: 'Wypożyczalnia motocykli', city: 'Białystok' },
  { slug: 'autostach', name: 'Autostach', kind: 'Warsztat samochodowy', city: 'Białystok' },
];

/**
 * Zdjęcia wnętrz z profili firm, bez twarzy klientów (zgoda na wizerunek była dla salonu, nie dla nas).
 * Plik: public/promo/f/<slug firmy>-<n>.webp; podpis na zdjęciu = firma, z której profilu pochodzi.
 */
export const PHOTOS = [
  'czekolada-1', 'mona-lisa-4', 'formoza-1', 'beauty-concept-4', 'em-studio-10', 'czekolada-5', 'czekolada-3', 'mona-lisa-6',
  'formoza-3', 'beauty-concept-3', 'czekolada-6', 'mona-lisa-5', 'em-studio-9', 'czekolada-2', 'mona-lisa-3', 'czekolada-4', 'mona-lisa-7',
];
