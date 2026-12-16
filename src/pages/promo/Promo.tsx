import { useEffect, useRef, useState } from 'react';
import Footer from '../../components/Footer';
import StoreButtons from '../../components/StoreButtons';
import AppPreview from './AppPreview';
import FirmsWall from './FirmsWall';
import HeroCountdown from './HeroCountdown';
import MeetingForm from './MeetingForm';
import Questions from './Questions';
import Receipt from './Receipt';
import Requests from './Requests';
import SamePrice from './SamePrice';
import { LogoMark, useCurtainJump, useSceneStops } from './shared';
import Steps from './Steps';
import './promo.css';

/**
 * timelly.pl do końca 2026: oferta dla salonów beauty pod reklamę „pół roku za 0 zł”.
 * Kolejność: stoper z odliczaniem → ściana salonów, które już są w Timelly → dwa paragony z drukarki (czego nie zapłacicie, funkcje po 0 zł) →
 * podgląd apki (rezerwacja, kalendarz, zlecenia) → dwa ekrany z apki „w tej samej cenie” → funkcje dołożone na prośbę firm →
 * przeniesienie danych → zapis na spotkanie → pytania. 1.01.2027 wraca sam landing dla klientów.
 */
// Przystanki rachunku: tekst, paragon 1, (telefon: napis „Do tego wszystko…”,) paragon 2. Ta sama granica 820 px co
// w Receipt.tsx (przystanki w --q) i w promo.css (wysokość .rachunek)
const STOPS = () => (matchMedia('(max-width: 820px)').matches ? 6 : 5);

export default function Promo() {
  const [scrolled, setScrolled] = useState(false);
  // stoper → „10 minut” → ściana firm → rachunek (STOPS); dalej strona przewija się swobodnie
  useSceneStops(STOPS);
  const curtainRef = useRef<HTMLDivElement>(null);
  useCurtainJump(curtainRef);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 8);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    // adres z kotwicą (timelly.pl/#aplikacja): przeglądarka szuka jej, zanim strona się wyrenderuje, więc zostawała na górze
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    // tło płótna pod ciemnym pierwszym ekranem: bez białego paska przy przeciąganiu strony na iPhonie
    document.documentElement.style.backgroundColor = '#0f1022';
    return () => {
      removeEventListener('scroll', onScroll);
      document.documentElement.style.backgroundColor = '';
    };
  }, []);

  return (
    <>
      <div className="promo">
        <header className={scrolled ? 'pasek z-tlem' : 'pasek'}>
          <a className="marka" href="#">
            <LogoMark />
            <span>Timelly</span>
          </a>
          {/* wejście dla klientów i firm, które już są w Timelly: cichy link do dolnej sekcji, żeby salon z reklamy nie wziął go za krok oferty */}
          <a className="pasek-apka" href="#aplikacja">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
              <path d="M11 18.5h2" />
            </svg>
            <span>Otwórz aplikację</span>
            <span>Aplikacja</span>
          </a>
          <a className="btn" href="#termin">
            Umów spotkanie
          </a>
        </header>
        {/* zasłania skok do odległej kotwicy (useCurtainJump); pasek zostaje nad nią */}
        <div className="kurtyna" ref={curtainRef} aria-hidden="true" />
        <main>
          <HeroCountdown />
          <FirmsWall />
          <Receipt />
          {/* „Tak to działa” staje dołem przy krawędzi ekranu, a „W tej samej cenie” wjeżdża na nie jak karta */}
          <div className="podglad-wjazd">
            <AppPreview />
          </div>
          <SamePrice />
          <Requests />
          <Steps />
          <MeetingForm />
          <Questions />
        </main>
      </div>
      <section id="aplikacja" className="bg-white px-5 py-16 text-center dark:bg-[#0a0a14]">
        <h2 className="text-2xl font-bold tracking-tight text-ink dark:text-white">Szukasz wizyty, a nie programu dla salonu?</h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-neutral-600 dark:text-neutral-400">
          Timelly dla klientów: znajdź salon w Białymstoku, wybierz termin i gotowe. Bez dzwonienia.
        </p>
        <div className="mt-8">
          <StoreButtons />
        </div>
        {/* podpis wymagany przez zasady użycia zdjęć JPL (galaktyka na pierwszym ekranie, galaktyka/ZRODLO.md) */}
        <p className="mt-12 text-xs text-neutral-500 dark:text-neutral-400">Zdjęcie galaktyki: Courtesy NASA/JPL-Caltech</p>
      </section>
      <Footer />
    </>
  );
}
