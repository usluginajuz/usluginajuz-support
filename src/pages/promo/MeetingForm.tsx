import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT_PHONE } from '../../lib/constants';
import { isHoliday } from './AppScreens';
import { Slowa, useOdslona, zaplanuj } from './odslona';
import { Countdown, pad, PHONE_SHOWN, PROMO_ACTIVE, PROMO_END } from './shared';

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

/** Pełne tygodnie pon–nd miesiąca razem z dniami sąsiednich miesięcy, jak w kalendarzu apki. */
function monthCells(year: number, month: number): string[] {
  const d = new Date(year, month, 1, 12);
  d.setDate(1 - ((d.getDay() + 6) % 7));
  const cells: string[] = [];
  do {
    for (let i = 0; i < 7; i++, d.setDate(d.getDate() + 1)) cells.push(isoDay(d));
  } while (d.getMonth() === month);
  return cells;
}

/** dzień → wolne pełne godziny */
type Slots = Map<string, number[]>;

/** Kropka słownie dla czytnika ekranu: kolor nie może być jedynym nośnikiem. */
const DOTS = { wolne: 'wolne terminy', malo: 'mało wolnych terminów' };

/**
 * Kropka dnia jak computeDotColor w apce: ponad połowa wolnych godzin → zielona, połowa i mniej → pomarańczowa.
 * Dzień bez wolnych godzin dostaje null: w danych nie różni się od nieczynnego, więc nie zgadujemy czerwonej.
 * shortcut: baza zwraca same wolne godziny bez grafiku, więc pojemność dnia to najwięcej wolnych godzin w jednym
 * wczytanym dniu (dzień w całości wolny); gdy get_landing_free_slots zacznie zwracać godziny pracy, liczyć z nich.
 */
function dayDot(free: Slots, day: string): keyof typeof DOTS | null {
  const n = free.get(day)?.length ?? 0;
  if (!n) return null;
  return n / Math.max(...[...free.values()].map((h) => h.length)) > 0.5 ? 'wolne' : 'malo';
}

/**
 * Dzień w grafiku bez wolnej godziny, czyli zajęty: czerwona kropka jak w apce. Bez świąt (mają czerwoną datę i szarą
 * kropkę) i bez dni, w które grafik nie pracuje.
 * shortcut: baza nie zwraca grafiku, więc dzień „w grafiku” to dzień tygodnia, w który choć raz jest wolna godzina, nie
 * później niż ostatni wczytany termin; wolne admina w taki dzień też wyjdzie jako zajęty. Gdy get_landing_free_slots
 * zacznie zwracać godziny pracy, liczyć z nich.
 */
function dayFull(free: Slots, day: string) {
  if (free.has(day) || isHoliday(parseDay(day))) return false;
  const days = [...free.keys()].sort();
  if (!days.length || day > days[days.length - 1]) return false;
  return days.some((d) => parseDay(d).getDay() === parseDay(day).getDay());
}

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

/**
 * Numer bez prefiksu kraju. Prefiks (+48, 48, 0048) odpada dopiero z pełnego numeru: z wklejki, z podpowiedzi
 * przeglądarki albo po wpisaniu ostatniej cyfry. Wpisywany z prefiksem mieści się w polu cały, bo ucięty do 9 cyfr
 * („485775549”) przeszedłby jako numer; 9 cyfr numeru z Radomia (48…) zostaje nietknięte.
 */
const phoneDigits = (v: string) => {
  const d = v.replace(/\D/g, '');
  if (/^(00)?48\d{9}$/.test(d)) return d.slice(-9);
  const prefix = /^(00)?48/.exec(d)?.[0].length ?? 0;
  return d.slice(0, prefix ? prefix + 8 : 9);
};

type Status = 'idle' | 'sending' | 'done' | 'left' | 'taken' | 'error';

/**
 * Zapis na pokaz Timelly u salonu: dzień, godzina, nazwa i adres salonu, telefon.
 * Bez konta: book_landing_meeting zapisuje wizytę w kalendarzu ukrytej firmy i zgłoszenie w firm_leads
 * („Numery firm z landingu” u admina). Bez wolnych terminów zostaje samo pole na numer (też firm_leads).
 */
