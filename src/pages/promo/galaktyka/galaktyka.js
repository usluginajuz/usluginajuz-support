// Galaktyka za stoperem: prawdziwe zdjęcie M31 z teleskopu GALEX (NASA/JPL-Caltech; źródło i warunki użycia w ZRODLO.md obok),
// przebarwione na kolory marki, plus proceduralne gwiazdy pierwszego planu. Firmy to gwiazdy bez podpisów w pasie galaktyki
// („Pas Timelly”); spokojnymi falami rozświetla się kilka naraz, część z nazwą. Na komputerze z myszą najechanie odkrywa
// gwiazdę: celownik na niej, a kafelek w wolnym rogu pokazuje firmę i licznik „ZNALEZIONO nn/22”. Płótna generowane raz;
// ruch to wyłącznie transform i opacity w CSS. Za „10 minut” z dolnego ramienia pasa wychodzi planeta (promo.css, .planeta).
// Ta sama galaktyka gra też ekrany 3 i 4 (pas()): za „Oni już są w Timelly” gwiazdy salonów zjeżdżają w luźny znak Timelly
// z gwiazd z pustym miejscem na 23 u podstawy czubka, a za „Tu jest miejsce na Twój salon” kamera dojeżdża do niego i galaktyka różowieje.
// Niespodzianka dla ciekawskich: kto zbada wszystkie gwiazdy, temu galaktyka gra finał (świt, trasa wyprawy, gwiazda 23
// z odnośnikiem do formularza). Stan tylko w pamięci: odświeżenie strony zaczyna od zera.
// opts: firms = [{ name, slug, kind, city }], logo(slug) → adres logo, photo(plik) → adres zdjęcia (public/promo/m31/),
// avoid() → prostokąty do ominięcia (nieobowiązkowe). Montuje ją HeroCountdown.tsx; typy w galaktyka.d.ts.
// setSolo(true): tryb samej galaktyki na telefonie (strona chowa tekst i tarczę): każda firma dostaje swoją gwiazdę,
// stuknięcie odkrywa ją jak najechanie myszą, a podpisy nie omijają już tekstu ani tarczy.

const PHONE_QUERY = '(max-width: 820px)';
const MOUSE_QUERY = '(hover: hover) and (pointer: fine)';
const SEED = 31;
const MARGIN = 40; // zapas płócien gwiazd na dryf warstw
// zewnętrzna krawędź pierścienia stopera w średnicach tarczy; podpis stoi od niej o cls.ring. Obiegający raz na minutę
// uchwyt wystaje o ~0,056·D: na komputerze podpis ma i od niego ~30 px, na telefonie ~10 px, bo przy większym odstępie
// w oknie Safari (390×664) przy bokach tarczy mieściło się 6 z 22 nazw, a przy 20 px od pierścienia mieszczą się wszystkie.
const RING = 0.415;
const LABEL_GAP = [10, 24]; // obok siebie 10 px; jeden nad drugim więcej, żeby dwa podpisy nie czytały się jak blok tekstu
// fala: poświata i nazwa narastają RISE, stoją HOLD, gasną FADE (te same czasy co przejścia w CSS)
const RISE = 1800;
const HOLD = 3400;
const FADE = 2000;
// [gwiazd w fali, z nich z nazwą]; najpierw zapala się ta bez nazwy, chwilę po niej ta z nazwą. Z myszą raz jedna,
// raz dwie, raz cztery; telefon i ekran bez myszy najwyżej dwie, a następna fala dopiero, gdy poprzednia prawie zgaśnie
const WAVES = {
  mouse: [[2, 1], [1, 1], [4, 2], [2, 1], [1, 1], [3, 2], [2, 2], [1, 1]],
  calm: [[1, 1], [2, 1], [1, 1], [2, 2], [2, 1]],
};
const HIT = 11; // promień pola trafienia myszą: sama kropka ma 3 px
const HIT_TOUCH = 24; // palcem w trybie samej galaktyki
const MOVED = 0.02; // od tego --p scena już jedzie: kafelek i nasłuchy myszy znikają

// Kolory marki od najciemniejszej do najjaśniejszej części zdjęcia
const STOPS = [[0, [0x23, 0x26, 0x57]], [0.25, [0x5d, 0x94, 0xd0]], [0.5, [0x73, 0xa8, 0xdc]],
  [0.72, [0x9c, 0xcb, 0xf3]], [0.9, [0xcf, 0xe6, 0xfb]], [1, [0xff, 0xff, 0xff]]];
const STAR_COLORS = ['#cfe6fb', '#9ccbf3', '#ffffff', '#cfe6fb', '#73a8dc'];
// Świt po finale: te same jasności zdjęcia w ciepłych barwach, od fioletu nocy przez róż do brzoskwini
const SWIT = [[0, [0x3a, 0x1f, 0x5c]], [0.25, [0xa8, 0x50, 0x9a]], [0.5, [0xe0, 0x78, 0x8e]],
  [0.72, [0xf7, 0xa9, 0x8c]], [0.9, [0xfd, 0xd9, 0xb8]], [1, [0xff, 0xf6, 0xea]]];
// Finał w ms od zbadania ostatniej gwiazdy: chwila na odczyt „22/22”, fala światła od jądra zapala gwiazdy, rysuje się
// trasa wyprawy, galaktyka przechodzi w świt, zapala się gwiazda 23, nazwy i trasa przygasają
const FIN = { fala: 600, swit: 1300, rys: 1500, n23: 3500, gas: 4400, koniec: 6500 };

// disk: nachylenie osi dysku na ekranie (zdjęcie + obrót warstwy). Na telefonie galaktyka leży stromo, wzdłuż przekątnej
// ekranu: ramiona wychodzą w wolne pasy nad nagłówkiem i pod przyciskiem, a nie chowają się za tarczą.
// drift: dryf warstwy .gx-near (keyframes w CSS), podpis omija przeszkody w każdym jej położeniu; na telefonie mniejszy,
// bo w oknie Safari (~660 px) zostają tylko boki tarczy, a tam ledwie ~70 px na kropkę i nazwę.
// cap: ile gwiazd firm, places: ile z nich musi mieć miejsce na podpis. Na komputerze każda firma ma swoją gwiazdę;
// na telefonie kilka miejsc, które firmy po kolei odwiedzają. gap: najmniejszy odstęp kropek, far: gwiazd jednej fali.
const CLASSES = {
  desktop: { img: 'm31-duzy.webp', photoK: 3.2, tilt: -6, disk: 35, photoA: 0.6, farDensity: 1500, near: 50, twinkles: 14, budget: 11.5e6,
    font: 12, lineH: 16, edge: 16, textGap: 36, ring: 40, drift: [14, 7], cap: Infinity, places: Infinity, gap: 64, far: 260 },
  phone: { img: 'm31-maly.webp', photoK: 4.2, tilt: -30, disk: 62, photoA: 0.45, farDensity: 3200, near: 18, twinkles: 5, budget: 2.9e6,
    font: 11, lineH: 14, edge: 10, textGap: 28, ring: 20, drift: [6, 3], cap: 9, places: 3, gap: 48, far: 120 },
};

// Trasa wyprawy z finału niespodzianki dla świtu na ścianie firm (mountDawn): kto zbadał wszystkie gwiazdy, temu świt
// rysuje ją jeszcze raz. Punkty [u, v] względem jądra, w średnicach tarczy (obie galaktyki mają zdjęcie w tej samej skali);
// spisane w finale i przy każdym rozstawieniu z badaniem, bo po wyjściu z trybu samej galaktyki gwiazdy nie mają już firm
let expedition = null;
// „Planeta 10 minut”: przewinięcie pierwszego ekranu przybliża kamerę do jądra galaktyki pod stoperem (na środek ekranu)
// i warstwy o ZOOM (bliższe bardziej); biała tarcza stopera maleje w gwiazdę, z której wyrasta planeta z napisem (promo.css). Galaktyka nie odjeżdża
// i nie wraca: zostaje przybliżona za „10 minut”, a świt na ścianie firm (mountDawn) pokazuje ją w tym samym miejscu i skali
// (hero: jądro względem środka ekranu w średnicach tarczy)
const ZOOM = { disk: 0.7, far: 0.4, near: 1.1 };
let hero = null;
// Pas Timelly (pas()): obrót kamery za „Oni już są w Timelly” w stopniach i punkt dolnego ramienia pasa, z którego za „10 minut”
// wychodzi planeta (u wzdłuż osi dysku, -1 = koniec ramienia)
const TILT3 = -6;
const PLANET_U = -0.55;

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function buildLut(stops) {
  const lut = new Uint8ClampedArray(256 * 4);
  for (let g = 0; g < 256; g++) {
    const t = g / 255;
    const c = t;
    let i = 1;
    while (stops[i][0] < c) i++;
    const [t0, a] = stops[i - 1];
    const [t1, b] = stops[i];
    const f = (c - t0) / (t1 - t0);
    for (let k = 0; k < 3; k++) lut[g * 4 + k] = a[k] + (b[k] - a[k]) * f;
    lut[g * 4 + 3] = 255 * smooth(0.02, 0.8, t);
  }
  return lut;
}

// Zdjęcie w szarości (kanał dalekiego UV) → kolory marki; krawędzie wtapiamy elipsą wzdłuż dysku galaktyki,
// żeby nie było widać prostokąta ani szwów mozaiki GALEX. Generator: co 64 wiersze oddaje sterowanie, żeby świt
// malowany w trakcie finału szedł kawałkami między klatkami (zimne zdjęcie przy budowie maluje się od razu: finish).
function* paintPhoto(canvas, glow, img, stops = STOPS) {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const lut = buildLut(stops);
  const cos = Math.cos((28 * Math.PI) / 180);
  const sin = Math.sin((28 * Math.PI) / 180);
  const A = w * 0.5;
  const B = w * 0.25;
  for (let y = 0; y < h; y++) {
    if (y && !(y % 64)) yield;
    const dy = y - h / 2;
    const edgeY = smooth(0, h * 0.08, Math.min(y, h - y));
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const g = px[i + 1];
      if (g === 0) {
        px[i + 3] = 0;
        continue;
      }
      const dx = x - w / 2;
      const u = (dx * cos - dy * sin) / A;
      const v = (dx * sin + dy * cos) / B;
      const fade = (1 - smooth(0.6, 1, Math.sqrt(u * u + v * v))) * edgeY * smooth(0, w * 0.06, Math.min(x, w - x));
      px[i] = lut[g * 4];
      px[i + 1] = lut[g * 4 + 1];
      px[i + 2] = lut[g * 4 + 2];
      px[i + 3] = lut[g * 4 + 3] * fade;
    }
  }
  ctx.putImageData(data, 0, 0);
  // Rozmyta kopia w 1/12 rozdzielczości: rozproszone światło dysku, którego w dalekim UV prawie nie widać
  glow.width = Math.round(w / 12);
  glow.height = Math.round(h / 12);
  const gctx = glow.getContext('2d');
  gctx.imageSmoothingQuality = 'high';
  gctx.drawImage(canvas, 0, 0, glow.width, glow.height);
}

function drawStar(ctx, x, y, r, alpha, color, halo) {
  ctx.globalAlpha = alpha;
  if (halo) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * halo);
    g.addColorStop(0, color);
    g.addColorStop(0.18, color + '66');
    g.addColorStop(1, color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - r * halo, y - r * halo, r * halo * 2, r * halo * 2);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const overlap = (a, b, mx = 0, my = mx) => a.x0 < b.x1 + mx && a.x1 > b.x0 - mx && a.y0 < b.y1 + my && a.y1 > b.y0 - my;
const toBox = (r) => ({ x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h });
const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
// cała kolumna tekstu jednym prostokątem (na komputerze nadtytuł, nagłówek, opis i przycisk to jeden blok)
const column = (texts) => ({
  x0: Math.min(...texts.map((r) => r.x)), x1: Math.max(...texts.map((r) => r.x + r.w)),
  y0: Math.min(...texts.map((r) => r.y)), y1: Math.max(...texts.map((r) => r.y + r.h)),
});
const finish = (it) => { while (!it.next().done); };

