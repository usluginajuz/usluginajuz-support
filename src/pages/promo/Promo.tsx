import { useEffect, useRef, useState } from 'react';
import Footer from '../../components/Footer';
import StoreButtons from '../../components/StoreButtons';
import AppPreview from './AppPreview';
import HeroCountdown from './HeroCountdown';
import MeetingForm from './MeetingForm';
import Questions from './Questions';
import Receipt from './Receipt';
import Requests from './Requests';
import SamePrice from './SamePrice';
import { LogoMark, useCurtainJump } from './shared';
import Steps from './Steps';
import { useKarty } from './odslona';
import './promo.css';

/**
 * timelly.pl/salony: oferta dla salonów beauty; do końca 2026 także strona główna, z promocją „pół roku za 0 zł” (PROMO_ACTIVE).
 * Kolejność: stoper z odliczaniem, „10 minut”, salony, które już są w Timelly (pas Timelly w galaktyce) i miejsce na Wasz salon → dwa paragony z drukarki (funkcje po 0 zł, czego nie zapłacicie) →
 * podgląd apki (rezerwacja, kalendarz, zlecenia) → dwa ekrany z apki „w tej samej cenie” → funkcje dołożone na prośbę firm →
 * przeniesienie danych → zapis na spotkanie → pytania.
 */
export default function Promo() {
  const [scrolled, setScrolled] = useState(false);
  // strona nigdzie nie przejmuje przewijania: stoper → „10 minut” → „Oni już są w Timelly” → „Tu jest miejsce na Twój salon”
  // przełączają się na progach i grają na zegarze (jedna scena, HeroCountdown.tsx), rachunek drukuje się sam. Dalej za palcem
  // jak na stronie Enklawy: karta przyklejona dołem stoi przez odstęp do przewinięcia (--postoj w promo.css), zanim nachodzi
  // na nią następna (useKarty)
  const curtainRef = useRef<HTMLDivElement>(null);
  useCurtainJump(curtainRef);
  const mainRef = useRef<HTMLElement>(null);
  useKarty(mainRef);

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
        <main ref={mainRef}>
          <HeroCountdown />
          <Receipt />
          {/* „Tak to działa” staje dołem przy krawędzi ekranu, a „W tej samej cenie” wjeżdża na nie jak karta */}
          <div className="podglad-wjazd">
            <AppPreview />
          </div>
          {/* każda z tych trzech staje dołem przy krawędzi ekranu, a następna wjeżdża na nią jak karta */}
          <div className="karta-wjazd">
            <SamePrice />
          </div>
          <div className="karta-wjazd">
            <Requests />
          </div>
          <div className="karta-wjazd">
            <Steps />
          </div>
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
