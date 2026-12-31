import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Footer from './components/Footer';
import Header from './components/Header';
import Bramka from './pages/Bramka';
import Contact from './pages/Contact';
import DeleteAccount from './pages/DeleteAccount';
import Firmy from './pages/Firmy';
import Landing from './pages/Landing';
import Promo from './pages/promo/Promo';
import { PROMO_ACTIVE } from './pages/promo/shared';
import { FIRMY_META } from './lib/firmy';
import { SALONY_META } from './lib/salony';

// Lazy chunks: auth pages pull in supabase-js, legal pages are text-heavy
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Terms = lazy(() => import('./pages/Terms'));
const Verify = lazy(() => import('./pages/Verify'));
const Widget = lazy(() => import('./pages/Widget'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const DEFAULT_META = {
  title: 'Timelly — rezerwuj rozrywkę i usługi',
  description:
    'Timelly — rezerwuj usługi i rozrywkę w sekundę. Znajdź firmę na mapie, wybierz termin i gotowe. Bez dzwonienia.',
};

const PROMO_META = {
  title: 'Timelly dla salonów beauty — pół roku za 0 zł',
  description:
    'System rezerwacji dla salonów beauty. Umów spotkanie do 31 grudnia, a pół roku Timelly masz za 0 zł od startu systemu, potem 50 zł miesięcznie za cały salon. Dane przeniesiemy za Was.',
};

// Tytuł i opis per trasa — Google widzi każdą podstronę jako osobną, a nie kopię strony głównej
const ROUTE_META: Record<string, { title: string; description: string }> = {
  '/firmy': FIRMY_META,
  '/salony': PROMO_ACTIVE ? PROMO_META : SALONY_META,
  '/bramka': {
    title: 'Timelly Bramka — aplikacja pomocnicza dla firm',
    description:
      'Aplikacja pomocnicza na firmowy telefon z Androidem dla firm korzystających z Timelly. Instalacja i parowanie z kontem firmowym.',
  },
  '/widget': {
    title: 'Rezerwacja na Twojej stronie — Timelly',
    description: 'Jak wstawić rezerwację Timelly na stronę firmy: gotowy kod do wklejenia i dobór kolorów.',
  },
  '/contact': {
    title: 'Kontakt — Timelly',
    description: 'Masz pytanie, sugestię lub potrzebujesz pomocy z Timelly? Napisz do nas.',
  },
  '/delete-account': {
    title: 'Usuwanie konta — Timelly',
    description: 'Jak usunąć konto Timelly i jakie dane zostaną usunięte.',
  },
  '/terms': {
    title: 'Regulamin — Timelly',
    description: 'Regulamin korzystania z aplikacji Timelly.',
  },
  '/privacy-policy': {
    title: 'Polityka prywatności — Timelly',
    description: 'Polityka prywatności aplikacji Timelly — jakie dane zbieramy i jak je chronimy.',
  },
  '/reset-password': { title: 'Resetowanie hasła — Timelly', description: 'Ustaw nowe hasło do konta Timelly.' },
  '/verify': { title: 'Weryfikacja — Timelly', description: 'Weryfikacja adresu e-mail w Timelly.' },
};

function RouteMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = ROUTE_META[pathname] ?? (PROMO_ACTIVE ? PROMO_META : DEFAULT_META);
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description);
    // /bramka: strona tylko do dystrybucji APK dla wdrożonych firm — poza indeksem Google
    // /widget: instrukcja wysyłana firmom linkiem — też poza indeksem
    let robots = document.querySelector('meta[name="robots"]');
    if (pathname === '/bramka' || pathname === '/widget') {
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex');
    } else {
      robots?.remove();
    }
  }, [pathname]);
  return null;
}

function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

/** Linki z reklamy promocji (timelly.pl/#termin) prowadzą teraz do strony dla salonów. */
function Home() {
  const { hash } = useLocation();
  return hash === '#termin' ? <Navigate to="/salony#termin" replace /> : <Landing />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <RouteMeta />
      <Routes>
        <Route element={<Layout />}>
          {!PROMO_ACTIVE && <Route path="/" element={<Home />} />}
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/delete-account" element={<DeleteAccount />} />
          <Route path="/bramka" element={<Bramka />} />
          <Route path="/widget" element={<Widget />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/firmy" element={<Firmy />} />
          {!PROMO_ACTIVE && <Route path="*" element={<Landing />} />}
        </Route>
        {/* strona dla salonów z własnym paskiem; do końca promocji także strona główna i każdy nieznany adres */}
        <Route path={PROMO_ACTIVE ? '*' : '/salony'} element={<Promo />} />
      </Routes>
    </>
  );
}
