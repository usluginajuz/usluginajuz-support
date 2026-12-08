import type { CSSProperties, ReactNode } from 'react';
import { GLIFY, METRYKA, type NazwaIkony } from './ikony';
import { asset } from './shared';

/**
 * Trzy ekrany aplikacji w „Tak to działa” — kopia wyglądu apki 1:1 (układ, kolory, rozmiary i ikony z kodu
 * React Native; 1 px = 1 dp, ramka telefonu skaluje całość). Zmiana wyglądu w apce = poprawka tutaj i w apka.css.
 * Źródła: CompanyScreen (CompanyProfileCard, ServiceSelector, AppointmentCalendar, EmployeeCompareSlotPicker,
 * AppointmentSummary, BookingResultModal), ColumnedTimelineView + AppointmentBlock, DayNavigationHeader,
 * AppointmentsListScreen + AppointmentCard, FancyTabs.
 * Stan jak u stałego użytkownika: salon bez własnego logo (apka daje wtedy ikonę Timelly) i bez opinii (5.0 bez licznika).
 * Klasy `anim` + nazwa klatek oraz znaczniki `stuk` / `palec` to animacja (apka.css, koniec pliku), nie wygląd apki.
 */

// Kolory apki (constants/colors.ts, jasny motyw)
const NAVY = '#1b1c38';
const T1 = '#111827';
const T2 = '#6B7280';
const T3 = '#9CA3AF';
const GREEN = '#059669';
const ORANGE = '#F59E0B';

// ── Salon z pokazu: 2 osoby, 4 usługi w kolorach z palety apki (SERVICE_COLOR_PALETTE, po kolei) ──
const SERVICES = {
  manicure: { name: 'Manicure hybrydowy', price: '120 zł', dur: '1h', min: 60, color: '#C2410C' },
  rzesy: { name: 'Przedłużanie rzęs', price: '180 zł', dur: '2h', min: 120, color: '#F9A8D4' },
  henna: { name: 'Henna brwi', price: '60 zł', dur: '30min', min: 30, color: '#78350F' },
  pedicure: { name: 'Pedicure', price: '100 zł', dur: '1h', min: 60, color: '#D4A72C' },
} as const;
type ServiceId = keyof typeof SERVICES;
const SERVICE_IDS = Object.keys(SERVICES) as ServiceId[];

const STAFF = ['Ania', 'Kasia'];

type Visit = { col: number; start: string; end: string; client: string; service: ServiceId; online?: boolean; isNew?: boolean };
/** Dzień pokazu w kalendarzu salonu; `isNew` to rezerwacja, którą na pierwszym telefonie robi klient. */
const VISITS: Visit[] = [
  { col: 0, start: '10:00', end: '11:00', client: 'Marta Kowalska', service: 'manicure', online: true, isNew: true },
  { col: 0, start: '11:30', end: '13:30', client: 'Ewa Nowak', service: 'rzesy', online: true },
  { col: 0, start: '14:00', end: '14:30', client: 'Zuzanna Lis', service: 'henna' },
  { col: 1, start: '09:00', end: '11:00', client: 'Oliwia Pawlak', service: 'rzesy' },
  { col: 1, start: '11:30', end: '12:30', client: 'Natalia Kaczmarek', service: 'pedicure', online: true },
  { col: 1, start: '13:00', end: '14:00', client: 'Monika Zając', service: 'manicure' },
  { col: 1, start: '14:30', end: '15:00', client: 'Kinga Wróbel', service: 'henna' },
];
const NEW_VISIT = VISITS[0];

// Grafik salonu z pokazu: 9–17, godziny co 30 min (domyślna gęstość w apce), oś kalendarza godzinę szerzej
const OPEN_H = 9;
const CLOSE_H = 17;
const SLOT_STEP = 30;
const minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Wolne godziny osoby `col` na usługę trwającą `len` minut: w grafiku, co pół godziny, bez kolizji z jej wizytami. */
function freeSlots(col: number, len: number, visits: Visit[]) {
  const busy = visits.filter((v) => v.col === col).map((v) => [minutes(v.start), minutes(v.end)]);
  const out: string[] = [];
  for (let t = OPEN_H * 60; t + len <= CLOSE_H * 60; t += SLOT_STEP) {
    if (busy.every(([from, to]) => t + len <= from || t >= to)) out.push(hhmm(t));
  }
  return out;
}

/**
 * Kropka dostępności dnia jak computeDotColor w apce: wolne godziny rozpoczęcia (suma po osobach) do wszystkich
 * w grafiku; zajętość od połowy w górę daje pomarańczową. Dzień pokazu ma wolnych 8 z 16, więc jest pomarańczowy.
 */
function dayDot(visits: Visit[], len: number) {
  const free = new Set(STAFF.flatMap((_, col) => freeSlots(col, len, visits))).size;
  return free / (((CLOSE_H - OPEN_H) * 60) / SLOT_STEP) > 0.5 ? GREEN : ORANGE;
}
const BOOKED_BEFORE = VISITS.filter((v) => !v.isNew);
const PICKED_DOT = dayDot(BOOKED_BEFORE, SERVICES[NEW_VISIT.service].min);