export function mountGalaxy(host, opts = {}) {
  const scene = host.closest('.scena') || host.parentElement;
  const uklad = scene.querySelector('.uklad');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phoneMq = matchMedia(PHONE_QUERY);
  const mouseMq = matchMedia(MOUSE_QUERY);
  const firms = opts.firms || [];
  const root = document.createElement('div');
  root.setAttribute('data-galaktyka', '');
  root.setAttribute('aria-hidden', 'true');
  host.appendChild(root);
  // celownik i kafelek odkryć nad .uklad: tekst strony nigdy nie rysuje się po kafelku
  const probe = document.createElement('div');
  probe.className = 'gx-sonda';
  probe.setAttribute('aria-hidden', 'true');
  probe.hidden = true;
  probe.innerHTML = '<i class="gx-cel"></i><div class="gx-karta"><img alt="" width="42" height="42" hidden><div><small></small><b></b><span></span><small class="gx-licz"></small></div></div>';
  scene.appendChild(probe);
  const pr = {
    cel: probe.querySelector('.gx-cel'),
    karta: probe.querySelector('.gx-karta'),
    logo: probe.querySelector('img'), // adres dopiero przy pierwszej firmie na kafelku
    tag: probe.querySelector('small'),
    name: probe.querySelector('b'),
    meta: probe.querySelector('span'),
    licz: probe.querySelector('.gx-licz'),
  };
  const pad = (k) => String(k).padStart(2, '0');

  let el = {};
  let cls = null;
  let explore = false; // komputer z myszą albo tryb samej galaktyki: badanie gwiazd, kafelek odkryć i fale do czterech gwiazd
  let solo = false; // tryb samej galaktyki (telefon): tekst i tarcza schowane
  let geo = null;
  let widths = []; // per firma: { w, two: { w, text } | null }
  let stars = []; // { x, y, firm, spots: Map(firma → { side, box, text }), spot, dim, until, el, label }
  let dots = []; // jasne gwiazdy i migotki warstwy .gx-near, w jej układzie (tym samym co podpisy)
  let token = 0;
  let visible = true;
  let running = false;
  let raf = 0;
  let startTimer = 0;
  let placeTimer = 0;
  let tickTimer = 0;
  const timers = new Set();
  let queue = []; // indeksy firm w kolejności pokazywania nazw
  let recent = []; // nazwy z ostatnich fal: w nowej rundzie idą na koniec
  let lastWave = []; // nazwy z ostatniej fali z nazwami: ta sama firma nigdy dwa razy pod rząd
  let waveNo = 0;
  let listening = false;
  let aimed = null; // gwiazda pod celownikiem
  let shown = -1; // firma na kafelku (-1: wstęp albo puenta finału)
  let card = null; // prostokąt kafelka w układzie sceny
  let moveRaf = 0;
  let lastXY = null;
  const found = []; // zbadane firmy w kolejności odkrywania (trasa wyprawy); przeżywa przebudowę, ginie z odświeżeniem
  let finale = false; // finał już ruszył: raz na wizytę
  let playing = false; // finał trwa: fale czekają
  const fin = new Set(); // liczniki finału, osobno od fal: zjazd w dół ich nie zatrzymuje, więc finał zawsze dochodzi do końca
  let n23 = null; // gwiazda 23: odnośnik do formularza, nad .uklad (inaczej nie dałoby się jej kliknąć)
  let box23 = null; // jej prostokąt w układzie sceny
  let shown23 = false;
  let job = null; // przygotowanie finału (świt, miejsce gwiazdy 23) dla bieżącego układu: generator, prep()
  let photo = null; // szare zdjęcie: z niego świt
  const pick = Math.random; // fale za każdą wizytą w innej kolejności; rozstawienie gwiazd ma stałe ziarno
  let cover = null; // rozmiar płócien gwiazd w px CSS (od -MARGIN): kamera ekranów 3 i 4 nie może wyjść poza nie
  let belt = null; // gwiazdy pasa Timelly: [{ s, q, name }] albo null (bez miejsca na pas)
  let primed = false; // świt ekranu 4 malowany w tym układzie płócien

  const progress = () => parseFloat(scene.style.getPropertyValue('--p')) || 0;
  const progress2 = () => parseFloat(scene.style.getPropertyValue('--p2')) || 0;
  const progress3 = () => parseFloat(scene.style.getPropertyValue('--p3')) || 0;

  // Prostokąt względem sceny z offsetów: pomija transformy (wejście tekstu, skala tarczy), więc pomiar w trakcie
  // animacji wejścia jest dokładny. Host (.tlo) leży w scenie w (0, 0).
  function offRect(node) {
    let x = 0;
    let y = 0;
    for (let n = node; n && n !== scene; n = n.offsetParent) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    return { x, y, w: node.offsetWidth, h: node.offsetHeight };
  }

  // Prostokąt samej treści (litery i przyciski), nie pudełka: akapit i rząd przycisków zajmują całą kolumnę aż do tarczy,
  // a treść kończy się dużo wcześniej; gwiazdy omijały całe puste pole przy tarczy. Brzegi treści względem brzegu pudełka
  // z getBoundingClientRect (przesunięcie z animacji wejścia się znosi), położenie pudełka z offRect
  function ink(node) {
    const box = offRect(node);
    const b = node.getBoundingClientRect();
    let [x0, x1] = [Infinity, -Infinity];
    const add = (r) => r.width && ([x0, x1] = [Math.min(x0, r.left), Math.max(x1, r.right)]);
    const range = document.createRange();
    const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let t; (t = walk.nextNode()); ) {
      if (!t.textContent.trim()) continue;
      range.selectNodeContents(t);
      [...range.getClientRects()].forEach(add);
    }
    node.querySelectorAll('.btn').forEach((n) => add(n.getBoundingClientRect()));
    return x1 > x0 ? { ...box, x: box.x + x0 - b.left, w: Math.min(box.w, x1 - x0) } : box;
  }

  // Położenie stopera, tekstu i przeszkód zawsze z DOM: układ zmienia się z szerokością okna i fontami.
  // Tylko przy budowie i zmianie rozmiaru; liczniki czasu liczą potem na zapamiętanych liczbach.
  function measure() {
    const dial = scene.querySelector('.zegar');
    if (!dial || !host.offsetWidth) return null;
    const d = offRect(dial);
    const hint = scene.querySelector('.dalej span');
    const bar = document.querySelector('.pasek');
    const texts = [...scene.querySelectorAll('.tresc > *')].filter((n) => n.offsetWidth > 0).map(ink);
    const box = uklad ? offRect(uklad) : null;
    const hb = host.getBoundingClientRect();
    return {
      w: host.offsetWidth,
      // bez ruchu galaktyka kończy się razem z układem (pod nim leży już biała tarcza)
      h: reduce && box ? box.y + box.h : host.offsetHeight,
      cx: d.x + d.w / 2,
      cy: d.y + d.h / 2,
      D: dial.offsetWidth,
      texts: solo ? [] : texts,
      hint: !solo && hint && hint.offsetWidth ? offRect(hint) : null,
      solo,
      avoid: (opts.avoid?.() || []).map((r) => ({ x: r.left - hb.left, y: r.top - hb.top, w: r.width, h: r.height })),
      uklad: box,
      top: bar ? bar.offsetHeight : 64,
      card: null,
    };
  }

  function layout() {
    const g = measure();
    if (!g || !el.photo) return;
    geo = g;
    if (reduce && g.uklad) root.style.height = g.h + 'px';
    // kamera przesuwa jądro (środek stopera) na środek ekranu (--gx-kam)
    const [tx, ty] = [g.cx, g.cy];
    root.style.setProperty('--tx', tx + 'px');
    root.style.setProperty('--ty', ty + 'px');
    scene.style.setProperty('--gx-kam-x', (g.w / 2 - tx).toFixed(1) + 'px');
    scene.style.setProperty('--gx-kam-y', (g.h / 2 - ty).toFixed(1) + 'px');
    hero = { ox: (g.cx - tx) / g.D, oy: (g.cy - ty) / g.D, z: 1 + ZOOM.disk };
    // planeta „10 minut” wychodzi z dolnego ramienia pasa (promo.css, .planeta): ten punkt względem jądra, tak daleko na
    // ramieniu, jak się da, żeby w przybliżeniu kamery (e = .2….4, gdy planeta rośnie) został na ekranie
    const a = (cls.disk * Math.PI) / 180;
    const R = g.D * cls.photoK * 0.425;
    let u = PLANET_U;
    const onScreen = (e) => {
      const z = 1 + ZOOM.disk * e;
      const x = g.w / 2 + (tx - g.w / 2) * (1 - e) + u * R * Math.cos(a) * z;
      const y = g.h / 2 + (ty - g.h / 2) * (1 - e) - u * R * Math.sin(a) * z;
      return x > 40 && x < g.w - 40 && y > g.top + 40 && y < g.h - 60;
    };
    while (u < -0.15 && !(onScreen(0.2) && onScreen(0.4))) u += 0.05;
    scene.style.setProperty('--gx-pl-x', (u * R * Math.cos(a)).toFixed(1) + 'px');
    scene.style.setProperty('--gx-pl-y', (-u * R * Math.sin(a)).toFixed(1) + 'px');
    // proporcje z samego zdjęcia: zimne płótna po finale są zwolnione (0×0)
    if (photo) {
      const pw = g.D * cls.photoK;
      const ph = (pw * photo.naturalHeight) / photo.naturalWidth;
      Object.assign(el.photo.style, { width: pw + 'px', height: ph + 'px', left: g.cx - pw / 2 + 'px', top: g.cy - ph / 2 + 'px' });
    }
    for (const b of el.bulges) Object.assign(b.style, { width: g.D * 3.2 + 'px', height: g.D * 1.5 + 'px', left: g.cx - g.D * 1.6 + 'px', top: g.cy - g.D * 0.75 + 'px' });
    // Na komputerze tekst to jeden blok, na telefonie nagłówek i opis leżą nad i pod stoperem: osobne przyciemnienia
    let zones = g.texts;
    if (!phoneMq.matches && zones.length) {
      const x0 = Math.min(...zones.map((r) => r.x));
      const y0 = Math.min(...zones.map((r) => r.y));
      const x1 = Math.max(...zones.map((r) => r.x + r.w));
      const y1 = Math.max(...zones.map((r) => r.y + r.h));
      zones = [{ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }];
    }
    el.scrim.style.background = zones
      .map((r) => `radial-gradient(${r.w * 0.62 + 60}px ${r.h * 0.62 + 60}px at ${r.x + r.w / 2}px ${r.y + r.h / 2}px, rgb(15 16 34 / .82), rgb(15 16 34 / .62) 55%, rgb(15 16 34 / 0))`)
      .join(',');
  }

  // Wolne pole dla podpisu (z zapasem na dryf warstwy): z dala od krawędzi, paska, podpowiedzi, tekstu, tarczy, kafelka
  // odkryć i opts.avoid(). Tuż przy przycisku, pasku albo podpowiedzi podpis czytałby się jak ich dopisek.
  function isFree(b, tg = cls.textGap) {
    const g = geo;
    const [dx, dy] = cls.drift;
    const x0 = b.x0 - dx;
    const x1 = b.x1 + dx;
    const y0 = b.y0 - dy;
    const y1 = b.y1 + dy;
    if (x0 < cls.edge || x1 > g.w - cls.edge || y0 < g.top + 14 || y1 > g.h - cls.edge) return false;
    const hits = (r, m, mx = m) => x0 < r.x + r.w + mx && x1 > r.x - mx && y0 < r.y + r.h + m && y1 > r.y - m;
    // obok tekstu dwa razy dalej: podpis na wysokości linii opisu czytałby się jak jej ciąg dalszy
    if (g.texts.some((r) => hits(r, tg, 2 * tg)) || (g.hint && hits(g.hint, 20)) || g.avoid.some((r) => hits(r, 10))) return false;
    if (g.card && hits(g.card, 12)) return false;
    const nx = Math.max(x0, Math.min(g.cx, x1));
    const ny = Math.max(y0, Math.min(g.cy, y1));
    return g.solo || Math.hypot(nx - g.cx, ny - g.cy) >= g.D * RING + cls.ring;
  }

  // Podpis po prawej stronie gwiazdy, a gdy tam nie ma miejsca, po lewej; pudełko obejmuje też kropkę gwiazdy.
  // Gdy nazwa nie mieści się w jednej linii, próbujemy dwóch („Mona Lisa / Barbershop”), chyba że lines = 1.
  function spotFor(x, y, i, self, lines = 2) {
    const { w, two } = widths[i];
    const forms = [[firms[i].name, w, 1]];
    if (two && lines > 1) forms.push([two.text, two.w, 2]);
    for (const [text, tw, n] of forms) {
      const hh = (n * cls.lineH) / 2;
      for (const side of ['r', 'l']) {
        const b = side === 'r' ? { x0: x - 6, x1: x + 10 + tw, y0: y - hh, y1: y + hh } : { x0: x - 10 - tw, x1: x + 6, y0: y - hh, y1: y + hh };
        // migotka, jasna gwiazda albo kropka innej firmy na literach wygląda jak literówka („Bi·lard”); stoją względem
        // podpisu nieruchomo, więc wystarczy ich nie przykryć
        const on = (d) => d !== self && d.x > b.x0 - 3 && d.x < b.x1 + 3 && d.y > b.y0 - 3 && d.y < b.y1 + 3;
        if (!dots.some(on) && !stars.some(on) && isFree(b)) return { side, box: b, text };
      }
    }
    return null;
  }

  const plural = (n, [one, few, many]) => (n === 1 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const replay = (node, c) => {
    node.classList.remove(c);
    void node.offsetWidth;
    node.classList.add(c);
  };

  // Kafelek odkryć: firma i, a bez niej wstęp (przed finałem) albo puenta finału; na dole zawsze licznik „ZNALEZIONO”.
  // Wysokość stała (nazwa w jednej linii, logo nie wystaje poza tekst), więc kafelek nie skacze przy zmianie firmy
  function fillCard(i) {
    shown = i;
    const n = firms.length;
    const f = firms[i];
    pr.logo.hidden = !f || !opts.logo;
    if (f && opts.logo) pr.logo.src = opts.logo(f.slug);
    pr.tag.textContent = f ? `OBIEKT ${pad(i + 1)}/${n} · W TIMELLY` : 'M31 · ANDROMEDA · PAS TIMELLY';
    pr.name.textContent = f ? f.name : finale ? `Jest miejsce na ${n + 1}.` : `${n} ${plural(n, ['firma', 'firmy', 'firm'])} w Timelly`;
    pr.meta.textContent = f
      ? [f.kind, f.city].filter(Boolean).join(' · ')
      : finale ? `Wszystkie ${n} ${plural(n, ['gwiazda', 'gwiazdy', 'gwiazd'])} odkryte`
      : solo ? 'Dotknij gwiazdy, by ją odkryć' : 'Najedź na gwiazdę, by ją odkryć';
    pr.licz.innerHTML = `ZNALEZIONO <b>${pad(found.length)}</b>/${n}`;
  }

  // Kafelek w stałym, wolnym rogu: na komputerze prawy dolny (pas galaktyki biegnie z lewego dołu w prawą górę), potem lewy
  // dolny i prawy górny, nad podpowiedzią „przewiń”, gdy trzeba; w trybie samej galaktyki na całą szerokość nad przyciskiem
  // „Wróć”. Przed rozstawieniem gwiazd: te omijają go (isFree, g.card). Bez czystego miejsca kafelka nie ma, celownik zostaje
  function placeCard() {
    card = null;
    if (!explore) return;
    const g = geo;
    fillCard(shown);
    const was = probe.hidden;
    probe.hidden = false;
    pr.karta.hidden = false;
    pr.karta.style.width = (g.solo ? Math.min(400, g.w - 32) : 300) + 'px';
    const w = pr.karta.offsetWidth;
    const h = pr.karta.offsetHeight;
    probe.hidden = was;
    const fromDial = (b) => Math.hypot(Math.max(b.x0, Math.min(g.cx, b.x1)) - g.cx, Math.max(b.y0, Math.min(g.cy, b.y1)) - g.cy);
    const ok = (b) =>
      b.x0 >= cls.edge && b.x1 <= g.w - cls.edge && b.y0 >= g.top + 8 && b.y1 <= g.h - cls.edge &&
      ![...g.texts, ...(g.hint ? [g.hint] : []), ...g.avoid].some((r) => overlap(b, toBox(r), 16)) &&
      (g.solo || fromDial(b) >= g.D * (RING + 0.056) + 8); // poza orbitą uchwytu stopera
    const floor = Math.min(g.h - 24, ...g.avoid.map((r) => r.y - 20));
    const lift = g.hint ? g.hint.y - 12 : floor;
    const spots = g.solo
      ? [[(g.w - w) / 2, floor - h], [(g.w - w) / 2, g.top + 12]]
      : [[g.w - 32 - w, floor - h], [g.w - 32 - w, lift - h], [32, floor - h], [32, lift - h], [g.w - 32 - w, g.top + 24]];
    for (const [x, y] of spots) {
      const b = { x0: x, x1: x + w, y0: y, y1: y + h };
      if (!ok(b)) continue;
      pr.karta.style.translate = `${x}px ${y}px`;
      card = b;
      g.card = { x, y, w, h };
      break;
    }
    pr.karta.hidden = !card;
  }

  // Miejsca gwiazd: w pasie galaktyki (firma czyta się jako gwiazda w Andromedzie), potem w reszcie wolnego nieba; z kilkunastu
  // dobrych miejsc najdalsze od postawionych gwiazd (rozrzut bez siatki i tłoku w rogu). Podpisy różnych gwiazd mogą na siebie
  // zachodzić, bo fala zapala naraz tylko te, które się nie stykają; kropka nie staje jednak na cudzym podpisie. Gdy miejsca
  // brakuje, odstęp kropek maleje.
  function place() {
    stopFlares();
    closeProbe();
    stars = [];
    queue = [];
    recent = [];
    lastWave = [];
    const g = geo;
    placeCard();
    const rand = mulberry32(SEED + 3);
    // pas: elipsa wzdłuż dysku na zdjęciu, na komputerze półosie ~1,36 i ~0,41 średnicy tarczy
    const R = g.D * cls.photoK * 0.425;
    const a = (cls.disk * Math.PI) / 180;
    const ax = Math.cos(a) * R;
    const ay = Math.sin(a) * R;
    const disk = () => {
      let u;
      let v;
      do [u, v] = [rand() * 2 - 1, rand() * 2 - 1];
      while (u * u + v * v > 1);
      v *= 0.3;
      return [g.cx + u * ax + v * ay, g.cy - u * ay + v * ax];
    };
    const sky = () => [rand() * g.w, rand() * g.h];
    const reserved = [];
    // przy badaniu (mysz, tryb samej galaktyki) każda próba (podpis w jednej linii, w dwóch, sama kropka) najpierw w pasie;
    // niebo dopiero, gdy w pasie zabraknie miejsca przy każdym odstępie. Bez badania pas i niebo na zmianę
    const pools = explore ? [[disk], [sky]] : [[disk, sky]];
    const find = (...tests) => {
      // przy badaniu w pasie jeszcze gęściej (22 px na komputerze): w wąskim oknie tarcza i tekst zabierają większość pasa
      for (const pool of pools) for (const test of tests) for (const gap of [1, 0.75, 0.5, ...(explore ? [0.35] : [])].map((k) => k * cls.gap)) {
        for (const sample of pool) {
          let best = null;
          // najdalsze z 16 miejsc (rozrzut); w trybie samej galaktyki pierwsze wolne, bo najdalsze uciekały na końce pasa
          for (let i = 0, found = 0; i < 800 && found < (g.solo ? 1 : 16); i++) {
            const [x, y] = sample();
            const dist = Math.min(Infinity, ...stars.map((s) => Math.hypot(s.x - x, s.y - y)));
            if (dist < gap || reserved.some((b) => x > b.x0 - 4 && x < b.x1 + 4 && y > b.y0 - 4 && y < b.y1 + 4)) continue;
            const spot = test(x, y);
            if (!spot) continue;
            found++;
            if (!best || dist > best.dist) best = { x, y, dist, spot };
          }
          if (best) return best;
        }
      }
      return null;
    };
    const dot = (x, y) => isFree({ x0: x - 5, x1: x + 5, y0: y - 5, y1: y + 5 }, 12) && {};
    const add = (best, firm) => {
      if (best.spot.box) reserved.push(best.spot.box);
      stars.push({ x: best.x, y: best.y, firm, spots: new Map(best.spot.box ? [[firm, best.spot]] : []), dim: 0, until: 0 });
    };
    // n miejsc na kropki równo po pasie: z ~900 wolnych punktów pasa kolejno ten najdalszy od już postawionych gwiazd;
    // gdy w pasie zostają tylko miejsca bliżej niż ~1/3 odstępu, dalej niebo. Kropka nie staje na zarezerwowanym podpisie
    const spread = (n) => {
      const out = [];
      const cand = [];
      for (const [sample, far] of n > 0 ? [[disk, 0], [sky, 1]] : []) {
        for (let i = 0, k = 0; i < 3000 && k < 900; i++) {
          const [x, y] = sample();
          if (reserved.some((b) => x > b.x0 - 4 && x < b.x1 + 4 && y > b.y0 - 4 && y < b.y1 + 4) || !dot(x, y)) continue;
          cand.push({ x, y, far, d: Math.min(Infinity, ...stars.map((s) => Math.hypot(s.x - x, s.y - y))) });
          k++;
        }
      }
      const min = cls.gap * 0.35;
      while (out.length < n) {
        let best = null;
        for (const c of cand) if (!c.far && c.d >= min && (!best || c.d > best.d)) best = c;
        if (!best) for (const c of cand) if (c.d >= min && (!best || c.d > best.d)) best = c;
        if (!best) break;
        out.push([best.x, best.y]);
        for (const c of cand) c.d = Math.min(c.d, Math.hypot(c.x - best.x, c.y - best.y));
      }
      return out;
    };
    const blank = ([x, y]) => ({ x, y, firm: undefined, spots: new Map(), dim: 0, until: 0 });
    // najdłuższe nazwy stawiamy pierwsze: na telefonie w ich miejscach zmieści się potem każda krótsza
    const order = firms.map((_, i) => i).sort((p, q) => widths[q].w - widths[p].w);
    if (phoneMq.matches && !explore) {
      // telefon: kilka miejsc z podpisem (dwie linie tylko tam, gdzie jedna nie mieści się nigdzie), reszta to kropki
      for (const i of order) {
        if (stars.length >= cls.places) break;
        const best = find((x, y) => spotFor(x, y, i, undefined, 1)) || find((x, y) => spotFor(x, y, i));
        if (best) add(best, i);
      }
      stars.push(...spread(cls.cap - stars.length).map(blank));
      // telefon: nazwy nie mają stałych gwiazd, każda gwiazda zna miejsca na wszystkie nazwy, które się przy niej mieszczą
      for (const s of stars) s.spots = new Map(firms.map((_, i) => [i, spotFor(s.x, s.y, i, s)]).filter(([, sp]) => sp));
    } else {
      // Każda firma ma swoją gwiazdę, równo po całym pasie (spread), a nazwa trafia tam, gdzie się mieści; firma bez
      // miejsca na podpis świeci bez nazwy i daje się odkryć (nazwę pokazuje kafelek). Wcześniej najpierw szukaliśmy
      // miejsca na podpis i gwiazdy zbijały się w kupki tam, gdzie było go dużo (17.12)
      stars.push(...spread(firms.length).map(blank));
      const open = shuffle(stars, rand);
      for (const i of order) {
        let hit = null;
        for (const lines of [1, 2]) {
          for (const s of open) {
            const spot = spotFor(s.x, s.y, i, s, lines);
            if (spot) {
              hit = [s, spot];
              break;
            }
          }
          if (hit) break;
        }
        const [s, spot] = hit || [open[0], null];
        if (!s) break;
        open.splice(open.indexOf(s), 1);
        s.firm = i;
        if (spot) s.spots.set(i, spot);
      }
      stars = stars.filter((s) => s.firm !== undefined);
    }
    el.firms.replaceChildren(
      ...stars.map((s) => {
        s.el = document.createElement('span');
        // pierścień zbadanej tylko z myszą: w układzie telefonu nazwy krążą po gwiazdach i pierścień nic by nie znaczył
        s.el.className = explore && found.includes(s.firm) ? 'gx-f gx-done' : 'gx-f';
        s.el.style.cssText = `left:${s.x.toFixed(1)}px;top:${s.y.toFixed(1)}px`;
        s.label = s.el.appendChild(document.createElement('b'));
        return s.el;
      }),
    );
    root.dataset.firms = stars.length;
    root.dataset.named = new Set(stars.flatMap((s) => [...s.spots.keys()])).size;
    pas();
    // nowe rozstawienie w trakcie finału albo po nim: od razu stan końcowy na nowych miejscach (miejsce gwiazdy 23 od nowa)
    if (finale && explore) {
      route();
      job = null;
      endState();
    }
    syncFlares();
    syncProbe();
  }

  // Pas Timelly za „Oni już są w Timelly” (--p2 w promo.css, ~3 s po kolei): gwiazdy salonów zjeżdżają (--f) w luźny znak
  // Timelly z gwiazd jak logo (shared.tsx LogoMark): pierścień otwarty u góry, u podstawy klawisza puste miejsce, w którym staje
  // księżyc (biała tarcza stopera, promo.css .gwiazda) jako gwiazda 23 (strzałka Mateusza, 17.12). Linie łączą się po kolei od
  // drugiego końca aż do 23 (--l), potem od 23 zapala się czubek jak miecz świetlny i migocze jak słaby prąd (.gx-prad, --kl),
  // na końcu gwiazda czubka (.gx-czubek, --kz) i podpis „PAS TIMELLY” w środku (.gx-pas-podpis). Kamera (.gx-fly) obraca się
  // lekko (TILT3) i przybliża wokół jądra. Miejsca liczymy na ekranie (z dala od napisu .s3) i odwracamy przez kamerę do układu
  // gwiazd. Za „Tu jest miejsce” (--p3 → --g) kamera dojeżdża z 23 do kropki „OBIEKT 23” nad napisem .s4. Bez miejsca zostaje napis.
  function pas() {
    belt = null;
    el.pas?.remove();
    const g = geo;
    const s3 = scene.querySelector('.s3');
    const done = (on) => {
      scene.toggleAttribute('data-bez-pasa', !on);
      for (const v of ['--c3r', '--c3k', '--c4x', '--c4y', '--c4k']) if (!on) root.style.removeProperty(v);
    };
    if (reduce || !s3 || !cover || stars.length < 4) return done(false);
    const rand = mulberry32(SEED + 13);
    const phone = phoneMq.matches;
    // kształt w promieniach pierścienia: 0. to miejsce 23 przy 44° (od godziny 12 zgodnie z zegarem), dalej salony nierówno do
    // 350°, ostatni salon to czubek klawisza, prawie promieniście od 23
    const ringN = Math.min(8, stars.length - 1);
    const step = (350 - 44) / ringN;
    const at = (deg, r) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)];
    const a23 = 44 + (rand() - 0.5) * step * 0.3;
    const shape = [at(a23, 0.86 + rand() * 0.28)];
    for (let i = 1; i <= ringN; i++) shape.push(at(44 + i * step + (rand() - 0.5) * step * 0.45, 0.86 + rand() * 0.28));
    shape.push(at(a23 - 5 + (rand() - 0.5) * 6, 1.62));
    const n = shape.length - 1; // miejsca salonów (bez 23)
    const salons = (opts.salons || []).filter((i) => firms[i]);
    // nazwy przy gwiazdach tylko na komputerze (na telefonie salony wymienia napis); bez miejsca na nie pas bez nazw
    let nameW = phone ? 0 : Math.max(0, ...salons.map((i) => widths[i]?.w || 0));
    // loga nad napisem płyną (offRect), więc liczy się ich pole, a nie treść
    const texts = [...s3.children].filter((c) => c.offsetWidth).map((c) => toBox(c.classList.contains('loga') ? offRect(c) : ink(c)));
    const edge = phone ? 12 : 24;
    const fits = (x0, y0, R) => {
      // księżyc z „23” nad nim
      const z = [x0 + shape[0][0] * R, y0 + shape[0][1] * R];
      const boxes = [{ x0: z[0] - 16, x1: z[0] + 16, y0: z[1] - 38, y1: z[1] + 16 }];
      for (let j = 1; j <= n; j++) {
        const x = x0 + shape[j][0] * R;
        const y = y0 + shape[j][1] * R;
        boxes.push({ x0: x - 8, x1: x + 8, y0: y - 8, y1: y + 8 });
        if (nameW) boxes.push(shape[j][0] >= 0 ? { x0: x + 10, x1: x + 16 + nameW, y0: y - 9, y1: y + 9 } : { x0: x - 16 - nameW, x1: x - 10, y0: y - 9, y1: y + 9 });
      }
      return boxes.every((b) => b.x0 >= edge && b.x1 <= g.w - edge && b.y0 >= g.top + 12 && b.y1 <= g.h - 16 && !texts.some((t) => overlap(b, t, 28)));
    };
    // środek pierścienia możliwie blisko ulubionego miejsca: na komputerze prawa część nad pasem, na telefonie nad napisem
    const textTop = texts.length ? Math.min(...texts.map((t) => t.y0)) : g.h;
    const pref = phone ? [g.w / 2, g.top + (textTop - g.top) * 0.5] : [g.w * 0.66, g.top + (g.h - g.top) * 0.42];
    const grid = [];
    for (let y = g.top; y < g.h; y += 12) for (let x = 0; x < g.w; x += 12) grid.push([x, y, Math.hypot(x - pref[0], y - pref[1])]);
    grid.sort((a, b) => a[2] - b[2]);
    let O = null;
    let R = 0;
    for (const w of nameW ? [nameW, 0] : [0]) {
      nameW = w;
      for (R = Math.min(phone ? g.w * 0.3 : 170, phone ? 130 : g.h * 0.2); R >= (phone ? 50 : 70) && !O; R -= 6) O = grid.find(([x, y]) => fits(x, y, R)) || null;
      if (O) break;
    }
    if (!O) return done(false);
    R += 6;
    const Z = [O[0] + shape[0][0] * R, O[1] + shape[0][1] * R]; // miejsce 23 na ekranie
    // kamera: obrót TILT3 i skala k wokół jądra c, przesunięcie t; back: ekran → układ gwiazd
    const c = [g.cx, g.cy];
    const th = (TILT3 * Math.PI) / 180;
    const [cs, sn] = [Math.cos(th), Math.sin(th)];
    const back = ([x, y], k, t = [0, 0]) => {
      const dx = (x - c[0] - t[0]) / k;
      const dy = (y - c[1] - t[1]) / k;
      return [c[0] + dx * cs + dy * sn, c[1] - dx * sn + dy * cs];
    };
    // rogi ekranu muszą zostać na płótnach gwiazd (z zapasem na ich dryf), inaczej w rogu widać czarny klin
    const covered = (k, t) =>
      [[0, 0], [g.w, 0], [0, g.h], [g.w, g.h]].every((v) => {
        const [x, y] = back(v, k, t);
        return x > -MARGIN + 16 && x < cover.w - MARGIN - 16 && y > -MARGIN + 16 && y < cover.h - MARGIN - 16;
      });
    let k3 = 1.08;
    while (k3 < 2 && !covered(k3)) k3 += 0.02;
    const qs = shape.map(([u, v]) => back([O[0] + u * R, O[1] + v * R], k3)); // qs[0]: miejsce 23
    // gwiazdy salonów do najbliższych miejsc, a gdy ich brakuje (telefon: gwiazdy bez stałych firm), dowolne
    const pool = [...stars];
    const isSalon = (s) => salons.includes(s.firm);
    belt = qs.slice(1).map((q) => {
      const cands = pool.some(isSalon) ? pool.filter(isSalon) : pool;
      const s = cands.reduce((a, b) => (Math.hypot(b.x - q[0], b.y - q[1]) < Math.hypot(a.x - q[0], a.y - q[1]) ? b : a));
      pool.splice(pool.indexOf(s), 1);
      return { s, q, name: isSalon(s) ? firms[s.firm].name : '' };
    });
    const rest = salons.filter((i) => !belt.some((b) => b.s.firm === i));
    for (const b of belt) if (!b.name && rest.length) b.name = firms[rest.shift()].name;
    belt.forEach(({ s, q, name }, j) => {
      s.pas = true;
      s.el.classList.add('gx-w-pasie');
      s.el.style.setProperty('--bx', (q[0] - s.x).toFixed(1) + 'px');
      s.el.style.setProperty('--by', (q[1] - s.y).toFixed(1) + 'px');
      s.el.style.setProperty('--j', (0.75 + rand() * 0.6).toFixed(2)); // różne jasności jak w gwiazdozbiorze
      s.el.appendChild(document.createElement('i')).className = 'gx-blask';
      if (nameW && name) {
        const label = s.el.appendChild(document.createElement('i'));
        label.className = 'gx-nazwa';
        label.dataset.side = shape[j + 1][0] >= 0 ? 'r' : 'l';
        label.appendChild(document.createElement('span')).textContent = name;
      }
    });
    belt[n - 1].s.el.classList.add('gx-czubek');
    const px = (v) => v.toFixed(1) + 'px';
    // linie pierścienia rysują się po kolei (--l) od drugiego końca do 23, z przerwą przy każdej gwieździe (przy 23 poza jej
    // pierścieniem)
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'gx-pas-linie');
    svg.style.setProperty('--n', ringN);
    const seg = (a, b, i, gb) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < gb + 10) return;
      const [ux, uy] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const p = svg.appendChild(document.createElementNS(NS, 'path'));
      p.setAttribute('d', `M${(a[0] + 6 * ux).toFixed(1)} ${(a[1] + 6 * uy).toFixed(1)}L${(b[0] - gb * ux).toFixed(1)} ${(b[1] - gb * uy).toFixed(1)}`);
      p.style.setProperty('--len', (L - 6 - gb).toFixed(1) + 'px');
      p.style.setProperty('--i', i);
    };
    for (let j = ringN; j >= 1; j--) seg(qs[j], qs[j - 1], ringN - j, j === 1 ? 17 : 6);
    el.firms.prepend(svg);
    el.pas = svg;
    // czubek: od pierścienia 23 do gwiazdy czubka, pod gwiazdami
    const [a, b] = [qs[0], qs[n]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const beam = document.createElement('i');
    beam.className = 'gx-prad';
    Object.assign(beam.style, {
      left: px(a[0] + ((b[0] - a[0]) * 17) / L),
      top: px(a[1] + ((b[1] - a[1]) * 17) / L),
      width: px(Math.max(0, L - 23)),
      rotate: ((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI).toFixed(1) + 'deg',
    });
    svg.after(beam);
    // „PAS TIMELLY” w pustym środku pierścienia, jeśli mieści się między gwiazdami i nie wchodzi na napis
    const cap = el.firms.appendChild(document.createElement('i'));
    cap.className = 'gx-nazwa gx-pas-podpis';
    const cw = cap.appendChild(Object.assign(document.createElement('span'), { textContent: 'PAS TIMELLY' })).offsetWidth;
    if (cw / 2 + 12 > R * 0.86 - 8 || texts.some((t) => overlap({ x0: O[0] - cw / 2, x1: O[0] + cw / 2, y0: O[1] - 8, y1: O[1] + 8 }, t, 12))) cap.remove();
    else [cap.style.left, cap.style.top] = back(O, k3).map(px);
    // ekran 4: miejsce 23 dojeżdża do kropki „OBIEKT 23” (T4) z przybliżeniem m, ile się da bez wyjścia poza płótna
    const dotEl = scene.querySelector('.s4 .obiekt i');
    let m = 1;
    let t4 = [0, 0];
    if (dotEl) {
      const r = offRect(dotEl);
      const T4 = [r.x + r.w / 2, r.y + r.h / 2];
      for (m = 1.6; m > 1.05; m -= 0.1) {
        t4 = [T4[0] - c[0] - m * (Z[0] - c[0]), T4[1] - c[1] - m * (Z[1] - c[1])];
        if (covered(k3 * m, t4)) break;
      }
      if (m <= 1.05) [m, t4] = [1, [T4[0] - Z[0], T4[1] - Z[1]]];
    }
    root.style.setProperty('--c3r', TILT3 + 'deg');
    root.style.setProperty('--c3k', k3.toFixed(3));
    root.style.setProperty('--c4x', px(t4[0]));
    root.style.setProperty('--c4y', px(t4[1]));
    root.style.setProperty('--c4k', (k3 * m).toFixed(3));
    // księżyc (promo.css .gwiazda) idzie tą samą drogą co miejsce 23: d3 = miejsce względem jądra
    scene.style.setProperty('--d3x', px(Z[0] - c[0]));
    scene.style.setProperty('--d3y', px(Z[1] - c[1]));
    scene.style.setProperty('--t4x', px(t4[0]));
    scene.style.setProperty('--t4y', px(t4[1]));
    scene.style.setProperty('--m4', m.toFixed(3));
    root.dataset.pas = `${n}@${Math.round(O[0])},${Math.round(O[1])} R${R} k${k3.toFixed(2)} m${m.toFixed(1)}${cap.isConnected ? ' +podpis' : ''}`;
    done(true);
  }

  function later(ms, fn) {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  }

  // podpis gwiazdy (układ .gx-near) pod kafelkiem albo pod gwiazdą 23 (układ sceny); zapas na dryf warstwy
  const underCard = (b) => [card, box23].some((r) => r && overlap(b, r, cls.drift[0] + 8, cls.drift[1] + 8));

  function light(s, spot) {
    if (spot) {
      s.label.textContent = spot.text;
      s.el.dataset.side = spot.side;
    }
    s.el.classList.toggle('gx-named', !!spot && s !== aimed && !underCard(spot.box));
    s.el.classList.add('gx-lit');
  }

  // Fala: nazwy po kolei z kolejki (ta, która teraz nie ma czystego miejsca, czeka w kolejce na następną falę), do tego
  // gwiazdy bez nazwy. Gwiazdy jednej fali leżą daleko od siebie i od tych, które jeszcze świecą albo gasną; podpisy nie
  // stykają się z innymi widocznymi, nie stoją w jednym rzędzie i nie wchodzą pod kartę.
  function wave() {
    const waves = explore ? WAVES.mouse : WAVES.calm;
    const [n, k0] = waves[waveNo++ % waves.length];
    const k = progress() > MOVED ? 0 : k0; // dalej niż pierwszy ekran: same gwiazdy, bez nazw
    // za „Oni już są w Timelly” mrugają tylko gwiazdy pasa (reszta zgasła)
    const pool = belt && progress2() > 0.01 ? belt.map((b) => b.s) : stars;
    const now = performance.now();
    const shown = stars.filter((s) => s.until > now);
    const picked = [];
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    // od gwiazd poprzedniej fali, które już gasną, wystarczy połowa odstępu
    const free = (s) => s !== aimed && s.until <= now && picked.every((p) => dist(p.s, s) >= cls.far) &&
      shown.every((o) => dist(o, s) >= (o.dim > now ? cls.far : cls.far / 2));
    const labels = () => [...shown.filter((s) => s.spot).map((s) => s.spot.box), ...picked.filter((p) => p.spot).map((p) => p.spot.box)];
    // dwa podpisy blisko siebie na prawie tej samej wysokości czytają się jak rząd menu
    const clean = (b) => !underCard(b) && labels().every((o) => !overlap(b, o, ...LABEL_GAP) && !overlap(b, { ...o, y0: o.y0 + 4, y1: o.y1 - 4 }, 320, 0));
    // kilka nazw zapasu: pod koniec rundy jedna czy dwie zostałyby zablokowane przez świecące gwiazdy. Następna runda
    // dochodzi z tyłu kolejki, a firmy pokazane niedawno idą na jej koniec. Gdy nazw z miejscem jest mało, dopiero przy
    // połowie kolejki: dokładanie co falę samej pokazanej firmy dawałoby stałą pętlę w tej samej kolejności
    const homes = firms.map((_, i) => i).filter((i) => stars.some((s) => s.spots.has(i)));
    if (queue.length < Math.min(k + 4, homes.length / 2)) {
      queue.push(...shuffle(homes.filter((i) => !queue.includes(i)), pick).sort((p, q) => recent.includes(p) - recent.includes(q)));
    }
    for (let q = 0; picked.length < k && q < queue.length; q++) {
      const i = queue[q];
      if (lastWave.includes(i)) continue;
      const options = pool.filter((s) => s.spots.has(i) && free(s) && clean(s.spots.get(i).box));
      if (!options.length) continue;
      const s = options[Math.floor(pick() * options.length)];
      picked.push({ s, spot: s.spots.get(i), firm: i });
      queue.splice(q--, 1);
    }
    while (picked.length < n) {
      const options = pool.filter(free);
      if (!options.length) break;
      picked.push({ s: options[Math.floor(pick() * options.length)], spot: null });
    }
    if (!picked.length) {
      tickTimer = setTimeout(wave, 1000);
      return;
    }
    // fala bez nazw nie zeruje pamięci: inaczej po niej mogłaby wrócić ta sama firma
    const named = picked.filter((p) => p.spot).map((p) => p.firm);
    if (named.length) {
      lastWave = named;
      recent = [...named, ...recent].slice(0, 8);
    }
    // najpierw bez nazwy, potem z nazwą; niemal razem, z przesunięciem 0,2–0,5 s, bo co do klatki wygląda sztucznie
    picked.sort((p, q) => !!p.spot - !!q.spot);
    let t = 0;
    picked.forEach(({ s, spot }, j) => {
      if (j) t += 200 + pick() * 300;
      s.spot = spot;
      s.dim = now + t + RISE + HOLD;
      s.until = s.dim + FADE + 400; // zapas na spóźnione liczniki: podpis jeszcze gaśnie
      later(t, () => light(s, spot));
      later(t + RISE + HOLD, () => s.el.classList.remove('gx-lit'));
    });
    // następna fala, gdy ta zaczyna gasnąć, czasem po chwili ciszy; bez myszy dopiero, gdy prawie zgaśnie
    const pause = explore ? (pick() < 0.3 ? FADE + 800 + pick() * 1200 : pick() * 900) : FADE * 0.5 + pick() * 1000;
    tickTimer = setTimeout(wave, t + RISE + HOLD + pause);
  }

  function stopFlares() {
    clearTimeout(tickTimer);
    tickTimer = 0;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    for (const s of stars) {
      s.until = 0;
      s.el?.classList.remove('gx-lit', 'gx-named');
    }
  }

  // Fale na każdym ekranie sceny (zbadane i wybrane gwiazdy dalej mrugają), na ekranie i w widocznej karcie; bez ruchu
  // gwiazdy stoją
  function syncFlares() {
    const on = running && !reduce && stars.length > 0 && !playing;
    if (on && !tickTimer) tickTimer = setTimeout(wave, 1800);
    else if (!on && tickTimer) stopFlares();
  }

  // Najbliższa gwiazda pod kursorem. Gwiazdy dryfują z warstwą .gx-near, więc jej położenie z chwili zdarzenia.
  function starAt(cx, cy) {
    const r = el.near.getBoundingClientRect();
    let best = null;
    let bd = solo ? HIT_TOUCH : HIT;
    for (const s of stars) {
      const d = Math.hypot(r.left + s.x - cx, r.top + s.y - cy);
      if (d <= bd) [best, bd] = [s, d];
    }
    return best;
  }

  // Celownik na gwieździe, a jej firma na kafelku (nowa firma wjeżdża na kafelek od nowa)
  function aim(s) {
    if (s === aimed) return;
    aimed?.el.classList.remove('gx-aim');
    aimed = s;
    // dryf warstwy stoi, póki celownik jest na gwieździe: nie zjeżdża z niej
    root.classList.toggle('gx-hold', !!s);
    probe.classList.toggle('gx-celuje', !!s);
    if (!s) return;
    s.el.classList.add('gx-aim');
    const r = el.near.getBoundingClientRect();
    const sr = scene.getBoundingClientRect();
    pr.cel.style.translate = `${r.left - sr.left + s.x}px ${r.top - sr.top + s.y}px`;
    replay(pr.cel, 'gx-go');
    if (s.firm !== shown) {
      fillCard(s.firm);
      replay(pr.karta, 'gx-nowa');
    }
    // podpis tej gwiazdy gaśnie: jej nazwa jest na kafelku
    s.el.classList.remove('gx-named');
  }

  // najechanie myszą odkrywa gwiazdę: na komputerze nic nie trzeba klikać
  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    lastXY = [e.clientX, e.clientY];
    if (moveRaf) return;
    moveRaf = requestAnimationFrame(() => {
      moveRaf = 0;
      const s = starAt(...lastXY);
      aim(s);
      if (s) discover(s);
    });
  };
  const onLeave = () => aim(null);
  // w trybie samej galaktyki odkrywa stuknięcie (stuknięcie obok zdejmuje celownik); linki i przyciski strony działają jak dotąd
  const onClick = (e) => {
    if (e.target.closest?.('a, button, input, select, textarea, label')) return;
    const s = starAt(e.clientX, e.clientY);
    aim(s);
    if (s) discover(s);
  };

  function closeProbe() {
    cancelAnimationFrame(moveRaf);
    moveRaf = 0;
    aim(null);
  }

  // Kafelek i nasłuchy tylko na samej górze sceny, na ekranie i w widocznej karcie przeglądarki
  function syncProbe() {
    const on = explore && running && stars.length > 0 && progress() <= MOVED;
    if (on === listening) return;
    listening = on;
    probe.hidden = !on;
    const m = on ? 'addEventListener' : 'removeEventListener';
    scene[m]('pointermove', onMove);
    scene[m]('pointerleave', onLeave);
    scene[m]('click', onClick);
    if (!on) closeProbe();
  }

  function finLater(ms, fn) {
    const t = setTimeout(() => {
      fin.delete(t);
      fn();
    }, ms);
    fin.add(t);
  }

  // kawałki po ~6 ms, między nimi przeglądarka rysuje klatki; liczniki w fin, więc endState() i destroy() je zatrzymują
  function chunks(it, done) {
    const t0 = performance.now();
    while (performance.now() - t0 < 6) if (it.next().done) return done?.();
    finLater(0, () => chunks(it, done));
  }

  // Świt: drugie przebarwienie tego samego zdjęcia na wierzchu zimnego, w tej samej warstwie (dryfują razem).
  // el.warm to generator malowania (zaczęty raz na układ płócien): finał maluje kawałkami, endState() kończy od razu
  function warm() {
    if (!el.warm) {
      const glow = document.createElement('canvas');
      const detail = document.createElement('canvas');
      glow.className = 'gx-glow gx-ciepla';
      detail.className = 'gx-detail gx-ciepla';
      el.photo.append(glow, detail);
      el.warm = paintPhoto(detail, glow, photo, SWIT);
    }
    return el.warm;
  }

  // Ciężka część finału (piksele świtu, siatka miejsc gwiazdy 23): w finale liczy się kawałkami w pierwszych klatkach,
  // a nie w klatce najechania na ostatnią gwiazdę (przy 2560×1300 to ~80 ms naraz)
  function* prep() {
    yield* warm();
    yield* place23();
  }

  // Odkrycie: najechanie myszą (w trybie samej galaktyki stuknięcie palcem). Liczba na kafelku przeskakuje i błyska
  function discover(s) {
    if (found.includes(s.firm)) return;
    found.push(s.firm);
    s.el.classList.add('gx-done');
    fillCard(s.firm);
    pr.licz.querySelector('b').classList.add('gx-blysk');
    if (found.length === firms.length && !finale) startFinale();
  }

  // Gwiazda 23 na wolnym niebie: poza całym pasem kolumny tekstu z zapasem (nad, pod albo tuż obok nagłówka, opisu
  // i przycisku czytała się jak ich dopisek), tarczą (całym jej kwadratem), paskiem, podpowiedzią, kafelkiem i pastylką,
  // nie na gwieździe firmy (odnośnik zabrałby jej najechanie i kliknięcie); najlepiej też bez jasnej gwiazdy pod literami.
  // Z dobrych miejsc najpustsze i najdalej od tekstu, przy remisie bliżej jądra. Generator: siatka idzie wiersz po wierszu
  function* place23() {
    const g = geo;
    const n = firms.length + 1;
    if (!n23) {
      n23 = document.createElement('a');
      n23.className = 'gx-23';
      n23.href = '#termin';
      n23.setAttribute('aria-label', `Obiekt ${n}, wolne miejsce. Twój salon? Wybierz termin spotkania`);
      n23.innerHTML = `<i></i><span><small>OBIEKT ${n} · WOLNE MIEJSCE</small><b>Twój salon?</b></span>`;
      n23.hidden = true;
      scene.insertBefore(n23, probe); // karta firmy rysuje się nad nią
    }
    const k = 13; // od brzegu odnośnika do środka kropki
    const [dx, dy] = cls.drift;
    const dial = { x0: g.cx - g.D / 2, x1: g.cx + g.D / 2, y0: g.cy - g.D / 2, y1: g.cy + g.D / 2 };
    const col = column(g.texts);
    const colGap = 2 * cls.textGap;
    // gwiazdy firm i jasne gwiazdy dryfują z warstwą: z zapasem
    const under = (list, b) => list.some((d) => d.x > b.x0 - dx - 8 && d.x < b.x1 + dx + 8 && d.y > b.y0 - dy - 8 && d.y < b.y1 + dy + 8);
    const search = function* (w, h, clear) {
      let best = null;
      for (let y = g.top + h / 2; y < g.h - h / 2; y += 6) {
        yield;
        for (let x = k; x < g.w - k; x += 12) {
          for (const side of ['r', 'l']) {
            const x0 = side === 'r' ? x - k : x + k - w;
            const b = { x0, x1: x0 + w, y0: y - h / 2, y1: y + h / 2 };
            if (b.x0 < col.x1 + colGap && b.x1 > col.x0 - colGap) continue;
            // isFree dolicza zapas na dryf warstwy, a gwiazda 23 stoi w miejscu
            if (!isFree({ x0: b.x0 + dx, x1: b.x1 - dx, y0: b.y0 + dy, y1: b.y1 - dy }) || overlap(b, dial, 12) || (g.hint && b.y1 > g.hint.y - 12)) continue;
            if (under(stars, b) || (clear && under(dots, b))) continue;
            const score = Math.min(150, ...stars.map((s) => Math.hypot(s.x - x, s.y - y))) + Math.min(120, ...g.texts.map((r) => gap(b, toBox(r)))) - Math.hypot(x - g.cx, y - g.cy) / 20;
            if (!best || score > best.score) best = { side, b, score };
          }
        }
      }
      return best;
    };
    // w ciasnym oknie bez linijki „OBIEKT 23 · WOLNE MIEJSCE” (czytniki dostają pełną nazwę z aria-label)
    const fit = function* () {
      for (const short of [false, true]) {
        n23.classList.toggle('gx-krotka', short);
        const was = n23.hidden;
        n23.hidden = false;
        const w = n23.offsetWidth;
        const h = n23.offsetHeight;
        n23.hidden = was;
        const best = (yield* search(w, h, true)) || (yield* search(w, h, false));
        if (best) return best;
      }
      return null;
    };
    const best = yield* fit();
    box23 = best && best.b;
    n23.dataset.side = best ? best.side : '';
    if (best) n23.style.translate = `${best.b.x0}px ${best.b.y0}px`;
    sync23();
  }

  // gwiazda 23 tylko na samej górze sceny (od 1/25 ruchu podpisy gwiazd już zgasły), bez miejsca jej nie ma
  function sync23() {
    if (n23) n23.hidden = !shown23 || !box23 || progress() * 25 >= 1;
  }

  // Trasa wyprawy: odcinki między gwiazdami w kolejności odkrywania, z przerwą przy kropkach jak na mapie nieba
  function drawRoute(animate) {
    el.route?.remove();
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', animate ? 'gx-trasa' : 'gx-trasa gx-rys gx-cicho');
    // przy kolumnie tekstu linie miękko gasną (dwa pasy maski, przezroczysty tylko ich wspólny prostokąt): przy badaniu
    // skokami po całym niebie trasa robiła pajęczynę za nagłówkiem i opisem
    const c = column(geo.texts);
    const [m, soft] = [24, 56];
    svg.style.maskImage =
      `linear-gradient(90deg, #000 ${c.x0 - m - soft}px, #0000 ${c.x0 - m}px, #0000 ${c.x1 + m}px, #000 ${c.x1 + m + soft}px),` +
      `linear-gradient(#000 ${c.y0 - m - soft}px, #0000 ${c.y0 - m}px, #0000 ${c.y1 + m}px, #000 ${c.y1 + m + soft}px)`;
    const pts = found.map((f) => stars.find((s) => s.firm === f)).filter(Boolean);
    const step = 1400 / Math.max(1, pts.length - 1);
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const L = Math.hypot(b.x - a.x, b.y - a.y);
      if (L < 20) continue;
      const [ux, uy] = [(b.x - a.x) / L, (b.y - a.y) / L];
      const p = svg.appendChild(document.createElementNS(NS, 'path'));
      p.setAttribute('d', `M${(a.x + 7 * ux).toFixed(1)} ${(a.y + 7 * uy).toFixed(1)}L${(b.x - 7 * ux).toFixed(1)} ${(b.y - 7 * uy).toFixed(1)}`);
      p.style.setProperty('--len', (L - 14).toFixed(1) + 'px');
      p.style.transitionDelay = Math.round((i - 1) * step) + 'ms';
    }
    el.firms.prepend(svg);
    el.route = svg;
  }

  function route() {
    expedition = found.map((f) => stars.find((s) => s.firm === f)).filter(Boolean).map((s) => [(s.x - geo.cx) / geo.D, (s.y - geo.cy) / geo.D]);
  }

  function startFinale() {
    finale = true;
    route();
    job = prep();
    if (reduce) {
      finLater(0, () => chunks(job, endState));
      return;
    }
    playing = true;
    stopFlares(); // fale czekają do końca finału
    const g = geo;
    finLater(0, () => chunks(job));
    root.classList.add('gx-zmiana');
    drawRoute(true);
    // fala zaczyna się pod białą tarczą i przechodzi przez całe okno
    const R = Math.max(...[[0, 0], [g.w, 0], [0, g.h], [g.w, g.h]].map(([x, y]) => Math.hypot(x - g.cx, y - g.cy)));
    const fala = el.scrim.insertAdjacentElement('beforebegin', document.createElement('i'));
    fala.className = 'gx-fala';
    fala.style.cssText = `left:${g.cx}px;top:${g.cy}px;--s:${(R / 150).toFixed(2)}`;
    finLater(FIN.fala, () => {
      finish(job); // zwykle gotowe dawno; na wolnym komputerze dokańczamy tutaj, przed świtem i gwiazdą 23
      fala.classList.add('gx-go');
      // gwiazdy zapalają się, gdy dochodzi do nich fala; nazwy tylko tam, gdzie nie wchodzą na siebie, pod kartę
      // ani pod gwiazdę 23
      const boxes = [];
      for (const s of [...stars].sort((p, q) => Math.hypot(p.x - g.cx, p.y - g.cy) - Math.hypot(q.x - g.cx, q.y - g.cy))) {
        const spot = s.spots.get(s.firm);
        const named = spot && !underCard(spot.box) && boxes.every((o) => !overlap(spot.box, o, ...LABEL_GAP));
        if (named) boxes.push(spot.box);
        finLater(150 + (Math.hypot(s.x - g.cx, s.y - g.cy) / R) * 1500, () => light(s, named ? spot : null));
      }
    });
    finLater(FIN.swit, () => root.classList.add('gx-swit'));
    finLater(FIN.rys, () => el.route.classList.add('gx-rys'));
    finLater(FIN.n23, () => {
      shown23 = true;
      sync23();
      void n23.offsetWidth;
      n23.classList.add('gx-jest');
      if (aimed?.firm !== shown) fillCard(-1); // puenta na kafelku, chyba że celownik stoi na gwieździe
    });
    finLater(FIN.gas, () => {
      for (const s of stars) s.el.classList.remove('gx-lit');
      el.route.classList.add('gx-cicho');
    });
    finLater(FIN.koniec, endState);
  }

  // Stan po finale bez animacji: świt, przygaszona trasa, gwiazda 23 (gdy jest dla niej miejsce) i puenta na kafelku.
  // Koniec finału, a także zmiana rozmiaru i przebudowa w trakcie albo po nim (wtedy finał od razu kończy się
  // w tym stanie)
  function endState() {
    for (const t of fin) clearTimeout(t);
    fin.clear();
    playing = false;
    root.classList.remove('gx-zmiana');
    root.querySelector('.gx-fala')?.remove();
    // po zmianie układu (place) job jest pusty: miejsce gwiazdy 23 od nowa; na końcu finału gotowe, nic się nie liczy
    job ||= prep();
    finish(job);
    root.classList.add('gx-swit');
    // zimne przebarwienie już niewidoczne: zwalniamy pamięć jego płócien (samo ukrycie jej nie oddawało)
    el.detail.width = el.detail.height = el.glow.width = el.glow.height = 0;
    drawRoute(false);
    for (const s of stars) s.el.classList.remove('gx-lit');
    shown23 = true;
    n23.classList.add('gx-jest');
    if (aimed?.firm !== shown) fillCard(-1);
    sync23();
    syncFlares();
  }

  function generate(img) {
    const t0 = performance.now();
    const rand = mulberry32(SEED);
    finish(paintPhoto(el.detail, el.glow, img));
    layout();
    const g = geo;

    // Płótna gwiazd pokrywają cały ekran urządzenia, żeby zmiana rozmiaru okna nie wymagała generowania od nowa
    const cssW = Math.max(g.w, screen.width) + MARGIN * 2;
    const cssH = Math.max(g.h, screen.height) + MARGIN * 2;
    // dwa przebarwienia zdjęcia: zimne i świt za „Tu jest miejsce” (prime)
    const budgetLeft = cls.budget - 2 * el.detail.width * el.detail.height * 1.01;
    cover = { w: cssW, h: cssH };
    const dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(budgetLeft / (2 * cssW * cssH)));
    const far = el.far.getContext('2d');
    const near = el.nearCanvas.getContext('2d');
    for (const c of [el.far, el.nearCanvas]) {
      c.width = Math.round(cssW * dpr);
      c.height = Math.round(cssH * dpr);
      Object.assign(c.style, { width: cssW + 'px', height: cssH + 'px', left: -MARGIN + 'px', top: -MARGIN + 'px' });
    }
    far.scale(dpr, dpr);
    near.scale(dpr, dpr);

    const farCount = Math.round((cssW * cssH) / cls.farDensity);
    for (let i = 0; i < farCount; i++) {
      const r = rand();
      drawStar(far, rand() * cssW, rand() * cssH, 0.35 + 0.55 * r * r, 0.12 + 0.5 * Math.pow(rand(), 3), STAR_COLORS[(rand() * 5) | 0]);
    }
    dots = [];
    for (let i = 0; i < cls.near; i++) {
      const x = rand() * cssW;
      const y = rand() * cssH;
      drawStar(near, x, y, 0.55 + 0.45 * rand(), 0.35 + 0.35 * rand(), STAR_COLORS[(rand() * 5) | 0], 3);
      dots.push({ x: x - MARGIN, y: y - MARGIN });
    }

    const frag = document.createDocumentFragment();
    // migoczące gwiazdy tylko w wolnym polu, żeby nie mrugały przy nagłówku i przycisku
    for (let i = 0, tries = 0; i < cls.twinkles && tries < 500; tries++) {
      const x = rand() * g.w;
      const y = g.top + rand() * (g.h - g.top);
      if (!isFree({ x0: x, x1: x, y0: y, y1: y })) continue;
      i++;
      dots.push({ x, y });
      const tw = document.createElement('i');
      tw.className = 'gx-tw';
      tw.style.cssText = `left:${x}px;top:${y}px;--d:${7 + rand() * 6}s;--delay:${-rand() * 12}s;--s:${1.6 + rand() * 1.2}px`;
      frag.appendChild(tw);
    }
    el.near.insertBefore(frag, el.firms);
    place();

    root.dataset.ms = Math.round(performance.now() - t0);
    root.classList.add('gx-on');
  }

  // świt za „Tu jest miejsce na Twój salon” (--w w promo.css): ciepłe przebarwienie malowane kawałkami, gdy strona rusza do
  // „Oni już są”; do tego czasu (i bez niego) galaktyka zostaje w kolorach marki
  function prime() {
    if (primed || reduce || !root.classList.contains('gx-on') || root.classList.contains('gx-swit')) return;
    primed = true;
    chunks(warm(), () => root.classList.add('gx-cieple'));
  }

  // Animacje stoją poza ekranem i w ukrytej karcie; za „10 minut” galaktyka zostaje (przybliżona), więc płynie dalej
  function updateRunning() {
    const next = visible && !document.hidden && root.classList.contains('gx-on');
    if (next !== running) {
      running = next;
      root.classList.toggle('gx-paused', !running);
    }
    // strona ruszyła: podpisy i trasa wyprawy gasną (fala z pierwszego ekranu mogła je zapalić)
    root.classList.toggle('gx-ruch', progress() > MOVED);
    // przed kamerą pasa Timelly warstwa zdjęcia bez maski (galaktyka.css, .gx-disk); czubek pasa migocze, póki pas widać,
    // a podpis „PAS TIMELLY” zapala się spokojnie pod koniec przejścia (.gx-prad, .gx-pas-podpis)
    const p2 = progress2();
    root.classList.toggle('gx-bez-maski', p2 > 0.22);
    root.classList.toggle('gx-pas-gra', p2 > 0.76 && progress3() < 0.6);
    root.classList.toggle('gx-pas-jest', p2 > 0.88);
    sync23();
    syncFlares();
    syncProbe();
  }

  function build() {
    const my = ++token;
    clearTimeout(placeTimer);
    for (const t of fin) clearTimeout(t);
    fin.clear();
    playing = false;
    stopFlares();
    closeProbe();
    stars = [];
    belt = null;
    primed = false;
    syncProbe();
    geo = null;
    running = false;
    root.className = '';
    delete root.dataset.ms;
    cls = CLASSES[phoneMq.matches ? 'phone' : 'desktop'];
    explore = (!phoneMq.matches && mouseMq.matches) || solo;
    // bez myszy (telefon, dotyk) niespodzianki nie ma; stan zostaje na powrót myszy
    if (!explore) {
      n23?.remove();
      n23 = box23 = null;
    }
    root.innerHTML =
      `<div class="gx-fly">` +
      `<div class="gx-depth gx-disk" style="--k:${ZOOM.disk};--tilt:${cls.tilt}deg;--a:${cls.photoA}">` +
      `<div class="gx-photo"><canvas class="gx-glow"></canvas><canvas class="gx-detail"></canvas></div><i class="gx-bulge"></i><i class="gx-bulge gx-ciepla"></i></div>` +
      `<div class="gx-depth" style="--k:${ZOOM.far}"><div class="gx-far"><canvas></canvas></div></div>` +
      `<div class="gx-depth" style="--k:${ZOOM.near}"><div class="gx-near"><canvas></canvas>` +
      `<div class="gx-firms" style="font-size:${cls.font}px;line-height:${cls.lineH}px"></div></div></div>` +
      `<div class="gx-scrim"></div></div>`;
    el = {
      photo: root.querySelector('.gx-photo'),
      detail: root.querySelector('.gx-detail'),
      glow: root.querySelector('.gx-glow'),
      bulges: root.querySelectorAll('.gx-bulge'),
      far: root.querySelector('.gx-far canvas'),
      near: root.querySelector('.gx-near'),
      nearCanvas: root.querySelector('.gx-near canvas'),
      firms: root.querySelector('.gx-firms'),
      scrim: root.querySelector('.gx-scrim'),
    };
    const font = `600 ${cls.font}px Manrope`;
    const names = firms.map((f) => f.name);
    const img = new Image();
    img.src = opts.photo(cls.img);
    // szerokości nazw dopiero z wczytanym Manrope (z polskimi literami), inaczej podpisy wychodziłyby poza swoje miejsca;
    // kafelek odkryć mierzony też w IBM Plex Mono
    Promise.all([img.decode(), document.fonts.load(font, names.join('')), document.fonts.load('400 10px "IBM Plex Mono"', 'ZNALEZIONO M31·ANDROMEDA PAS TIMELLY OBIEKT W 0123456789/'), document.fonts.ready])
      .then(() => {
        if (my !== token) return;
        photo = img;
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.font = `${font}, system-ui, sans-serif`;
        const width = (t) => Math.ceil(ctx.measureText(t).width) + 1;
        widths = names.map((name) => {
          let two = null;
          // dwie linie dzielone przy spacji, przy której dłuższa linia jest najkrótsza
          for (let k = name.indexOf(' '); k > 0; k = name.indexOf(' ', k + 1)) {
            const w = Math.max(width(name.slice(0, k)), width(name.slice(k + 1)));
            if (!two || w < two.w) two = { w, text: name.slice(0, k) + '\n' + name.slice(k + 1) };
          }
          return { w: width(name), two };
        });
        generate(img);
        updateRunning();
      })
      .catch(() => {}); // bez zdjęcia strona zostaje jak dziś
  }

  // Zmiana rozmiaru: zdjęcie i przyciemnienie od razu, miejsca firm po chwili spokoju; płócien nie generujemy od nowa
  const ro = new ResizeObserver(() => {
    if (!geo) return;
    closeProbe();
    layout();
    // do nowego rozstawienia świecące podpisy stałyby na starych miejscach, na tekście i tarczy: gasną
    root.classList.add('gx-moving');
    clearTimeout(placeTimer);
    placeTimer = setTimeout(() => {
      layout();
      place();
      root.classList.remove('gx-moving');
    }, 200);
  });
  ro.observe(host);
  if (uklad) ro.observe(uklad);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    updateRunning();
  });
  io.observe(host);
  const onClass = () => build();
  phoneMq.addEventListener('change', onClass);
  mouseMq.addEventListener('change', onClass);
  document.addEventListener('visibilitychange', updateRunning);
  // --p ustawia strona w stylu .scena, na telefonie jeszcze chwilę po końcu przewijania (scena dojeżdża własnym tempem);
  // samo zdarzenie scroll zostawiało galaktykę w stanie z ostatniego ruchu palca i po powrocie na górę fale nie wracały
  const mo = new MutationObserver(updateRunning);
  mo.observe(scene, { attributes: true, attributeFilter: ['style'] });

  // Generujemy dopiero po pierwszym malowaniu strony
  raf = requestAnimationFrame(() => {
    startTimer = setTimeout(build, 0);
  });

  return {
    prime,
    // bez przebudowy płócien (na telefonie trwałaby i mignęła czernią): nowe rozstawienie gwiazd na tym samym niebie
    setSolo(on) {
      if (on === solo) return;
      solo = on;
      explore = (!phoneMq.matches && mouseMq.matches) || solo;
      if (!el.firms) return; // galaktyka jeszcze się buduje: build() weźmie tryb z solo
      if (!explore) {
        n23?.remove();
        n23 = box23 = null;
      }
      if (!geo) return;
      layout();
      place();
      updateRunning();
    },
    destroy() {
      token++;
      cancelAnimationFrame(raf);
      clearTimeout(startTimer);
      clearTimeout(placeTimer);
      stopFlares();
      for (const t of fin) clearTimeout(t);
      explore = false;
      syncProbe();
      closeProbe();
      ro.disconnect();
      io.disconnect();
      phoneMq.removeEventListener('change', onClass);
      mouseMq.removeEventListener('change', onClass);
      document.removeEventListener('visibilitychange', updateRunning);
      mo.disconnect();
      root.remove();
      probe.remove();
      n23?.remove();
      scene.removeAttribute('data-bez-pasa');
      expedition = null;
    },
  };
}