export default function MeetingForm() {
  const [slots, setSlots] = useState<Slots | 'error' | null>(null);
  const [near, setNear] = useState(false);
  const [monthIdx, setMonthIdx] = useState(0);
  const [day, setDay] = useState<string | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  useOdslona(sectionRef);

  // terminy wczytujemy, dopiero gdy formularz jest blisko ekranu
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        setNear(true);
        loadSlots().then(
          (s) => {
            if (!alive) return;
            setSlots(s);
            // od razu najbliższy dzień z wolnym terminem: zostaje wybrać godzinę, bez szukania dnia w kalendarzu
            setDay((d) => d ?? [...s.keys()].sort()[0] ?? null);
          },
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
    if (status === 'done' || status === 'left') cardRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [status]);

  const free: Slots = slots instanceof Map ? slots : new Map();
  const noSlots = slots instanceof Map && free.size === 0;
  // samo pole na numer i potwierdzenie są dużo niższe od kalendarza: pytania pod kartą wjeżdżają na ekran bez przewijania
  useEffect(zaplanuj, [noSlots, status]);
  const months = [...new Set([...free.keys()].map((d) => d.slice(0, 7)))];
  if (months.length === 0) months.push(isoDay(new Date()).slice(0, 7));
  const mi = Math.min(monthIdx, months.length - 1);
  const [year, month] = months[mi].split('-').map(Number);
  const hours = day ? (free.get(day) ?? []) : [];
  const today = isoDay(new Date());
  // karta otwarta przed północą i dalej na ekranie: oferta z niej już minęła
  const ended = PROMO_ACTIVE && Date.now() >= PROMO_END;

  const nameOk = name.trim().length >= 2;
  const addressOk = address.trim().length >= 5;
  const phoneOk = digits.length === 9;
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
        p_phone: digits,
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

  async function leaveNumber(e: FormEvent) {
    e.preventDefault();
    if (!phoneOk || status === 'sending') return;
    setStatus('sending');
    try {
      const { supabase } = await import('../../lib/supabase');
      const { error } = await supabase.from('firm_leads').insert({ phone: `+48${digits}`, source: 'landing' });
      // 23505 = ten numer już jest, dla salonu to sukces
      setStatus(!error || error.code === '23505' ? 'left' : 'error');
    } catch {
      setStatus('error');
    }
  }

  const phoneLabel =
    digits.length > 9 ? 'Sprawdźcie numer telefonu' : digits ? 'Dokończcie numer telefonu' : 'Wpiszcie numer telefonu';
  const label =
    status === 'sending'
      ? 'Zapisuję…'
      : day === null || hour === null
        ? 'Wybierzcie dzień i godzinę'
        : !nameOk || !addressOk
          ? 'Wpiszcie nazwę i adres salonu'
          : !phoneOk
            ? phoneLabel
            : `Umawiam: ${shortDate(day)}, ${hour}:00`;

  const phoneField = (
    <label>
      Telefon
      <span className="tel">
        <span>+48</span>
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="123 456 789"
          value={digits}
          onChange={(e) => setDigits(phoneDigits(e.target.value))}
          required
        />
      </span>
    </label>
  );
  const sendError =
    status === 'error' ? (
      <p className="blad" role="alert">
        Nie udało się zapisać. Spróbujcie jeszcze raz albo napiszcie na support@timelly.pl.
      </p>
    ) : null;
  const consent = (
    <p className="zgoda">
      Dane z formularza wykorzystamy tylko, żeby umówić spotkanie. <Link to="/privacy-policy">Polityka prywatności</Link>
    </p>
  );

  return (
    <section className="spotkanie" id="termin" ref={sectionRef}>
      <div className="spotkanie-w">
        <div className="spotkanie-opis">
          <p className="nadtytul" data-odsl="gora">
            Pokaz Timelly u Was w salonie
          </p>
          <h2 data-odsl="slowa">
            <Slowa>{noSlots ? 'Zostawcie numer.' : 'Wybierzcie termin.'}</Slowa>
          </h2>
          <p data-odsl="gora">
            {noSlots
              ? 'Oddzwonimy i umówimy pokaz na godzinę, która Wam pasuje.'
              : 'Wpadnę o godzinie, która Wam pasuje, choćby między wizytami.'}{' '}
            Na pokazanie wszystkiego wystarczy nawet 10 minut.
          </p>
          {PROMO_ACTIVE && (
            <span className="chip jasny" data-odsl="gora">
              Zapisy kończą się za <Countdown />
            </span>
          )}
          <p className="zadzwon" data-odsl="gora">
            Wolicie zadzwonić? <a href={`tel:${CONTACT_PHONE}`}>{PHONE_SHOWN}</a>
          </p>
        </div>

        <div className="karta" ref={cardRef} data-odsl="karta">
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
                {PROMO_ACTIVE && 'Spotkanie umówione przed końcem roku, więc pół roku za 0 zł od startu systemu jest Wasze. '}
                Gdyby coś się zmieniło, napiszcie na{' '}
                <a href="mailto:support@timelly.pl">support@timelly.pl</a> albo zadzwońcie:{' '}
                <a href={`tel:${CONTACT_PHONE}`}>{PHONE_SHOWN}</a>.
              </p>
            </div>
          ) : ended ? (
            <div className="potwierdzenie">
              <h3>Zapisy zakończyły się 31 grudnia.</h3>
              <p>
                Chcecie zobaczyć Timelly? Napiszcie na <a href="mailto:support@timelly.pl">support@timelly.pl</a>.
              </p>
            </div>
          ) : status === 'left' ? (
            <div className="potwierdzenie" role="status">
              <span className="ptaszek" aria-hidden="true">
                ✓
              </span>
              <h3>Mamy Wasz numer.</h3>
              <p>
                Oddzwonimy na{' '}
                <b style={{ whiteSpace: 'nowrap' }}>+48 {digits.replace(/(...)(...)(...)/, '$1 $2 $3')}</b> i umówimy pokaz u Was
                w salonie.
                {PROMO_ACTIVE && ' Numer zostawiony przed końcem roku, więc pół roku za 0 zł od startu systemu jest Wasze.'}
              </p>
            </div>
          ) : noSlots ? (
            <form className="formularz" onSubmit={leaveNumber} noValidate>
              <fieldset className="pola">
                <legend>Teraz nie mamy wolnych terminów</legend>
                {PROMO_ACTIVE && (
                  <p className="podpowiedz">
                    Zostawcie numer do 31 grudnia, a pół roku za 0 zł od startu systemu jest Wasze, nawet jeśli spotkamy się później.
                  </p>
                )}
                {phoneField}
              </fieldset>
              <button type="submit" className="btn ciemny wyslij" disabled={!phoneOk || status === 'sending'}>
                {status === 'sending' ? 'Zapisuję…' : phoneOk ? 'Zostaw numer' : phoneLabel}
              </button>
              {sendError}
              {consent}
            </form>
          ) : (
            <form className="formularz" onSubmit={submit} noValidate>
              <fieldset>
                <legend>Dzień</legend>
                {/* kalendarz z apki (AppointmentCalendar): kółka, kropki dostępności, w trakcie wczytywania pulsują
                    (dopiero blisko ekranu: 22 animacje daleko pod ekranem podwajały pracę strony w spoczynku) */}
                <div className={slots === null && near ? 'kal laduje' : 'kal'}>
                  <div className="kal-gl">
                    <button
                      type="button"
                      className="kal-str"
                      onClick={() => setMonthIdx(mi - 1)}
                      disabled={mi === 0}
                      aria-label="Poprzedni miesiąc"
                    >
                      <i className="kal-prev" />
                    </button>
                    <b className="kal-mies" aria-live="polite">
                      {MONTHS[month - 1]} {year}
                    </b>
                    <button
                      type="button"
                      className="kal-str"
                      onClick={() => setMonthIdx(mi + 1)}
                      disabled={mi >= months.length - 1}
                      aria-label="Następny miesiąc"
                    >
                      <i className="kal-next" />
                    </button>
                  </div>
                  <div className="kal-siatka">
                    {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map((d) => (
                      <span className="kal-dt" key={d}>
                        {d}
                      </span>
                    ))}
                    {monthCells(year, month - 1).map((d) => {
                      // miniony albo z sąsiedniego miesiąca: szary, bez kropki
                      const off = d < today || d.slice(0, 7) !== months[mi];
                      const dot = off ? null : dayDot(free, d);
                      const holiday = !off && isHoliday(parseDay(d));
                      // po wczytaniu dzień bez wolnej godziny wygląda jak nieczynny w apce: szara liczba i szara kropka
                      const closed = !off && slots !== null && !dot;
                      // dziś nie da się umówić (terminy od jutra), więc dzisiejszy dzień nie jest „zajęty”
                      const full = closed && d !== today && dayFull(free, d);
                      const cls = ['kal-dzien', off && 'wyl', !off && d === today && 'dzis', holiday && 'swieto', closed && 'niedost'];
                      const label = [longDate(d), holiday && 'święto', dot ? DOTS[dot] : closed && slots instanceof Map && 'brak wolnych terminów'];
                      return (
                        <button
                          type="button"
                          key={d}
                          className={cls.filter(Boolean).join(' ')}
                          disabled={!dot}
                          aria-pressed={day === d}
                          aria-current={d === today ? 'date' : undefined}
                          aria-label={label.filter(Boolean).join(', ')}
                          onClick={() => pickDay(d)}
                        >
                          <span className="kal-kolo">{parseDay(d).getDate()}</span>
                          {off ? null : <i className={dot ? `kal-kropka ${dot}` : full ? 'kal-kropka pelne' : 'kal-kropka'} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {slots === 'error' ? (
                  <p className="blad" role="alert">
                    Nie udało się wczytać terminów. Odświeżcie stronę albo napiszcie na support@timelly.pl.
                  </p>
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
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="organization" maxLength={120} required />
                </label>
                <label>
                  Adres
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    autoComplete="street-address"
                    placeholder="ul. Lipowa 1, Białystok"
                    maxLength={200}
                    required
                  />
                </label>
                {phoneField}
              </fieldset>

              <button type="submit" className="btn ciemny wyslij" disabled={!ready || status === 'sending'}>
                {label}
              </button>
              {sendError}
              {consent}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