// Sekundy cyklu, w których palec dotyka ekranu klienta — te same chwile mają klatki w apka.css
const TAP = { day: 2.5, slot: 4.9, next: 5.9, confirm: 7.2 };
const DRAG = { toCalendar: 0.8, toSlots: 3.1 };

// ── Daty: pokaz zawsze dzieje się „pojutrze”, więc nigdy nie wygląda na stary ──
const WD_SHORT = ['Niedz.', 'Pon.', 'Wt.', 'Śr.', 'Czw.', 'Pt.', 'Sob.'];
const WD_LONG = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
const MONTH_NOM = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
const MONTH_GEN = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const MONTH_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

// shortcut: tylko święta o stałej dacie (utils/polishHolidays.ts w apce liczy też ruchome); promocja kończy się 31.12
const HOLIDAYS = new Set(['1-1', '1-6', '5-1', '5-3', '8-15', '11-1', '11-11', '12-24', '12-25', '12-26']);
const isHoliday = (d: Date) => HOLIDAYS.has(`${d.getMonth() + 1}-${d.getDate()}`);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();
// Salon z pokazu przyjmuje pn–sob, także w święta (domyślny holiday_mode 'show': święto ma tylko czerwoną datę).
const isWorkday = (d: Date) => d.getDay() !== 0;
const isPlain = (d: Date) => isWorkday(d) && !isHoliday(d);
/**
 * Dzień, który klient stuka w kalendarzu: zwykły (bez czerwonej daty), po którym też jest zwykły dzień, bo lista godzin
 * pokazuje oba. Najchętniej dwa dni po zaznaczonym i w tym samym miesiącu — kalendarz stoi na miesiącu zaznaczonego dnia.
 */
function pickDay(start: Date) {
  const good = (d: Date) => isPlain(d) && isPlain(addDays(d, 1));
  const sameMonth: Date[] = [];
  for (let d = addDays(start, 2); d.getMonth() === start.getMonth(); d = addDays(d, 1)) sameMonth.push(d);
  if (addDays(start, 1).getMonth() === start.getMonth()) sameMonth.push(addDays(start, 1));
  let day = sameMonth.find(good) ?? sameMonth.find(isPlain);
  if (!day) for (day = addDays(start, 1); !good(day); day = addDays(day, 1));
  return day;
}
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
const longDate = (d: Date) => `${WD_LONG[d.getDay()]}, ${d.getDate()} ${MONTH_GEN[d.getMonth()]}`;

/** `start`: dzień zaznaczony po wejściu na profil; `day`: dzień, który klient wybiera w pokazie; `next`: następny po nim. */
export type DemoDates = { today: Date; start: Date; day: Date; next: Date };
export function demoDates(): DemoDates {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // jak w apce: zaznaczone jest dziś, a gdy salon dziś nie przyjmuje — pierwszy dzień z wolną godziną (telefon z pokazu ma zawsze 09:41)
  let start = today;
  while (!isWorkday(start)) start = addDays(start, 1);
  const day = pickDay(start);
  return { today, start, day, next: addDays(day, 1) };
}

// ── Klocki wspólne ──

/** Ikona = glif fontu; pudełko jak <Text fontSize={s}> w React Native (szerokość s, wysokość ascent − descent). */
function Ic({ n, s, c, style }: { n: NazwaIkony; s: number; c: string; style?: CSSProperties }) {
  const [asc, desc] = METRYKA[n.split(':')[0]];
  const h = asc - desc;
  return (
    <svg className="ic" width={s} height={+((s * h) / 512).toFixed(2)} viewBox={`0 ${-asc} 512 ${h}`} style={{ color: c, ...style }} aria-hidden="true">
      <path fill="currentColor" d={GLIFY[n]} />
    </svg>
  );
}

/** Ślad stuknięcia palcem o czasie `at` (sekunda cyklu); rodzic musi mieć position. */
const Tap = ({ at }: { at: number }) => <i className="stuk anim" style={{ '--d': `${at}s` } as CSSProperties} />;

function wifiPath() {
  const cx = 8.5;
  const cy = 11.6;
  const a0 = (225 * Math.PI) / 180;
  const a1 = (315 * Math.PI) / 180;
  const pt = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  const ring = (r0: number, r1: number) => `M${pt(r1, a0)}A${r1} ${r1} 0 0 1 ${pt(r1, a1)}L${pt(r0, a1)}A${r0} ${r0} 0 0 0 ${pt(r0, a0)}Z`;
  return `M${cx} ${cy}L${pt(3.4, a0)}A3.4 3.4 0 0 1 ${pt(3.4, a1)}Z${ring(5.2, 7.5)}${ring(9.3, 11.6)}`;
}
const WIFI = wifiPath();

