import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Countdown, pad, PROMO_END } from './shared';

const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const MONTHS_GEN = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const WEEKDAYS = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const WEEKDAYS_SHORT = ['nd', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'];

const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
const shortDate = (day: string) => {
  const d = parseDay(day);
  return `${WEEKDAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
};
const longDate = (day: string) => {
  const d = parseDay(day);
  const wd = WEEKDAYS[d.getDay()];
  return `${wd[0].toUpperCase()}${wd.slice(1)}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
};

/** Komórki miesiąca w siatce pon–nd; null = pole przed pierwszym dniem. */
function monthCells(year: number, month: number): (string | null)[] {
  const d = new Date(year, month, 1, 12);
  const cells: (string | null)[] = Array((d.getDay() + 6) % 7).fill(null);
  for (; d.getMonth() === month; d.setDate(d.getDate() + 1)) cells.push(isoDay(d));
  return cells;
}

/** dzień → wolne pełne godziny */
type Slots = Map<string, number[]>;

/**
 * Wolne terminy liczy baza z grafiku ukrytej firmy w Timelly: admin ustawia tam godziny pracy i wolne jak w każdej
 * firmie (migracja 20261207a). supabase-js (~200 KB) dociągamy dopiero tutaj.
 */
async function loadSlots(): Promise<Slots> {
  const { supabase } = await import('../../lib/supabase');
  const { data, error } = await supabase.rpc('get_landing_free_slots');
  if (error) throw error;
  const slots: Slots = new Map();
  for (const { meeting_at } of (data ?? []) as { meeting_at: string }[]) {
    const day = meeting_at.slice(0, 10);
    slots.set(day, [...(slots.get(day) ?? []), Number(meeting_at.slice(11, 13))]);
  }
  return slots;
}

type Status = 'idle' | 'sending' | 'done' | 'taken' | 'error';

/**
 * Zapis na pokaz Timelly u salonu: dzień, godzina, nazwa i adres salonu, telefon opcjonalnie.
 * Bez konta: book_landing_meeting zapisuje wizytę w kalendarzu ukrytej firmy i zgłoszenie w firm_leads
 * („Numery firm z landingu” u admina).
 */
export default function MeetingForm() {
  const [slots, setSlots] = useState<Slots | 'error' | null>(null);
  const [monthIdx, setMonthIdx] = useState(0);
  const [day, setDay] = useState<string | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // terminy wczytujemy, dopiero gdy formularz jest blisko ekranu
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        loadSlots().then(
          (s) => alive && setSlots(s),
          () => alive && setSlots('error'),
        );
      },
      { rootMargin: '800px 0px' },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (status === 'done') cardRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [status]);

  const free: Slots = slots instanceof Map ? slots : new Map();
  const months = [...new Set([...free.keys()].map((d) => d.slice(0, 7)))];
  if (months.length === 0) months.push(isoDay(new Date()).slice(0, 7));
  const mi = Math.min(monthIdx, months.length - 1);
  const [year, month] = months[mi].split('-').map(Number);
  const hours = day ? (free.get(day) ?? []) : [];
  const ended = Date.now() >= PROMO_END;

  const nameOk = name.trim().length >= 2;
  const addressOk = address.trim().length >= 5;
  const phoneOk = digits.length === 0 || digits.length === 9;
  const ready = day !== null && hour !== null && nameOk && addressOk && phoneOk;

  function pickDay(d: string) {
    setDay(d);
    if (hour !== null && !free.get(d)?.includes(hour)) setHour(null);
    setStatus('idle');
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready || status === 'sending' || day === null || hour === null) return;
    setStatus('sending');
    try {
      const { supabase } = await import('../../lib/supabase');
      const { data, error } = await supabase.rpc('book_landing_meeting', {
        p_at: `${day}T${pad(hour)}:00:00`,
        p_salon_name: name.trim(),
        p_address: address.trim(),
        p_phone: digits || null,
      });
      const res = data as { success?: boolean; error_code?: string } | null;
      if (!error && res?.success) {
        setStatus('done');
      } else if (res?.error_code === 'SLOT_TAKEN') {
        // ktoś zajął ten termin albo admin go zamknął po wczytaniu listy: bierzemy świeżą
        setHour(null);
        setStatus('taken');
        loadSlots().then(setSlots, () => {});
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  }

  const label =
    status === 'sending'
      ? 'Zapisuję…'
      : day === null || hour === null
        ? 'Wybierzcie dzień i godzinę'
        : !nameOk || !addressOk
          ? 'Wpiszcie nazwę i adres salonu'
          : !phoneOk
            ? 'Dokończcie numer albo go usuńcie'
            : `Umawiam: ${shortDate(day)}, ${hour}:00`;

  return (
    <section className="spotkanie" id="termin" ref={sectionRef}>
      <div className="spotkanie-w">
        <div className="spotkanie-opis">
          <p className="nadtytul">Pokaz Timelly u Was w salonie</p>
          <h2>Wybierzcie termin.</h2>
          <p>
            Wpadnę o godzinie, która Wam pasuje, choćby między wizytami. Na pokazanie wszystkiego wystarczy nawet 10 minut.
            Spotkanie może być w styczniu, ale umówić je trzeba do 31 grudnia.
          </p>
          <span className="chip jasny">
            Zapisy kończą się za <Countdown />
          </span>
        </div>

        <div className="karta" ref={cardRef}>
          {status === 'done' && day && hour !== null ? (
            <div className="potwierdzenie" role="status">
              <span className="ptaszek" aria-hidden="true">
                ✓
              </span>
              <h3>Do zobaczenia!</h3>
              <p className="termin-gotowy">
                <b>
                  {longDate(day)}, {hour}:00
                </b>
                <br />
                {name.trim()}, {address.trim()}
              </p>
              <p>
                Spotkanie umówione przed końcem roku, więc pół roku za 0 zł od startu systemu jest Wasze. Gdyby coś się
                zmieniło, napiszcie na{' '}
                <a href="mailto:support@timelly.pl">support@timelly.pl</a>.
              </p>
            </div>
          ) : ended ? (
            <div className="potwierdzenie">
              <h3>Zapisy zakończyły się 31 grudnia.</h3>
              <p>
                Chcecie zobaczyć Timelly? Napiszcie na <a href="mailto:support@timelly.pl">support@timelly.pl</a>.
              </p>
            </div>
          ) : (
            <form className="formularz" onSubmit={submit} noValidate>
              <fieldset>
                <legend>Dzień</legend>
                <div className="kal-glowa">
                  <button
                    type="button"
                    className="kal-strzalka"
                    onClick={() => setMonthIdx(mi - 1)}
                    disabled={mi === 0}
                    aria-label="Poprzedni miesiąc"
                  >
                    ‹
                  </button>
                  <b>
                    {MONTHS[month - 1]} {year}
                  </b>
                  <button
                    type="button"
                    className="kal-strzalka"
                    onClick={() => setMonthIdx(mi + 1)}
                    disabled={mi >= months.length - 1}
                    aria-label="Następny miesiąc"
                  >
                    ›
                  </button>
                </div>
                <div className="kal-siatka">
                  {['pon', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'].map((d) => (
                    <span className="dt" key={d}>
                      {d}
                    </span>
                  ))}
                  {monthCells(year, month - 1).map((d, i) =>
                    d ? (
                      <button
                        type="button"
                        key={d}
                        className="dzien"
                        disabled={!free.has(d)}
                        aria-pressed={day === d}
                        aria-label={longDate(d)}
                        onClick={() => pickDay(d)}
                      >
                        {parseDay(d).getDate()}
                      </button>
                    ) : (
                      <span key={`pusty-${i}`} />
                    ),
                  )}
                </div>
                {slots === 'error' ? (
                  <p className="blad" role="alert">
                    Nie udało się wczytać terminów. Odświeżcie stronę albo napiszcie na support@timelly.pl.
                  </p>
                ) : slots && free.size === 0 ? (
                  <p className="podpowiedz">Wolne terminy właśnie się skończyły. Napiszcie na support@timelly.pl, coś znajdziemy.</p>
                ) : null}
              </fieldset>

              <fieldset>
                <legend>Godzina</legend>
                {hours.length ? (
                  <div className="godziny">
                    {hours.map((h) => (
                      <button
                        type="button"
                        key={h}
                        className="godzina"
                        aria-pressed={hour === h}
                        onClick={() => {
                          setHour(h);
                          setStatus('idle');
                        }}
                      >
                        {h}:00
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="podpowiedz">
                    {slots === null
                      ? 'Wczytuję wolne terminy…'
                      : day
                        ? 'Ten dzień właśnie się zapełnił. Wybierzcie inny.'
                        : 'Najpierw wybierzcie dzień.'}
                  </p>
                )}
                {status === 'taken' ? (
                  <p className="blad" role="alert">
                    Ten termin ktoś właśnie zajął. Wybierzcie inną godzinę.
                  </p>
                ) : null}
              </fieldset>

              <fieldset className="pola">
                <legend>Salon</legend>
                <label>
                  Nazwa salonu
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="organization" maxLength={120} />
                </label>
                <label>
                  Adres
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    autoComplete="street-address"
                    placeholder="ul. Lipowa 1, Białystok"
                    maxLength={200}
                  />
                </label>
                <label>
                  <span>
                    Telefon <small>(jeśli chcecie)</small>
                  </span>
                  <span className="tel">
                    <span>+48</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="123 456 789"
                      value={digits}
                      onChange={(e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, 9))}
                    />
                  </span>
                </label>
              </fieldset>

              <button type="submit" className="btn ciemny wyslij" disabled={!ready || status === 'sending'}>
                {label}
              </button>
              {status === 'error' ? (
                <p className="blad" role="alert">
                  Nie udało się zapisać. Spróbujcie jeszcze raz albo napiszcie na support@timelly.pl.
                </p>
              ) : null}
              <p className="zgoda">
                Dane z formularza wykorzystamy tylko, żeby umówić spotkanie. <Link to="/privacy-policy">Polityka prywatności</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
