import { useEffect, useState } from 'react';
import Footer from '../../components/Footer';
import StoreButtons from '../../components/StoreButtons';
import AppPreview from './AppPreview';
import FirmsWall from './FirmsWall';
import HeroCountdown from './HeroCountdown';
import MeetingForm from './MeetingForm';
import Receipt from './Receipt';
import { LogoMark } from './shared';
import Steps from './Steps';
import './promo.css';

/**
 * timelly.pl do końca 2026: oferta dla salonów beauty pod reklamę „pół roku za 0 zł”.
 * Kolejność: stoper z odliczaniem → ściana firm, które już są w Timelly → rachunek z funkcjami po 0 zł →
 * podgląd apki (rezerwacja, kalendarz, zlecenia) → przeniesienie danych → zapis na spotkanie. 1.01.2027 wraca sam landing dla klientów.
 */
export default function Promo() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 8);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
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
            Timelly
          </a>
          <a className="btn" href="#termin">
            Umów spotkanie
          </a>
        </header>
        <main>
          <HeroCountdown />
          <FirmsWall />
          <Receipt />
          {/* „Tak to działa” staje dołem przy krawędzi ekranu, a „Przejście” wjeżdża na nie jak karta */}
          <div className="podglad-wjazd">
            <AppPreview />
          </div>
          <Steps />
          <MeetingForm />
        </main>
      </div>
      <section className="bg-white px-5 py-16 text-center dark:bg-[#0a0a14]">
        <h2 className="text-2xl font-bold tracking-tight text-ink dark:text-white">Szukasz wizyty, a nie programu dla salonu?</h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-neutral-600 dark:text-neutral-400">
          Timelly dla klientów: znajdź salon w Białymstoku, wybierz termin i gotowe. Bez dzwonienia.
        </p>
        <div className="mt-8">
          <StoreButtons />
        </div>
      </section>
      <Footer />
    </>
  );
}