/** Pasek statusu iPhone'a: godzina, wyspa, zasięg, wi-fi, bateria. */
function StatusBar({ className = '' }: { className?: string }) {
  return (
    <div className={`sb ${className}`}>
      <span className="sb-czas">09:41</span>
      <span className="sb-wyspa" />
      <span className="sb-ikony">
        <svg width="19" height="12" viewBox="0 0 19 12" aria-hidden="true">
          <rect x="0" y="8" width="3.2" height="4" rx="1" />
          <rect x="5.27" y="5.6" width="3.2" height="6.4" rx="1" />
          <rect x="10.53" y="3" width="3.2" height="9" rx="1" />
          <rect x="15.8" y="0" width="3.2" height="12" rx="1" />
        </svg>
        <svg width="17" height="12.3" viewBox="0 0 17 12.3" aria-hidden="true">
          <path d={WIFI} />
        </svg>
        <svg width="27.3" height="13" viewBox="0 0 27.3 13" aria-hidden="true">
          <rect x="0.5" y="0.5" width="24" height="12" rx="3.8" fill="none" stroke="currentColor" strokeOpacity=".35" />
          <rect x="2" y="2" width="21" height="9" rx="2.5" />
          <path d="M25.8 4.3v4.4c.9-.4 1.5-1.2 1.5-2.2s-.6-1.8-1.5-2.2z" fillOpacity=".4" />
        </svg>
      </span>
    </div>
  );
}

const Avatar = ({ letter, size }: { letter: string; size: number }) => (
  <span className="awatar" style={{ width: size, height: size, fontSize: size * 0.45, lineHeight: `${size}px` }}>
    {letter}
  </span>
);

/** Białe kółko z globusem: wizyta zarezerwowana przez klienta (ClientGlobe w apce). */
const Globe = ({ size }: { size: number }) => (
  <span className="glob" style={{ width: size + 5, height: size + 5 }}>
    <Ic n="Feather:globe" s={size} c={NAVY} />
  </span>
);

function TabBar({ active }: { active: number }) {
  const tabs: [NazwaIkony, string][] = [
    ['AntDesign:home', 'Firma'],
    ['AntDesign:calendar', 'Rezerwacje'],
    ['AntDesign:user-switch', 'Profil'],
  ];
  return (
    <div className="taby">
      {tabs.map(([icon, label], i) => (
        <div className={i === active ? 'tab akt' : 'tab'} key={label}>
          <span className="tab-ik">
            <Ic n={icon} s={i === active ? 24 : 22} c={i === active ? NAVY : T3} />
          </span>
          <span className="tab-et">{label}</span>
        </div>
      ))}
      <i className="home-ind" />
    </div>
  );
}

const EmployeeDropdown = () => (
  <div className="dropdown">
    <span className="dd-lewo">
      <span className="dd-ikona">
        <Ic n="AntDesign:team" s={16.8} c={NAVY} />
      </span>
      <span className="dd-nazwa">Wszyscy Pracownicy</span>
    </span>
    <Ic n="AntDesign:down" s={16} c={T2} />
  </div>
);

/** Pasek dni tygodnia (DayNavigationHeader); `counts` = wersja z listy rezerwacji z liczbą wizyt pod dniem. */
function WeekStrip({ d, counts }: { d: DemoDates; counts?: (date: Date) => ReactNode }) {
  const monday = mondayOf(d.day);
  const list = !!counts;
  return (
    <div className={list ? 'pasek-dni lista' : 'pasek-dni'}>
      <div className="pd-wiersz">
        {list ? null : (
          <span className="pd-tydz">
            <Ic n="MaterialCommunityIcons:chevron-double-left" s={22} c={T2} />
          </span>
        )}
        <span className={list && monday <= d.today ? 'pd-strz wylacz' : 'pd-strz'}>
          <Ic n="Ionicons:chevron-back" s={20} c={NAVY} />
        </span>
        <div className="pd-dni">
          {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((date) => {
            const past = date < d.today;
            const open = !past && date.getDay() !== 0;
            const cls = ['pd-pig', past && 'przesz', sameDay(date, d.today) && 'dzis', sameDay(date, d.day) && 'wybr'].filter(Boolean).join(' ');
            const dot = <i className="pd-kropka" style={open ? { background: GREEN } : undefined} />;
            const count = open ? counts?.(date) : null;
            // adjustsFontSizeToFit w apce: „Niedz.” nie mieści się w pigułce i jest zmniejszane
            const nameStyle = date.getDay() === 0 ? { fontSize: list ? 9.8 : 8 } : undefined;
            return (
              <div className="pd-dzien" key={date.getTime()}>
                <div className={cls}>
                  <span className="pd-nazwa" style={nameStyle}>
                    {WD_SHORT[date.getDay()]}
                  </span>
                  <span className="pd-num" style={!past && isHoliday(date) ? { color: 'var(--err)' } : undefined}>
                    {date.getDate()}
                  </span>
                  {list ? <span className="pd-slot">{count ?? dot}</span> : dot}
                </div>
              </div>
            );
          })}
        </div>
        <span className="pd-strz">
          <Ic n="Ionicons:chevron-forward" s={20} c={NAVY} />
        </span>
        {list ? null : (
          <span className="pd-tydz">
            <Ic n="MaterialCommunityIcons:chevron-double-right" s={22} c={T2} />
          </span>
        )}
      </div>
    </div>
  );
}

// ── 1. Klient: profil salonu → dzień → godzina u wybranej osoby → podsumowanie → „Wizyta umówiona” ──

