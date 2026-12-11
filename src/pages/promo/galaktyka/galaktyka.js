// Galaktyka za stoperem: prawdziwe zdjęcie M31 z teleskopu GALEX (NASA/JPL-Caltech; źródło i warunki użycia w ZRODLO.md obok),
// przebarwione na kolory marki, plus proceduralne gwiazdy pierwszego planu. Firmy to gwiazdy bez podpisów; spokojnymi falami
// rozświetla się kilka naraz, część z nazwą. Na komputerze z myszą gwiazdę firmy można zbadać: najechanie pokazuje celownik
// i kartę firmy, kliknięcie ją przypina. Płótna generowane raz; ruch to wyłącznie transform i opacity w CSS.
// Niespodzianka dla ciekawskich: kto zbada wszystkie gwiazdy, temu galaktyka gra finał (świt, trasa wyprawy, gwiazda 23
// z odnośnikiem do formularza). Stan tylko w pamięci: odświeżenie strony zaczyna od zera.
// opts: firms = [{ name, slug, kind, city }], logo(slug) → adres logo, photo(plik) → adres zdjęcia (public/promo/m31/),
// avoid() → prostokąty do ominięcia (nieobowiązkowe). Montuje ją HeroCountdown.tsx; typy w galaktyka.d.ts.
// setSolo(true): tryb samej galaktyki na telefonie (strona chowa tekst i tarczę): każda firma dostaje swoją gwiazdę,
// stuknięcie pokazuje kartę jak najechanie myszą, a podpisy i karty nie omijają już tekstu ani tarczy.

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
const MOVED = 0.02; // od tego --p scena już jedzie: karta i nasłuchy myszy znikają
const LINE = 44; // od gwiazdy do karty obok niej: celownik (13 px), przerwa i nitka
// największa karta firmy (najdłuższa branża z miastem) z zaokrągleniem w górę, bez linijki „ZBADANO” (karta z nią ma
// ~93 px): świadomie, żeby rozstawienie gwiazd zostało jak przed niespodzianką; wyższa karta w ciasnym miejscu schodzi
// w aim() do wersji nad/pod gwiazdą albo mniejszej
const CARD = [300, 80];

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
  desktop: { img: 'm31-duzy.webp', photoK: 3.2, tilt: -6, disk: 38, photoA: 0.6, farDensity: 1500, near: 50, twinkles: 14, budget: 11.5e6,
    font: 12, lineH: 16, edge: 16, textGap: 36, ring: 40, drift: [14, 7], cap: Infinity, places: Infinity, gap: 64, far: 260 },
  phone: { img: 'm31-maly.webp', photoK: 4.2, tilt: -30, disk: 62, photoA: 0.45, farDensity: 3200, near: 18, twinkles: 5, budget: 2.9e6,
    font: 11, lineH: 14, edge: 10, textGap: 28, ring: 20, drift: [6, 3], cap: 8, places: 3, gap: 48, far: 120 },
};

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
  // celownik i karta nad .uklad: tekst strony nigdy nie rysuje się po karcie
  const probe = document.createElement('div');
  probe.className = 'gx-sonda';
  probe.setAttribute('aria-hidden', 'true');
  probe.hidden = true;
  probe.innerHTML = '<i class="gx-cel"></i><i class="gx-nic"></i><div class="gx-karta"><div><small></small><b></b><span></span><small class="gx-licz"></small><i class="gx-puenta"></i></div></div>';
  scene.appendChild(probe);
  const pr = {
    cel: probe.querySelector('.gx-cel'),
    nic: probe.querySelector('.gx-nic'),
    karta: probe.querySelector('.gx-karta'),
    logo: null, // <img> dopiero przy pierwszej karcie, żeby na stronie nie wisiał obrazek bez adresu
    tag: probe.querySelector('small'),
    name: probe.querySelector('b'),
    meta: probe.querySelector('span'),
    licz: probe.querySelector('.gx-licz'),
    puenta: probe.querySelector('.gx-puenta'),
  };
  const pad = (k) => String(k).padStart(2, '0');

  let el = {};
  let cls = null;
  let explore = false; // komputer z myszą albo tryb samej galaktyki: badanie gwiazd, legenda i fale do czterech gwiazd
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
  let legendGone = false;
  let listening = false;
  let hovered = null;
  let pinned = null;
  let aimed = null; // gwiazda na karcie
  let card = null; // prostokąt karty w układzie sceny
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
  let bare = false; // po finale nie ma miejsca ani na gwiazdę 23, ani na legendę: puenta idzie na kartę
  let photo = null; // szare zdjęcie: z niego świt
  const pick = Math.random; // fale za każdą wizytą w innej kolejności; rozstawienie gwiazd ma stałe ziarno

  const progress = () => parseFloat(scene.style.getPropertyValue('--p')) || 0;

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

  // Położenie stopera, tekstu i przeszkód zawsze z DOM: układ zmienia się z szerokością okna i fontami.
  // Tylko przy budowie i zmianie rozmiaru; liczniki czasu liczą potem na zapamiętanych liczbach.
  function measure() {
    const dial = scene.querySelector('.zegar');
    if (!dial || !host.offsetWidth) return null;
    const d = offRect(dial);
    const hint = scene.querySelector('.dalej span');
    const bar = document.querySelector('.pasek');
    const texts = [...scene.querySelectorAll('.tresc > *')].map(offRect).filter((r) => r.w > 0);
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
      legend: null,
    };
  }

  function layout() {
    const g = measure();
    if (!g || !el.photo) return;
    geo = g;
    root.style.setProperty('--cx', g.cx + 'px');
    if (reduce && g.uklad) root.style.height = g.h + 'px';
    root.style.setProperty('--cy', g.cy + 'px');
    // proporcje z samego zdjęcia: zimne płótna po finale są zwolnione (0×0)
    if (photo) {
      const pw = g.D * cls.photoK;
      const ph = (pw * photo.naturalHeight) / photo.naturalWidth;
      Object.assign(el.photo.style, { width: pw + 'px', height: ph + 'px', left: g.cx - pw / 2 + 'px', top: g.cy - ph / 2 + 'px' });
    }
    Object.assign(el.bulge.style, { width: g.D * 3.2 + 'px', height: g.D * 1.5 + 'px', left: g.cx - g.D * 1.6 + 'px', top: g.cy - g.D * 0.75 + 'px' });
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

  // Wolne pole dla podpisu (z zapasem na dryf warstwy): z dala od krawędzi, paska, podpowiedzi, tekstu, tarczy, legendy
  // i opts.avoid(). Tuż przy przycisku, pasku albo podpowiedzi podpis czytałby się jak ich dopisek.
  function isFree(b) {
    const g = geo;
    const [dx, dy] = cls.drift;
    const x0 = b.x0 - dx;
    const x1 = b.x1 + dx;
    const y0 = b.y0 - dy;
    const y1 = b.y1 + dy;
    if (x0 < cls.edge || x1 > g.w - cls.edge || y0 < g.top + 14 || y1 > g.h - cls.edge) return false;
    const hits = (r, m, mx = m) => x0 < r.x + r.w + mx && x1 > r.x - mx && y0 < r.y + r.h + m && y1 > r.y - m;
    // obok tekstu dwa razy dalej: podpis na wysokości linii opisu czytałby się jak jej ciąg dalszy
    if (g.texts.some((r) => hits(r, cls.textGap, 2 * cls.textGap)) || (g.hint && hits(g.hint, 20)) || g.avoid.some((r) => hits(r, 10))) return false;
    if (g.legend && hits(g.legend, 12)) return false;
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

  // Legenda w wolnym rogu: uczy, że gwiazdy da się badać. Bez czystego miejsca jej nie ma.
  function placeLegend() {
    const p = el.legend;
    if (!p) return;
    p.hidden = false;
    const w = p.offsetWidth;
    const h = p.offsetHeight;
    const [dx, dy] = cls.drift;
    // rogi od dołu; w rogu kilka wysokości, bo gwiazda pod literami pisma maszynowego wygląda jak brud.
    // Odstęp od krawędzi 32 px: isFree liczy zapas na dryf, choć sama legenda nie dryfuje
    for (const [x, y0, step] of [[geo.w - 32 - w, geo.h - 24 - h, -12], [32, geo.h - 24 - h, -12], [geo.w - 32 - w, geo.top + 24, 12]]) {
      for (let y = y0, k = 0; k < 5; k++, y += step) {
        const b = { x0: x, x1: x + w, y0: y, y1: y + h };
        if (isFree(b) && !dots.some((d) => d.x > x - dx - 4 && d.x < x + w + dx + 4 && d.y > y - dy - 4 && d.y < y + h + dy + 4)) {
          p.style.translate = `${x}px ${y}px`;
          geo.legend = { x, y, w, h };
          return;
        }
      }
    }
    p.hidden = true;
  }

  // Miejsca gwiazd: najpierw na dysku galaktyki (firma czyta się jako gwiazda w galaktyce), potem w reszcie wolnego nieba;
  // z kilkunastu dobrych miejsc najdalsze od postawionych gwiazd (rozrzut bez siatki i tłoku w rogu). Podpisy różnych
  // gwiazd mogą na siebie zachodzić, bo fala zapala naraz tylko te, które się nie stykają; kropka nie staje jednak na
  // cudzym podpisie. Gdy niebo się kończy, odstęp kropek maleje.
  function place() {
    stopFlares();
    closeProbe();
    stars = [];
    queue = [];
    recent = [];
    lastWave = [];
    const g = geo;
    placeLegend();
    const rand = mulberry32(SEED + 3);
    const R = g.D * cls.photoK * 0.45;
    const a = (cls.disk * Math.PI) / 180;
    const ax = Math.cos(a) * R;
    const ay = Math.sin(a) * R;
    const disk = () => {
      const u = rand() * 2 - 1;
      const v = (rand() * 2 - 1) * 0.28;
      return [g.cx + u * ax + v * ay, g.cy - u * ay + v * ax];
    };
    const sky = () => [rand() * g.w, rand() * g.h];
    const reserved = [];
    // w trybie samej galaktyki gwiazdy firm trzymają się pasa galaktyki: niebo dopiero, gdy na pasie zabraknie miejsca
    const pools = g.solo ? [[disk], [sky]] : [[disk, sky]];
    const find = (test) => {
      for (const pool of pools) for (const gap of [cls.gap, cls.gap * 0.75, cls.gap * 0.5]) {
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
    // z myszą gwiazda stoi tam, gdzie największa karta zmieści się obok niej w każdym położeniu dryfu warstwy. Gdy w ciasnym
    // oknie (900×600) takiego miejsca brak, gwiazda staje bez tej pewności: nazwa dalej świeci w falach, a karta schodzi
    // w aim() do wersji nad/pod gwiazdą, mniejszej, samej nazwy albo do samego celownika
    // w trybie samej galaktyki (telefon) karta obok gwiazdy mieści się tylko przy krawędzi ekranu: tam staje nad albo pod nią
    const roomy = (x, y) => !explore || g.solo || cardBox(x, y, CARD[0], CARD[1], cls.drift);
    const dot = (x, y) => isFree({ x0: x - 5, x1: x + 5, y0: y - 5, y1: y + 5 }) && {};
    const dotOnly = (x, y) => roomy(x, y) && dot(x, y);
    const add = (best, firm) => {
      if (best.spot.box) reserved.push(best.spot.box);
      stars.push({ x: best.x, y: best.y, firm, spots: new Map(best.spot.box ? [[firm, best.spot]] : []), dim: 0, until: 0 });
    };
    // najdłuższe nazwy stawiamy pierwsze: na telefonie w ich miejscach zmieści się potem każda krótsza
    const order = firms.map((_, i) => i).sort((p, q) => widths[q].w - widths[p].w);
    const left = [];
    for (const i of order) {
      // dwie linie tylko tam, gdzie jedna nie mieści się nigdzie
      const best = stars.length < cls.places && (find((x, y) => roomy(x, y) && spotFor(x, y, i, undefined, 1)) || find((x, y) => roomy(x, y) && spotFor(x, y, i)) || (explore && find((x, y) => spotFor(x, y, i))));
      if (best) add(best, i);
      else left.push(i);
    }
    if (phoneMq.matches && !explore) {
      while (stars.length < cls.cap) {
        const best = find(dotOnly);
        if (!best) break;
        add(best);
      }
      // telefon: nazwy nie mają stałych gwiazd, każda gwiazda zna miejsca na wszystkie nazwy, które się przy niej mieszczą
      for (const s of stars) s.spots = new Map(firms.map((_, i) => [i, spotFor(s.x, s.y, i, s)]).filter(([, sp]) => sp));
    } else {
      // firma bez miejsca na podpis i tak ma swoją gwiazdę: świeci bez nazwy i daje się zbadać myszą
      for (const i of left) {
        const best = find(dotOnly) || find(dot);
        if (best) add(best, i);
      }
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
    // nowe rozstawienie w trakcie finału albo po nim: od razu stan końcowy na nowych miejscach (miejsce gwiazdy 23 od nowa),
    // a karta z puentą, zamknięta wyżej przez closeProbe(), wraca na nowym miejscu
    if (finale && explore) {
      job = null;
      endState();
      if (bare) pinLast();
    }
    syncFlares();
    syncProbe();
  }

  function later(ms, fn) {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  }

  // podpis gwiazdy (układ .gx-near) pod kartą albo pod gwiazdą 23 (układ sceny); zapas na dryf warstwy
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
    const [n, k] = waves[waveNo++ % waves.length];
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
      const options = stars.filter((s) => s.spots.has(i) && free(s) && clean(s.spots.get(i).box));
      if (!options.length) continue;
      const s = options[Math.floor(pick() * options.length)];
      picked.push({ s, spot: s.spots.get(i), firm: i });
      queue.splice(q--, 1);
    }
    while (picked.length < n) {
      const options = stars.filter(free);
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

  // Fale tylko na samej górze sceny, na ekranie i w widocznej karcie; bez ruchu gwiazdy stoją
  function syncFlares() {
    const on = running && !reduce && stars.length > 0 && progress() <= 0 && !playing;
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

  // Karta po tej stronie gwiazdy, gdzie jest miejsce: nigdy na tekście, przycisku, podpowiedzi, pastylce ani białej tarczy
  // z licznikiem, najlepiej też z dala od pierścienia stopera; bez takiego miejsca null. drift: karta ma pasować przy
  // gwieździe przesuniętej o ±dx, ±dy, więc sprawdzamy pudełko poszerzone o dryf. far: dodatkowo wprost nad albo pod
  // gwiazdą, przesunięta w bok do okna; tylko przy otwieraniu karty, bo rozstawienie gwiazd ma zostać jak było.
  // line: odstęp od gwiazdy do karty obok niej (sama nazwa bez nitki stoi bliżej)
  function cardBox(X, Y, cw, ch, [dx, dy] = [0, 0], far = false, line = LINE) {
    const g = geo;
    const fromDial = (b) => Math.hypot(Math.max(b.x0, Math.min(g.cx, b.x1)) - g.cx, Math.max(b.y0, Math.min(g.cy, b.y1)) - g.cy);
    const must = (b) =>
      b.x0 >= cls.edge && b.x1 <= g.w - cls.edge && b.y0 >= g.top + 8 && b.y1 <= g.h - cls.edge && (g.solo || fromDial(b) >= g.D * 0.3) &&
      ![...g.texts, ...(g.hint ? [g.hint] : []), ...g.avoid].some((r) => overlap(b, toBox(r), 12));
    const calm = (b) => g.solo || fromDial(b) >= g.D * RING + 8;
    const list = [];
    for (const side of X < g.w / 2 ? ['r', 'l'] : ['l', 'r']) {
      // obok gwiazdy na jej wysokości, a gdy tam ciasno, pod nią albo nad nią (nitka idzie wtedy ukośnie)
      for (const [gap, y0] of [[line, Y - ch / 2], [line, Y - 18], [line, Y + 18 - ch], [24, Y + 22], [24, Y - 22 - ch]]) {
        const x0 = side === 'r' ? X + gap : X - gap - cw;
        list.push({ side, x0, x1: x0 + cw, y0, y1: y0 + ch });
      }
    }
    if (far) {
      for (const y0 of [Y - 30 - ch, Y + 30]) {
        for (const k of [0.5, 0.15, 0.85]) {
          const x0 = Math.max(cls.edge, Math.min(X - k * cw, g.w - cls.edge - cw));
          list.push({ side: x0 + cw / 2 < X ? 'l' : 'r', x0, x1: x0 + cw, y0, y1: y0 + ch });
        }
      }
    }
    const ok = (b, test) => test({ x0: b.x0 - dx, x1: b.x1 + dx, y0: b.y0 - dy, y1: b.y1 + dy });
    return list.find((b) => ok(b, must) && ok(b, calm)) || list.find((b) => ok(b, must)) || null;
  }

  function aim(s) {
    if (s === aimed) return;
    aimed?.el.classList.remove('gx-aim');
    aimed = s;
    // dryf warstwy stoi, póki karta jest otwarta: celownik nie zjeżdża z gwiazdy
    root.classList.toggle('gx-hold', !!s);
    if (!s) {
      probe.hidden = true;
      card = null;
      return;
    }
    s.el.classList.add('gx-aim');
    // zbadana jest każda gwiazda, na której stanął celownik, także w oknie bez miejsca na kartę
    if (!found.includes(s.firm)) {
      found.push(s.firm);
      s.el.classList.add('gx-done');
    }
    const f = firms[s.firm];
    pr.tag.textContent = `OBIEKT ${pad(s.firm + 1)}/${firms.length} · W TIMELLY`;
    pr.name.textContent = f.name;
    pr.meta.textContent = [f.kind, f.city].filter(Boolean).join(' · ');
    pr.licz.textContent = `ZBADANO ${pad(found.length)}/${firms.length}`;
    pr.name.dataset.n = `${pad(found.length)}/${firms.length}`; // najmniejsza karta: licznik w linii z nazwą
    pr.puenta.textContent = bare ? `JEST MIEJSCE NA ${firms.length + 1}.` : '';
    if (opts.logo) {
      pr.logo ||= pr.karta.insertBefore(Object.assign(new Image(42, 42), { alt: '' }), pr.karta.firstChild);
      pr.logo.src = opts.logo(f.slug);
    }
    probe.hidden = false;
    const r = el.near.getBoundingClientRect();
    const sr = scene.getBoundingClientRect();
    const X = r.left - sr.left + s.x;
    const Y = r.top - sr.top + s.y;
    // ciasne okno: karta nad albo pod gwiazdą, potem mniejsza (bez logo i branży), potem nazwa z licznikiem w jednej
    // linii, potem sama nazwa tuż za kreskami celownika (jak podpis fali, bez nitki). Bez żadnego czystego miejsca (albo stare
    // rozstawienie tuż po zmianie rozmiaru) sam celownik: lepiej bez karty niż karta na tarczy albo poza oknem; gwiazda
    // i tak jest zbadana
    let b = null;
    for (const size of ['', 'gx-mala', 'gx-mini', 'gx-sam', 'gx-bez']) {
      probe.classList.remove('gx-mala', 'gx-mini', 'gx-sam', 'gx-bez');
      if (size) probe.classList.add(size);
      const cw = pr.karta.offsetWidth;
      const ch = pr.karta.offsetHeight;
      b = cw && (cardBox(X, Y, cw, ch, undefined, false, size === 'gx-sam' ? 26 : LINE) || cardBox(X, Y, cw, ch, undefined, true));
      if (b) break;
    }
    card = b || null;
    pr.cel.style.translate = `${X}px ${Y}px`;
    if (b) {
      // nitka od brzegu celownika do najbliższego punktu bliższej krawędzi karty (karty nad i pod gwiazdą: pionowo)
      const inside = X > b.x0 && X < b.x1;
      const ex = inside ? Math.max(b.x0 + 14, Math.min(X, b.x1 - 14)) : b.side === 'r' ? b.x0 : b.x1;
      const ey = inside ? (Y < b.y0 ? b.y0 : b.y1) : Math.max(b.y0 + 14, Math.min(Y, b.y1 - 14));
      const a = Math.atan2(ey - Y, ex - X);
      Object.assign(pr.nic.style, {
        translate: `${X + 16 * Math.cos(a)}px ${Y + 16 * Math.sin(a)}px`,
        width: Math.hypot(ex - X, ey - Y) - 16 + 'px',
        rotate: a + 'rad',
      });
      pr.karta.style.translate = `${b.x0}px ${b.y0}px`;
      pr.karta.dataset.side = b.side;
    }
    // podpisy, które teraz świecą pod kartą albo przy samej gwieździe, gasną (karta mówi to samo)
    for (const o of stars) if (o.spot && (o === s || underCard(o.spot.box))) o.el.classList.remove('gx-named');
    // namierzanie od nowa przy każdej gwieździe
    probe.classList.remove('gx-go');
    void probe.offsetWidth;
    probe.classList.add('gx-go');
    if (found.length === firms.length && !finale) startFinale();
  }

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    lastXY = [e.clientX, e.clientY];
    if (moveRaf) return;
    moveRaf = requestAnimationFrame(() => {
      moveRaf = 0;
      hovered = starAt(...lastXY);
      aim(hovered || pinned);
      // nad gwiazdą rączka: klik przypina kartę
      scene.style.cursor = hovered && aimed === hovered ? 'pointer' : '';
    });
  };
  const onLeave = () => {
    hovered = null;
    scene.style.cursor = '';
    aim(pinned);
  };
  // klik w gwiazdę przypina jej kartę, klik obok zamyka; linki i przyciski strony działają jak dotąd
  const onClick = (e) => {
    if (e.target.closest?.('a, button, input, select, textarea, label')) return;
    pinned = starAt(e.clientX, e.clientY);
    hovered = pinned;
    aim(pinned);
  };
  const onKey = (e) => {
    if (e.key !== 'Escape' || !aimed) return;
    hovered = pinned = null;
    aim(null);
  };

  function closeProbe() {
    cancelAnimationFrame(moveRaf);
    moveRaf = 0;
    hovered = pinned = null;
    scene.style.cursor = '';
    aim(null);
  }

  // Mysz słuchamy tylko na samej górze sceny, na ekranie i w widocznej karcie
  function syncProbe() {
    const on = explore && running && stars.length > 0 && progress() <= MOVED;
    if (on === listening) return;
    listening = on;
    const m = on ? 'addEventListener' : 'removeEventListener';
    scene[m]('pointermove', onMove);
    scene[m]('pointerleave', onLeave);
    scene[m]('click', onClick);
    document[m]('keydown', onKey);
    if (!on) closeProbe();
    // po powrocie sceny (na górę strony, na ekran albo na kartę przeglądarki) puenta na karcie wraca także wtedy,
    // gdy człowiek zamknął ją wcześniej (Esc, klik obok)
    else if (bare) pinLast();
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

  const endText = () => `M31 · ANDROMEDA — ${firms.length}/${firms.length} zbadane. Jest miejsce na ${firms.length + 1}.`;
  const legendText = () => {
    const n = firms.length;
    const word = n === 1 ? 'firma' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'firmy' : 'firm';
    // na telefonie krócej: pełna legenda (~370 px) nie mieści się w żadnym rogu
    return solo ? `M31 · ${n} ${word} w Timelly. Dotknij gwiazdy.` : `M31 · ANDROMEDA — ${n} ${word} w Timelly. Najedź na gwiazdę.`;
  };

  // legenda po finale: nowy tekst i miejsce, także gdy pierwsza zgasła przy przewinięciu; już nie gaśnie przy ruchu
  // strony, ale ustępuje gwieździe 23, gdy obu nie starcza miejsca (place23 zaraz po niej)
  function endLegend() {
    el.legend ||= root.appendChild(Object.assign(document.createElement('p'), { className: 'gx-legenda', hidden: true }));
    el.legend.textContent = endText();
    geo.legend = null;
    placeLegend();
  }

  // Gwiazda 23 na wolnym niebie: poza całym pasem kolumny tekstu z zapasem (nad, pod albo tuż obok nagłówka, opisu
  // i przycisku czytała się jak ich dopisek), tarczą (całym jej kwadratem), paskiem, podpowiedzią, legendą i pastylką,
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
    let best = yield* fit();
    // gwiazda 23 (klikalne zaproszenie) ważniejsza od legendy, a „22/22” i tak widać na karcie: gdy przy legendzie nie ma
    // dla niej miejsca, legenda ustępuje (do następnego place23). Bez miejsca i bez legendy puenta idzie na kartę (bare)
    if (!best && g.legend) {
      const legend = g.legend;
      g.legend = null;
      best = yield* fit();
      if (best) el.legend.hidden = true;
      else g.legend = legend;
    }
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

  // Bez miejsca na gwiazdę 23 i legendę puenta idzie na kartę: zbadana gwiazda zostaje przypięta, a jej karta (już
  // z dopiskiem) namierza się od nowa w chwili, w której zapaliłaby się gwiazda 23, po każdym nowym rozstawieniu (place)
  // i po powrocie sceny na górę strony, na ekran albo na kartę przeglądarki (syncProbe). Nie przy zjechanej scenie.
  // Zamknięcie przez człowieka trwa do zjazdu, zmiany rozmiaru okna albo wyjścia z karty przeglądarki: koniec finału
  // (endState) celowo niczego nie przypina.
  // Karta stoi bez końca, więc poza pierścieniem stopera i orbitą jego uchwytu (RING), a nie tylko z zapasem 8 px jak calm
  // w cardBox: ostatnia zbadana, a gdy jej karta wchodzi w tę strefę, inna od najpóźniej odkrytych; bez żadnej — ostatnia.
  // Gwiazda pod kursorem zostaje na karcie (jak w onMove), przypięta pokazuje się, gdy kursor z niej zejdzie
  function pinLast() {
    if (!listening) return;
    const calm = (b) => b && Math.hypot(Math.max(b.x0, Math.min(geo.cx, b.x1)) - geo.cx, Math.max(b.y0, Math.min(geo.cy, b.y1)) - geo.cy) >= geo.D * (RING + 0.056);
    const list = found.map((f) => stars.find((s) => s.firm === f)).filter(Boolean).reverse();
    pinned = list.find((s) => (aim(null), aim(s), calm(card))) || list[0] || null;
    aim(null);
    aim(hovered || pinned);
  }

  function startFinale() {
    finale = true;
    endLegend();
    job = prep(); // po legendzie: gwiazda 23 ją omija, a gdy obu nie starcza miejsca, legenda ustępuje (place23)
    if (reduce) {
      finLater(0, () => chunks(job, () => {
        endState();
        if (bare) pinLast();
      }));
      return;
    }
    playing = true;
    stopFlares(); // fale czekają do końca finału
    const g = geo;
    el.legend.hidden = true; // wraca z nowym tekstem razem z gwiazdą 23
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
      el.legend.hidden = !geo.legend; // bez miejsca albo ustąpiła gwieździe 23
      bare = !box23 && el.legend.hidden;
      if (bare) pinLast();
    });
    finLater(FIN.gas, () => {
      for (const s of stars) s.el.classList.remove('gx-lit');
      el.route.classList.add('gx-cicho');
    });
    finLater(FIN.koniec, endState);
  }

  // Stan po finale bez animacji: świt, przygaszona trasa, legenda i gwiazda 23 (albo bare: kartę z puentą przypina
  // pinLast). Koniec finału, a także zmiana rozmiaru i przebudowa w trakcie albo po nim (wtedy finał od razu kończy się
  // w tym stanie)
  function endState() {
    for (const t of fin) clearTimeout(t);
    fin.clear();
    playing = false;
    root.classList.remove('gx-zmiana');
    root.querySelector('.gx-fala')?.remove();
    // po zmianie układu (place) job jest pusty: legenda i miejsce gwiazdy 23 od nowa; na końcu finału gotowe, nic się
    // nie liczy, a legenda zostaje, jak ją zostawił finał (ponowne endLegend() pokazałoby tę, która ustąpiła gwieździe 23)
    if (!job) {
      endLegend();
      job = prep();
    }
    finish(job);
    root.classList.add('gx-swit');
    // zimne przebarwienie już niewidoczne: zwalniamy pamięć jego płócien (samo ukrycie jej nie oddawało)
    el.detail.width = el.detail.height = el.glow.width = el.glow.height = 0;
    drawRoute(false);
    for (const s of stars) s.el.classList.remove('gx-lit');
    shown23 = true;
    n23.classList.add('gx-jest');
    bare = !box23 && el.legend.hidden;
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
    const budgetLeft = cls.budget - el.detail.width * el.detail.height * 1.01;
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

  // Animacje stoją poza ekranem, w ukrytej karcie i gdy galaktyka już zgasła przy wlocie w tarczę
  function updateRunning() {
    const next = visible && !document.hidden && progress() < 0.45 && root.classList.contains('gx-on');
    if (next !== running) {
      running = next;
      root.classList.toggle('gx-paused', !running);
    }
    // legenda uczy tylko na starcie: przy pierwszym ruchu strony gaśnie na dobre (po finale zostaje)
    if (el.legend && progress() > MOVED && !finale) {
      el.legend.remove();
      el.legend = null;
      legendGone = true;
    }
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
    const n = firms.length;
    const legend = legendText();
    root.innerHTML =
      `<div class="gx-fly">` +
      `<div class="gx-depth gx-disk" style="--k:6;--tilt:${cls.tilt}deg;--a:${cls.photoA}">` +
      `<div class="gx-photo"><canvas class="gx-glow"></canvas><canvas class="gx-detail"></canvas></div><i class="gx-bulge"></i></div>` +
      `<div class="gx-depth" style="--k:9"><div class="gx-far"><canvas></canvas></div></div>` +
      `<div class="gx-depth" style="--k:14"><div class="gx-near"><canvas></canvas>` +
      `<div class="gx-firms" style="font-size:${cls.font}px;line-height:${cls.lineH}px"></div></div></div>` +
      `<div class="gx-scrim"></div></div>` +
      (explore && (!legendGone || finale) && n ? `<p class="gx-legenda" hidden>${finale ? endText() : legend}</p>` : '');
    el = {
      photo: root.querySelector('.gx-photo'),
      detail: root.querySelector('.gx-detail'),
      glow: root.querySelector('.gx-glow'),
      bulge: root.querySelector('.gx-bulge'),
      far: root.querySelector('.gx-far canvas'),
      near: root.querySelector('.gx-near'),
      nearCanvas: root.querySelector('.gx-near canvas'),
      firms: root.querySelector('.gx-firms'),
      scrim: root.querySelector('.gx-scrim'),
      legend: root.querySelector('.gx-legenda'),
    };
    const font = `600 ${cls.font}px Manrope`;
    const names = firms.map((f) => f.name);
    const img = new Image();
    img.src = opts.photo(cls.img);
    // szerokości nazw dopiero z wczytanym Manrope (z polskimi literami), inaczej podpisy wychodziłyby poza swoje miejsca;
    // legenda mierzona w IBM Plex Mono
    Promise.all([img.decode(), document.fonts.load(font, names.join('')), document.fonts.load('400 11px "IBM Plex Mono"', legend), document.fonts.ready])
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
      el.legend?.remove();
      el.legend = null;
      // w trybie samej galaktyki legenda jest instrukcją, więc wraca, choć na stronie zgasła przy pierwszym ruchu
      if (explore && (solo || !legendGone || finale)) {
        el.legend = root.appendChild(Object.assign(document.createElement('p'), { className: 'gx-legenda', hidden: true }));
        el.legend.textContent = finale ? endText() : legendText();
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
    },
  };
}