// Świt za „Tu jest miejsce na Twój salon.” (FirmsWall.tsx): to samo zdjęcie M31 i niebo co za stoperem, w tym samym miejscu
// i skali co za „10 minut” (hero), najpierw w kolorach marki, a po play() fala światła od jądra przechodzi przez ekran
// i galaktyka różowieje jak w finale niespodzianki (bez gwiazd firm i badania). Kto przeszedł finał za stoperem, ma galaktykę
// od razu w kolorze świtu (prime), a play() daje rozbłysk, rysuje jego trasę wyprawy i układa ją w pas gwiazd z pustym
// miejscem na 23 („Pas Timelly”, sign). opts: photo(plik) → adres zdjęcia, center() → [x, y] jądra w układzie hosta, gdy galaktyki za
// stoperem nie ma, avoid() → prostokąt napisu { x0, x1, y0, y1 } w układzie hosta, pod którym trasa gaśnie (nieobowiązkowe).
// Płótna malują się kawałkami chwilę po zamontowaniu, żeby nie zabierać klatek pierwszej scenie; zimne zdjęcie zwalnia
// pamięć, gdy świt już stoi.
export function mountDawn(host, opts) {
  const phoneMq = matchMedia(PHONE_QUERY);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = host.appendChild(document.createElement('div'));
  root.className = 'gx-swit-tlo';
  let el = {};
  let cls = null;
  let photo = null;
  let token = 0;
  let want = false; // play() przyszło: świt gra, gdy tylko płótna będą gotowe
  let done = false;
  let znak = null; // pas gwiazd: { from, to, gap, gapAt, canvas, cap }
  let raf = 0;
  const timers = new Set();
  const later = (ms, fn) => {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };
  // średnica tarczy stopera z promo.css (--D): zdjęcie w tej samej skali co za stoperem
  const dial = (w, h) => (phoneMq.matches ? Math.min(w * 0.64, h * 0.28, 340) : Math.min(h * 0.6, w * 0.38, 520));
  // jądro [x, y] i średnica tarczy razy przybliżenie: jak za „10 minut”, żeby kafelek odsłonił galaktykę tam, gdzie została
  const core = (w, h) => {
    const D = dial(w, h);
    return hero ? [w / 2 + hero.ox * D * hero.z, h / 2 + hero.oy * D * hero.z, D * hero.z] : [...opts.center(), D];
  };
  // przezroczysty tylko wspólny prostokąt dwóch pasów maski: linie miękko gasną pod napisem
  const maskFor = (c, m, soft) =>
    `linear-gradient(90deg, #000 ${c.x0 - m - soft}px, #0000 ${c.x0 - m}px, #0000 ${c.x1 + m}px, #000 ${c.x1 + m + soft}px),` +
    `linear-gradient(#000 ${c.y0 - m - soft}px, #0000 ${c.y0 - m}px, #0000 ${c.y1 + m}px, #000 ${c.y1 + m + soft}px)`;

  function layout() {
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    if (!photo || !w) return;
    const [cx, cy, D] = core(w, h);
    const pw = D * cls.photoK;
    const ph = (pw * photo.naturalHeight) / photo.naturalWidth;
    Object.assign(el.photo.style, { width: pw + 'px', height: ph + 'px', left: cx - pw / 2 + 'px', top: cy - ph / 2 + 'px' });
    for (const b of el.bulges) Object.assign(b.style, { width: D * 3.2 + 'px', height: D * 1.5 + 'px', left: cx - D * 1.6 + 'px', top: cy - D * 0.75 + 'px' });
    // gotowy pas na nowe miejsce nad napisem (w trakcie układania dokończy się już na nowym)
    if (znak && !raf) settle();
  }

  function* paint(img) {
    yield* paintPhoto(el.detail, el.glow, img);
    yield* paintPhoto(el.warmDetail, el.warmGlow, img, SWIT);
    const rand = mulberry32(SEED + 7);
    const cssW = Math.max(host.offsetWidth, screen.width);
    const cssH = Math.max(host.offsetHeight, screen.height);
    const dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt((phoneMq.matches ? 1.5e6 : 4e6) / (cssW * cssH)));
    const c = el.sky;
    c.width = Math.round(cssW * dpr);
    c.height = Math.round(cssH * dpr);
    Object.assign(c.style, { width: cssW + 'px', height: cssH + 'px' });
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const far = Math.round((cssW * cssH) / cls.farDensity);
    for (let i = 0; i < far; i++) {
      const r = rand();
      drawStar(ctx, rand() * cssW, rand() * cssH, 0.35 + 0.55 * r * r, 0.12 + 0.5 * Math.pow(rand(), 3), STAR_COLORS[(rand() * 5) | 0]);
    }
    for (let i = 0; i < cls.near; i++) drawStar(ctx, rand() * cssW, rand() * cssH, 0.55 + 0.45 * rand(), 0.35 + 0.35 * rand(), STAR_COLORS[(rand() * 5) | 0], 3);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < cls.twinkles; i++) {
      const tw = document.createElement('i');
      tw.className = 'gx-tw';
      tw.style.cssText = `left:${rand() * 100}%;top:${rand() * 100}%;--d:${7 + rand() * 6}s;--delay:${-rand() * 12}s;--s:${1.6 + rand() * 1.2}px`;
      frag.appendChild(tw);
    }
    root.appendChild(frag);
  }

  // Trasa wyprawy z finału za stoperem na tym samym miejscu galaktyki: punkty względem jądra przeliczone na tę scenę
  function drawRoute(pts, animate) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', animate ? 'gx-trasa' : 'gx-trasa gx-rys');
    const [cx, cy, D] = core(host.offsetWidth, host.offsetHeight);
    const xy = pts.map(([u, v]) => [cx + u * D, cy + v * D]);
    const step = 1400 / Math.max(1, xy.length - 1);
    for (let i = 0; i < xy.length; i++) {
      const [x, y] = xy[i];
      const dot = svg.appendChild(document.createElementNS(NS, 'circle'));
      Object.entries({ cx: x.toFixed(1), cy: y.toFixed(1), r: 2 }).forEach(([k, v]) => dot.setAttribute(k, v));
      dot.style.transitionDelay = Math.round(i * step) + 'ms';
      if (!i) continue;
      const [ax, ay] = xy[i - 1];
      const L = Math.hypot(x - ax, y - ay);
      if (L < 20) continue;
      const [ux, uy] = [(x - ax) / L, (y - ay) / L];
      const path = svg.appendChild(document.createElementNS(NS, 'path'));
      path.setAttribute('d', `M${(ax + 7 * ux).toFixed(1)} ${(ay + 7 * uy).toFixed(1)}L${(x - 7 * ux).toFixed(1)} ${(y - 7 * uy).toFixed(1)}`);
      path.style.setProperty('--len', (L - 14).toFixed(1) + 'px');
      path.style.transitionDelay = Math.round((i - 1) * step) + 'ms';
    }
    // pod napisem linie miękko gasną (jak trasa za stoperem przy kolumnie tekstu): przezroczysty tylko wspólny prostokąt pasów
    const c = opts.avoid?.();
    if (c) svg.style.maskImage = maskFor(c, 16, 48);
    root.querySelector('.gx-trasa')?.remove();
    root.appendChild(svg);
    return svg;
  }

  // Pas Timelly: gwiazdy trasy układają się w falujący pas nad napisem, nierówny jak gwiazdozbiór (stałe ziarno), z jednym
  // pustym miejscem: przerywany pierścień z „23”, jak „OBIEKT 23 · WOLNE MIEJSCE” pod nim. Linie łączą sąsiadów w pasie,
  // co piąta przerwa rozbija go na grupy jak na mapie nieba. Nad napisem musi być ≥ 70 px, inaczej null (zostaje sama trasa)
  function signSpots(n) {
    const c = opts.avoid?.();
    const w = host.offsetWidth;
    const top = (document.querySelector('.promo .pasek')?.offsetHeight ?? 56) + 12;
    const bottom = c ? c.y0 - 16 : 0;
    if (!c || n < 8 || bottom - top < 70) return null;
    const rand = mulberry32(SEED + 11);
    const phone = phoneMq.matches;
    const [x0, x1] = phone ? [20, w - 20] : [w * 0.1, w * 0.9];
    const A = Math.min(phone ? 34 : 24, (bottom - top - 40) / 3); // wysokość fali
    const yc = Math.min((top + bottom) / 2, bottom - 30 - A); // pod pasem miejsce na podpis
    const k = phone ? 1.3 : 0.8; // ile okresów fali
    const slots = n + 1;
    const gap = Math.round(slots * 0.62);
    const step = (x1 - x0) / (slots - 1);
    const at = Array.from({ length: slots }, (_, i) => {
      const t = i / (slots - 1);
      const along = (rand() - 0.5) * 0.5 * step;
      const across = (rand() - 0.5) * Math.min(phone ? 26 : 22, A);
      return [x0 + t * (x1 - x0) + along, yc + A * Math.sin(2 * Math.PI * (k * t + 0.1)) + across];
    });
    return { to: at.filter((_, i) => i !== gap), gap: at[gap], gapAt: gap, cap: [(x0 + x1) / 2, yc + A + 22], mask: maskFor(c, 8, 16) };
  }

  // droga w chwili t ms od początku układania (Infinity: gotowy pas): gwiazdy ruszają co 25 ms, każda jedzie 1,3 s, kolor
  // przechodzi ze świtu w błękit marki, a puste miejsce na 23 wchodzi razem z pasem
  function paintSign(t) {
    const { from, to, gap, gapAt, canvas } = znak;
    const [w, h] = [host.offsetWidth, host.offsetHeight];
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      [canvas.width, canvas.height] = [Math.round(w * dpr), Math.round(h * dpr)];
      Object.assign(canvas.style, { width: w + 'px', height: h + 'px' });
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const n = to.length;
    const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
    const xy = to.map(([bx, by], i) => {
      const q = ease(Math.min(1, Math.max(0, (t - i * 25) / 1300)));
      return [from[i][0] + (bx - from[i][0]) * q, from[i][1] + (by - from[i][1]) * q];
    });
    const G = Math.min(1, t / (1300 + 25 * n));
    const mix = (a, b) => a.map((v, k) => Math.round(v + (b[k] - v) * G)).join(',');
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${mix([255, 226, 200], [156, 203, 243])},${(0.8 - 0.35 * G).toFixed(2)})`;
    ctx.beginPath();
    for (let i = 1; i < n; i++) {
      // co piąta przerwa (grupy jak gwiazdozbiory) i przerwa przy pustym miejscu, gdy pas już się ułożył
      if ((i % 5 === 0 || i === gapAt) && G > 0.5) continue;
      ctx.moveTo(...xy[i - 1]);
      ctx.lineTo(...xy[i]);
    }
    ctx.stroke();
    // puste miejsce: ciemna plamka (na jasnym dysku też widać, że czegoś brakuje), przerywany pierścień w kolorze gwiazdy 23
    // i jego numer
    ctx.globalAlpha = G;
    const hole = ctx.createRadialGradient(gap[0], gap[1], 0, gap[0], gap[1], 20);
    hole.addColorStop(0, 'rgba(15,16,34,.8)');
    hole.addColorStop(0.55, 'rgba(15,16,34,.55)');
    hole.addColorStop(1, 'rgba(15,16,34,0)');
    ctx.fillStyle = hole;
    ctx.fillRect(gap[0] - 20, gap[1] - 30, 40, 50);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#ffd9b8';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(gap[0], gap[1], 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd9b8';
    ctx.font = "400 10px 'IBM Plex Mono', ui-monospace, monospace";
    ctx.textAlign = 'center';
    ctx.fillText(String(n + 1), gap[0], gap[1] - 14);
    ctx.globalAlpha = 1;
    ctx.shadowColor = `rgb(${mix([247, 169, 140], [156, 203, 243])})`;
    ctx.shadowBlur = 7;
    ctx.fillStyle = '#fffaf4';
    xy.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + ((i * 7) % 5) * 0.25, 0, Math.PI * 2); // różne jasności jak w gwiazdozbiorze
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }

  // pas od nowa w bieżącym układzie; false, gdy nad napisem nie ma na niego miejsca
  function sign(pts) {
    const spot = signSpots(pts.length);
    znak?.canvas.remove();
    znak?.cap.remove();
    znak = null;
    if (!spot) return false;
    const [cx, cy, D] = core(host.offsetWidth, host.offsetHeight);
    const canvas = root.appendChild(document.createElement('canvas'));
    canvas.className = 'gx-znak';
    canvas.style.maskImage = spot.mask;
    const cap = root.appendChild(Object.assign(document.createElement('p'), { className: 'gx-pas', textContent: 'PAS TIMELLY' }));
    cap.style.cssText = `left:${spot.cap[0]}px;top:${spot.cap[1]}px`;
    znak = { from: pts.map(([u, v]) => [cx + u * D, cy + v * D]), ...spot, canvas, cap };
    root.querySelector('.gx-trasa')?.remove();
    return true;
  }

  // gotowy pas bez animacji (koniec świtu, zmiana rozmiaru); bez miejsca zostaje trasa
  function settle() {
    cancelAnimationFrame(raf);
    raf = 0;
    const pts = expedition;
    if (!pts?.length) return;
    if (!sign(pts)) {
      if (!root.querySelector('.gx-trasa')) drawRoute(pts, false);
      return;
    }
    paintSign(Infinity);
    znak.cap.classList.add('gx-jest');
  }

  // trasa narysowana: gwiazdy zjeżdżają w pas
  function morph(pts) {
    if (!sign(pts)) return;
    const t0 = performance.now();
    const total = 1300 + 25 * pts.length;
    const step = (now) => {
      paintSign(now - t0);
      if (now - t0 < total) raf = requestAnimationFrame(step);
      else {
        raf = 0;
        znak.cap.classList.add('gx-jest');
      }
    };
    raf = requestAnimationFrame(step);
  }

  // Fala od jądra i przejście w świt (po finale za stoperem: rozbłysk i trasa wyprawy); poza ekranem (strona minęła ścianę
  // skokiem) od razu stan końcowy
  function start() {
    if (done) return;
    done = true;
    const r = host.getBoundingClientRect();
    if (reduce || r.bottom <= 0 || r.top >= innerHeight) return end();
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    const [cx, cy] = core(w, h);
    const R = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - cx, y - cy)));
    const fala = root.appendChild(document.createElement('i'));
    fala.className = 'gx-fala';
    fala.style.cssText = `left:${cx}px;top:${cy}px;--s:${(R / 150).toFixed(2)}`;
    root.classList.add('gx-zmiana');
    const pts = expedition;
    if (pts?.length) {
      const flash = root.appendChild(document.createElement('i'));
      flash.className = 'gx-rozblysk';
      flash.style.cssText = `left:${cx}px;top:${cy}px`;
      const svg = drawRoute(pts, true);
      later(500, () => svg.classList.add('gx-rys'));
      later(2400, () => morph(pts)); // trasa narysowana (ostatni odcinek ~1,9 s): układa się w pas
    }
    void fala.offsetWidth;
    fala.classList.add('gx-go');
    later(450, () => root.classList.add('gx-swit'));
    later(pts?.length ? 4800 : 3200, end);
  }

  function end() {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    root.querySelectorAll('.gx-fala, .gx-rozblysk').forEach((n) => n.remove());
    root.querySelector('.gx-trasa')?.classList.add('gx-rys');
    if (!raf) settle(); // znak (albo sama trasa, gdy nie ma na niego miejsca); układany dokończy się sam
    root.classList.remove('gx-zmiana');
    root.classList.add('gx-swit');
    // zimnego przebarwienia już nie widać: oddajemy pamięć jego płócien
    el.detail.width = el.detail.height = el.glow.width = el.glow.height = 0;
  }

  function build() {
    const my = ++token;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    cancelAnimationFrame(raf);
    raf = 0;
    znak = null;
    photo = null;
    cls = CLASSES[phoneMq.matches ? 'phone' : 'desktop'];
    root.className = done ? 'gx-swit-tlo gx-swit' : 'gx-swit-tlo';
    root.innerHTML =
      `<canvas class="gx-niebo"></canvas><div class="gx-photo" style="--tilt:${cls.tilt}deg;--a:${cls.photoA + 0.1}">` +
      `<canvas class="gx-glow"></canvas><canvas class="gx-detail"></canvas>` +
      `<canvas class="gx-glow gx-ciepla"></canvas><canvas class="gx-detail gx-ciepla"></canvas></div>` +
      `<i class="gx-bulge" style="--tilt:${cls.tilt}deg;--a:${cls.photoA}"></i><i class="gx-bulge gx-ciepla" style="--tilt:${cls.tilt}deg;--a:${cls.photoA}"></i>`;
    const [glow, detail, warmGlow, warmDetail] = root.querySelectorAll('.gx-photo canvas');
    el = { sky: root.querySelector('.gx-niebo'), photo: root.querySelector('.gx-photo'), glow, detail, warmGlow, warmDetail, bulges: root.querySelectorAll('.gx-bulge') };
    const img = new Image();
    img.src = opts.photo(cls.img);
    img
      .decode()
      .then(() => {
        if (my !== token) return;
        const it = paint(img);
        const step = () => {
          if (my !== token) return;
          const t0 = performance.now();
          while (performance.now() - t0 < 6) {
            if (!it.next().done) continue;
            photo = img;
            layout();
            if (done) end();
            root.classList.add('gx-on');
            if (want && !done) start();
            return;
          }
          later(0, step);
        };
        step();
      })
      .catch(() => {}); // bez zdjęcia zostaje ciemne okno
  }

  const ro = new ResizeObserver(layout);
  ro.observe(host);
  const onClass = () => build();
  phoneMq.addEventListener('change', onClass);
  const startTimer = setTimeout(build, 1200);

  return {
    layout,
    // przed powiększeniem kafelka: po finale za stoperem galaktyka od razu w kolorze świtu (jak tam)
    prime() {
      if (expedition && !done) root.classList.add('gx-swit');
    },
    play() {
      want = true;
      if (photo) start();
    },
    destroy() {
      token++;
      clearTimeout(startTimer);
      cancelAnimationFrame(raf);
      for (const t of timers) clearTimeout(t);
      ro.disconnect();
      phoneMq.removeEventListener('change', onClass);
      root.remove();
    },
  };
}