/** Tygodnie miesiąca, w którym wypada dzień pokazu (od poniedziałku). */
function monthWeeks(d: DemoDates) {
  const first = new Date(d.day.getFullYear(), d.day.getMonth(), 1);
  const last = new Date(d.day.getFullYear(), d.day.getMonth() + 1, 0);
  const weeks: Date[][] = [];
  for (let w = mondayOf(first); w <= last; w = addDays(w, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(w, i)));
  return weeks;
}
/** Dzień bez kropki dostępności: miniony albo z sąsiedniego miesiąca. */
const isOffDay = (date: Date, d: DemoDates) => date.getMonth() !== d.day.getMonth() || date < d.today;
const calendarRowsHeight = (d: DemoDates) => monthWeeks(d).reduce((sum, week) => sum + (week.every((date) => isOffDay(date, d)) ? 46 : 55), 0);

function MonthCalendar({ d }: { d: DemoDates }) {
  const weeks = monthWeeks(d);
  return (
    <div className="kal">
      <div className="kal-gl">
        <span className="kal-str">
          <i className="kal-prev" />
        </span>
        <span className="kal-mies">
          {MONTH_NOM[d.day.getMonth()]} {d.day.getFullYear()}
        </span>
        <span className="kal-str">
          <i className="kal-next" />
        </span>
      </div>
      <div className="kal-dni-tyg">
        {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      {weeks.map((week) => (
        <div className="kal-tydz" key={week[0].getTime()}>
          {week.map((date) => {
            const off = isOffDay(date, d);
            const sunday = date.getDay() === 0;
            const picked = sameDay(date, d.day);
            const cls = ['kal-dzien', off && 'wyl', !off && sameDay(date, d.today) && 'dzis', !off && isHoliday(date) && 'swieto', !off && sunday && 'niedost']
              .filter(Boolean)
              .join(' ');
            return (
              <div className="kal-kom" key={date.getTime()}>
                <div className={cls}>
                  <div className="kal-kolo">
                    {date.getDate()}
                    {/* obwódka dnia zaznaczonego po wejściu przechodzi na dzień, który stuknie klient */}
                    {!off && sameDay(date, d.start) ? <b className="anim do-dzien">{date.getDate()}</b> : null}
                    {picked ? <b className="anim od-dzien">{date.getDate()}</b> : null}
                  </div>
                  {off ? null : <i className="kal-kropka" style={{ background: sunday ? T3 : picked ? PICKED_DOT : GREEN }} />}
                  {picked ? <Tap at={TAP.day} /> : null}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const DateChip = ({ date, className = '' }: { date: Date; className?: string }) => (
  <span className={`data-chip ${className}`}>
    <Ic n="AntDesign:calendar" s={15} c={NAVY} />
    {longDate(date)}
  </span>
);

/**
 * Jeden dzień w trybie „Konkretny” (domyślnym): godziny w kolumnach pracowników. Po wyborze godziny apka
 * podświetla kolumnę tej osoby i przygasza pozostałe, we wszystkich dniach naraz (warstwy `od-slot`).
 */
function CompareDay({ date, before, visits, len, pick }: { date: Date; before?: Date; visits: Visit[]; len: number; pick?: Visit }) {
  const perEmployee = STAFF.map((_, col) => freeSlots(col, len, visits));
  const rows = [...new Set(perEmployee.flat())].sort();
  const hours = [...new Set(rows.map((slot) => slot.slice(0, 2)))];
  const focus = NEW_VISIT.col;
  return (
    <div className="dzien-sekcja">
      <div className="dzien-nagl">
        {before ? (
          // lista zaczyna się od zaznaczonego dnia: po stuknięciu w kalendarzu nagłówek zmienia datę
          <span className="chip-stos">
            <DateChip date={before} className="anim do-dzien" />
            <DateChip date={date} className="anim od-dzien" />
          </span>
        ) : (
          <DateChip date={date} />
        )}
        <i className="odstep" />
        {before ? (
          // kropka dostępności zmienia się razem z datą: zaznaczony na wejściu dzień jest wolny
          <span className="chip-stos">
            <i className="kropka-dost anim do-dzien" style={{ background: GREEN }} />
            <i className="kropka-dost anim od-dzien" style={{ background: dayDot(visits, len) }} />
          </span>
        ) : (
          <i className="kropka-dost" style={{ background: dayDot(visits, len) }} />
        )}
      </div>
      <div className="por">
        <div className="por-nagl">
          {STAFF.map((name, col) => (
            <div className="por-kol por-osoba" key={name}>
              <span className="por-ring">
                <Avatar letter={name[0]} size={28} />
                {col === focus ? <i className="anim od-slot" /> : null}
              </span>
              <span className="por-imie">
                {name}
                {col === focus ? <b className="anim od-slot">{name}</b> : null}
              </span>
              {col === focus ? null : <i className="por-gasnie anim od-slot" />}
            </div>
          ))}
        </div>
        <div className="por-wiersze">
          {hours.map((h, i) => (
            <div key={h}>
              <div className={i === 0 ? 'por-dziel pierwsza' : 'por-dziel'}>
                <span>{+h}:00</span>
                <i />
              </div>
              {rows
                .filter((slot) => slot.startsWith(h))
                .map((slot) => (
                  <div className="por-wiersz" key={slot}>
                    {perEmployee.map((free, col) => {
                      const picked = pick?.col === col && pick.start === slot;
                      return (
                        <div className="por-kol" key={col}>
                          {free.includes(slot) ? (
                            <span className="slot-m">
                              {slot}
                              {picked ? <b className="anim od-slot">{slot}</b> : null}
                              {picked ? <Tap at={TAP.slot} /> : null}
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))}
            </div>
          ))}
          {STAFF.map((name, col) =>
            col === focus ? null : <i className="por-zaslona anim od-slot" style={{ left: `${(100 * col) / STAFF.length}%`, width: `${100 / STAFF.length}%` }} key={name} />,
          )}
        </div>
        <div className="por-stopka">
          {STAFF.map((name) => (
            <span className="por-kol" key={name}>
              do {CLOSE_H}:00
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const PROFILE_ACTIONS: [NazwaIkony, string][] = [
  ['Ionicons:heart-outline', '#EF4444'],
  ['Ionicons:navigate-outline', '#0EA5E9'],
  ['Ionicons:call-outline', '#22C55E'],
  ['Ionicons:images-outline', '#8B5CF6'],
  ['Ionicons:share-social-outline', '#06B6D4'],
];

/** Koniec cyklu: treść ekranu rozpływa się w tło i pokaz wraca do początku; pasek stanu i wskaźnik na dole (system, nie apka) zostają. */
const Curtain = () => (
  <div className="kurtyna anim">
    <StatusBar />
    <i className="home-ind" />
  </div>
);

export function ClientScreen({ d }: { d: DemoDates }) {
  const picked = SERVICES[NEW_VISIT.service];
  // --y1 / --y2: przewinięcie do kalendarza i do godzin; --c1 / --c2: ile z tego ciągnie palec.
  // --y2 to miejsce, w które apka sama przewija po wyborze usługi: lista pracowników 16 px pod górną krawędzią (scrollToSlotPicker).
  // Kalendarz zmienia wysokość z datą: tydzień ma 55 px, a taki bez ani jednego przyszłego dnia (bez kropek) 46 px.
  const scroll = { '--y1': `${-(230 + calendarRowsHeight(d))}px`, '--y2': `${-(804 + calendarRowsHeight(d))}px`, '--c1': '-260px', '--c2': '-300px' } as CSSProperties;
  return (
    <div className="apka klient">
      {/* ekran rezerwacji; pod arkuszem „Potwierdzenie” odsuwa się i maleje jak przy pageSheet na iOS */}
      <div className="widok anim" style={scroll}>
        <div className="sb" />
        <span className="wstecz">
          <Ic n="Ionicons:chevron-back" s={24} c="#FFFFFF" />
        </span>
        <div className="okno">
          <div className="przew anim">
            <div className="profil">
              <div className="profil-gora">
                <img className="logo" src={asset('ikona-apki.png')} alt="" width={80} height={80} />
                <div className="profil-info">
                  <div className="profil-nazwa">Twój salon</div>
                  <div className="profil-ocena">
                    <Ic n="AntDesign:star" s={14} c="#F59E0B" />
                    <span>5.0</span>
                    <Ic n="AntDesign:right" s={10} c={T3} style={{ marginLeft: 2 }} />
                  </div>
                  <div className="profil-adres">
                    <Ic n="Ionicons:location-outline" s={13} c={T3} />
                    <span>Białystok, Lipowa 1</span>
                  </div>
                </div>
              </div>
              <div className="akcje">
                {PROFILE_ACTIONS.map(([icon, color]) => (
                  <span className="akcja" style={{ background: `${color}15` }} key={icon}>
                    <Ic n={icon} s={18} c={color} />
                  </span>
                ))}
              </div>
            </div>

            <div className="uslugi">
              <div className="uslugi-tytul">Wybierz usługę</div>
              <div className="uslugi-lista">
                {SERVICE_IDS.map((id) => {
                  const s = SERVICES[id];
                  // pierwsza usługa jest w apce zaznaczona od wejścia
                  return (
                    <div className={id === NEW_VISIT.service ? 'karta-uslugi wybrana' : 'karta-uslugi'} key={id}>
                      <div className="radio-kol">
                        <div className="radio" />
                      </div>
                      <div className="karta-tresc">
                        <div className="karta-nazwa">{s.name}</div>
                        <div className="karta-detale">
                          <span className="detal">
                            <Ic n="AntDesign:wallet" s={14} c={T2} />
                            {s.price}
                          </span>
                          <span className="detal">
                            <Ic n="AntDesign:clock-circle" s={14} c={T2} />
                            {s.dur}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rez">
              <div className="rez-tytul">Wybierz termin</div>
              <MonthCalendar d={d} />
              <div className="tryb">
                <span className="tryb-btn aktywny">Konkretny</span>
                <span className="tryb-btn">Dowolny</span>
              </div>
              <EmployeeDropdown />
              <div className="sloty">
                <CompareDay date={d.day} before={d.start} visits={BOOKED_BEFORE} len={picked.min} pick={NEW_VISIT} />
                <CompareDay date={d.next} visits={[]} len={picked.min} />
              </div>
            </div>
          </div>
        </div>
        <i className="suwak anim" />
        <i className="palec anim" style={{ '--d': `${DRAG.toCalendar}s`, '--dy': 'var(--c1)', top: 590 } as CSSProperties} />
        <i className="palec anim" style={{ '--d': `${DRAG.toSlots}s`, '--dy': 'var(--c2)', top: 610 } as CSSProperties} />
        <div className="pasek-dol">
          <div className="przycisk nieaktywny">Dalej</div>
          <div className="przycisk aktywny anim od-slot">Dalej</div>
          <Tap at={TAP.next} />
          <i className="home-ind" />
        </div>
        <i className="mrok anim" />
      </div>

      <div className="arkusz anim">
        <div className="ark-nagl">
          <Ic n="AntDesign:close" s={24} c={T1} />
          <span className="ark-tytul">Potwierdzenie</span>
          <i style={{ width: 24 }} />
        </div>
        <div className="ark-tresc">
          <div className="podsum">
            <div className="podsum-tytul">Podsumowanie wizyty</div>
            <div className="wiersz">
              <div className="wiersz-in">
                <span className="lead-ring">
                  <Avatar letter={STAFF[NEW_VISIT.col][0]} size={37} />
                </span>
                <div className="wiersz-main">
                  <div className="wiersz-etyk">Pracownik</div>
                  <div className="wiersz-wart mocna">{STAFF[NEW_VISIT.col]}</div>
                </div>
              </div>
            </div>
            <div className="wiersz">
              <div className="wiersz-in">
                <span className="lead">
                  <Ic n="AntDesign:tags" s={20} c={NAVY} />
                </span>
                <div className="wiersz-main">
                  <div className="wiersz-etyk">Usługi (1)</div>
                  <div className="usl-wiersz">
                    <span className="usl-nazwa">
                      {picked.name}
                      <span className="usl-czas"> · {picked.dur}</span>
                    </span>
                    <span className="usl-cena">{picked.price}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="wiersz">
              <div className="wiersz-in">
                <span className="lead">
                  <Ic n="AntDesign:calendar" s={20} c={NAVY} />
                </span>
                <div className="wiersz-main">
                  <div className="wiersz-etyk">Data i godzina</div>
                  <div className="wiersz-wart">
                    {longDate(d.day)}
                    {d.day.getFullYear() === d.today.getFullYear() ? null : ` ${d.day.getFullYear()}`}
                  </div>
                </div>
                <span className="godz-duza">{NEW_VISIT.start}</span>
              </div>
            </div>
            <div className="razem">
              <span className="razem-etyk">
                Razem<span className="usl-czas"> · {picked.dur}</span>
              </span>
              <span className="godz-duza">{picked.price}</span>
            </div>
          </div>
          <div className="notatka">
            <Ic n="AntDesign:message" s={18} c="#73a8dc" />
            <span className="notatka-tekst">Dodaj notatkę dla firmy</span>
            <span className="notatka-opc">opcjonalnie</span>
          </div>
        </div>
        <div className="ark-stopka">
          <div className="przycisk aktywny">Potwierdź wizytę</div>
          {/* po stuknięciu, do zamknięcia arkusza: przycisk wyłączony z napisem „Rezerwuję...” */}
          <div className="rezerwuje anim">
            <div className="przycisk nieaktywny">Rezerwuję...</div>
          </div>
          <Tap at={TAP.confirm} />
          <i className="home-ind" />
        </div>
      </div>

      {/* arkusz najpierw się zamyka, więc okno wyniku leży na ekranie rezerwacji z nadal zaznaczoną godziną */}
      <div className="zaslona anim">
        <div className="modal-wynik">
          <div className="wynik-ikona">
            <Ic n="AntDesign:check-circle" s={32} c="#22C55E" />
          </div>
          <div className="wynik-tytul">Wizyta umówiona</div>
          <div className="wynik-tekst">Wizyta została pomyślnie zarezerwowana.</div>
          <div className="wynik-sms">Wyślemy SMS z przypomnieniem przed wizytą.</div>
          <div className="do-kal">
            <Ic n="AntDesign:calendar" s={14} c="#3B82F6" />
            <span>Dodaj do kalendarza</span>
          </div>
          <div className="btn-ok">Ok</div>
        </div>
      </div>

      {/* godzina i ikony systemu są nad aplikacją: nie maleją z ekranem, pod arkuszem robią się białe */}
      <StatusBar className="sb-nad anim" />
      <Curtain />
    </div>
  );
}

// ── 2. Kalendarz firmy: dzień pokazu w kolumnach pracowników ──

const START_H = OPEN_H - 1; // oś pokazuje godzinę przed grafikiem i godzinę po nim
const END_H = CLOSE_H + 1;
const HOUR_H = 80;
const GRID_PAD = 8;
const durLabel = (m: number) => (m < 60 ? `${m}m` : m % 60 === 0 ? `${m / 60}h` : `${Math.floor(m / 60)}h${m % 60}`);
/** tileTextColor z apki: ciemny tekst na jasnym kolorze usługi, jasny na ciemnym. */
function tileText(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? T1 : '#F5F6FA';
}

function Tile({ v }: { v: Visit }) {
  const len = minutes(v.end) - minutes(v.start);
  const color = SERVICES[v.service].color;
  const style = {
    '--k': v.col,
    '--c': color,
    '--tc': tileText(color),
    top: GRID_PAD - 1 + ((minutes(v.start) - START_H * 60) * HOUR_H) / 60,
    height: (len * HOUR_H) / 60,
  } as CSSProperties;
  return (
    <div className={v.isNew ? 'kafel nowa anim' : 'kafel'} style={style}>
      <div className="kafel-tresc">
        <div className="kafel-czas">
          {v.start} - {v.end} · {durLabel(len)}
        </div>
        <div className="kafel-klient">
          {v.online ? <Globe size={9} /> : null}
          <span>{v.client}</span>
        </div>
        <div className="kafel-usluga">{SERVICES[v.service].name}</div>
      </div>
      {v.isNew ? <span className="kafel-new anim">NEW</span> : null}
    </div>
  );
}

export function CalendarScreen({ d }: { d: DemoDates }) {
  const hours = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);
  // ostatnia kolumna nie ma kreski z prawej strony, więc kreskowanie dochodzi w niej do krawędzi
  const hatch = (k: number) => (k === STAFF.length - 1 ? 'kreski ost' : 'kreski');
  return (
    <div className="apka kalendarz">
      <StatusBar />
      <div className="firm-nagl">
        <span className="kw42">
          <Ic n="Ionicons:calendar-outline" s={20} c={T2} />
        </span>
        <EmployeeDropdown />
        <span className="kw42">
          <Ic n="MaterialCommunityIcons:cog-outline" s={20} c={T2} />
        </span>
      </div>
      <WeekStrip d={d} />
      <div className="tl">
        <div className="tl-data">
          <div className="stepper">
            <span className="st-minus">
              <Ic n="AntDesign:minus" s={11} c={T1} />
            </span>
            {Array.from({ length: 7 }, (_, i) => {
              const edge = i === 0 || i === 6;
              return <i key={i} style={{ left: 28 + (i * 62.5) / 6, top: edge ? 6 : 9, height: edge ? 14 : 8 }} />;
            })}
            <span className="st-plus">
              <Ic n="AntDesign:plus" s={11} c={T1} />
            </span>
          </div>
          <span className="data-pig">
            {d.day.getDate()} {MONTH_SHORT[d.day.getMonth()]} {d.day.getFullYear()}
          </span>
          <span className="tl-prawe">
            <span className="chip-new anim">
              <Ic n="AntDesign:check" s={12} c="#EF4444" />
              NEW<b>1</b>
            </span>
          </span>
        </div>
        <div className="tl-glowna">
          <div className="tl-godz">
            <div className="tl-godz-nagl" />
            <div className="tl-godz-cialo">
              <div className="tl-godz-in">
                {hours.map((h, i) => (
                  <span className="etyk" style={{ top: i * HOUR_H }} key={h}>
                    {String(h).padStart(2, '0')}:00
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="tl-pow">
            <div className="tl-nagl">
              {STAFF.map((name) => (
                <span className="tl-kom" key={name}>
                  {name}
                </span>
              ))}
            </div>
            <div className="tl-cialo">
              <div className="tl-siatka" style={{ height: GRID_PAD + (END_H - START_H) * HOUR_H }}>
                {/* godzina przed grafikiem i po nim: kreskowanie */}
                {STAFF.map((name, k) => (
                  <i className={hatch(k)} style={{ '--k': k, top: 0, height: GRID_PAD + HOUR_H } as CSSProperties} key={`${name}-rano`} />
                ))}
                {STAFF.map((name, k) => (
                  <i className={hatch(k)} style={{ '--k': k, top: GRID_PAD + (CLOSE_H - START_H) * HOUR_H, height: HOUR_H } as CSSProperties} key={`${name}-wieczor`} />
                ))}
                {hours.map((h, i) => (
                  <i className="linia" style={{ top: GRID_PAD + (i + 1) * HOUR_H - 1 }} key={h} />
                ))}
                {STAFF.slice(1).map((name, i) => (
                  <i className="kol-kreska" style={{ '--k': i + 1 } as CSSProperties} key={name} />
                ))}
                {VISITS.map((v) => (
                  <Tile v={v} key={v.client} />
                ))}
              </div>
              <div className="pill-dzis">
                <span>
                  <Ic n="Ionicons:today-outline" s={15} c={NAVY} />
                  Wróć do dzisiaj
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="legenda">
          <span className="leg">
            {SERVICE_IDS.map((id) => (
              <i className="leg-k ciasna" style={{ background: SERVICES[id].color }} key={id} />
            ))}
            <span>Usługi</span>
          </span>
          <span className="leg">
            <Globe size={8} />
            <span>Klient</span>
          </span>
          <span className="leg">
            <i className="leg-k" style={{ background: '#5B21B6' }} />
            <span>Trwa</span>
          </span>
          <span className="leg">
            <i className="leg-k" style={{ background: '#6B7280' }} />
            <span>Po czasie</span>
          </span>
          <Ic n="Feather:help-circle" s={14} c={T3} />
        </div>
      </div>
      <span className="fab-pomysl">
        <Ic n="Ionicons:sparkles-outline" s={24} c={NAVY} />
      </span>
      <span className="fab">
        <Ic n="Ionicons:add" s={30} c="#FFFFFF" />
      </span>
      <TabBar active={0} />
      <Curtain />
    </div>
  );
}

// ── 3. Zakładka „Rezerwacje” + powiadomienie push ──

function VisitCard({ v, date }: { v: Visit; date: Date }) {
  const service = SERVICES[v.service];
  return (
    <div className="karta-wiz">
      <div className="kw-gora">
        <div className="kw-czas">
          <span className="kw-godz">
            {v.start} - {v.end}
          </span>
          <span className="kw-data">
            {date.getDate()} {MONTH_GEN[date.getMonth()]} {date.getFullYear()}
          </span>
        </div>
        <div className="kw-prawo">
          <span className="emp-chip">
            <Avatar letter={STAFF[v.col][0]} size={22} />
            <span>{STAFF[v.col]}</span>
          </span>
          <span className="status-ok">
            <Ic n="AntDesign:check-circle" s={14} c="#22c55e" />
          </span>
        </div>
      </div>
      <div className="kw-wiersz">
        <Ic n="AntDesign:user" s={16} c={T3} />
        <span className="kw-klient">{v.client}</span>
      </div>
      <div className="kw-wiersz">
        <Ic n="AntDesign:appstore" s={16} c={T3} />
        <span className="kw-usluga">{service.name}</span>
      </div>
      <div className="kw-wiersz">
        <Ic n="AntDesign:wallet" s={16} c={T3} />
        <span className="kw-cena">{service.price}</span>
      </div>
    </div>
  );
}

/** Liczba wizyt pod dniem w pasku listy; w dniu pokazu rośnie o nową rezerwację. */
const WEEKDAY_VISITS = [0, 5, 6, 4, 7, 8, 5];

export function BookingsScreen({ d }: { d: DemoDates }) {
  const sorted = [...VISITS].sort((a, b) => minutes(a.start) - minutes(b.start) || a.col - b.col);
  const before = VISITS.length - 1;
  const count = (date: Date) => {
    const on = sameDay(date, d.day);
    const style = { background: on ? 'rgba(255,255,255,.22)' : `${GREEN}40`, color: on ? '#fff' : T1 };
    return (
      <span className="licznik" style={style}>
        {on ? (
          <>
            <b className="anim do-karta">{before}</b>
            <b className="anim od-karta">{before + 1}</b>
          </>
        ) : (
          WEEKDAY_VISITS[date.getDay()]
        )}
      </span>
    );
  };
  return (
    <div className="apka rezerwacje">
      <div className="przypiete">
        <StatusBar />
        <div className="ekr-nagl">
          <span className="ekr-tytul">Rezerwacje</span>
          <img className="ekr-logo" src={asset('ikona-apki.png')} alt="" width={40} height={40} />
        </div>
        <div className="zakladki">
          <span className="zakl akt">Przyszłe</span>
          <span className="zakl">Wszystkie</span>
        </div>
        <div className="lista-nagl">
          <span className="kw42">
            <Ic n="Ionicons:calendar-outline" s={20} c={T2} />
          </span>
          <EmployeeDropdown />
        </div>
        <WeekStrip d={d} counts={count} />
        <div className="wroc">
          <div className="btn-wroc">
            <Ic n="Ionicons:today-outline" s={16} c={NAVY} />
            <span>Wróć do dzisiaj</span>
          </div>
        </div>
        <span className="nieznani">
          <Ic n="MaterialCommunityIcons:account-off-outline" s={14} c={NAVY} />
          <span>Nieznani</span>
        </span>
      </div>
      <div className="lista-okno">
        <div className="lista-kart">
          {sorted.map((v) =>
            v.isNew ? (
              <div className="wsuw anim" key={v.client}>
                <div>
                  <VisitCard v={v} date={d.day} />
                </div>
              </div>
            ) : (
              <VisitCard v={v} date={d.day} key={v.client} />
            ),
          )}
        </div>
      </div>
      <TabBar active={1} />

      {/* treść jak w send-push-notification: właściciel dostaje imię pracownika przed datą */}
      <div className="baner anim">
        <img className="baner-ikona" src={asset('ikona-apki.png')} alt="" width={38} height={38} />
        <div className="baner-tresc">
          <div className="baner-gora">
            <span className="baner-tytul">{NEW_VISIT.client} · Nowa wizyta</span>
            <span className="baner-czas">teraz</span>
          </div>
          <div className="baner-cialo">
            {STAFF[NEW_VISIT.col]} · {d.day.getDate()} {MONTH_GEN[d.day.getMonth()]} o {NEW_VISIT.start} · {SERVICES[NEW_VISIT.service].name}
          </div>
        </div>
      </div>
      <Curtain />
    </div>
  );
}
