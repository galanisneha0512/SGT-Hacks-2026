import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import FacilityCard from '../../../components/cards/FacilityCard.jsx';
import MiniCalendar from '../../../components/common/MiniCalendar.jsx';
import {
  IconBolt,
  IconCalendar,
  IconUsers,
  IconTrophy,
  IconChevronDown,
} from '../../../components/common/Icons.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { bookingService } from '../../../services/bookingService.js';
import { matchService } from '../../../services/matchService.js';
import { facilityService } from '../../facilities/facilityService.js';
import {
  SAMPLE_MATCHES,
  SAMPLE_SHOWCASE_VENUES,
  SPORTS_CATALOG,
} from '../../../utils/showcaseData.js';
import { getDemoBookings, getSelectedCity } from '../../../utils/clientStore.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export default function UserDashboard() {
  const { user } = useAuth();
  const [venues, setVenues] = useState([]);
  const [matches, setMatches] = useState(SAMPLE_MATCHES.slice(0, 2));
  const [bookings, setBookings] = useState(() => getDemoBookings());
  const [selectedDate, setSelectedDate] = useState(() => todayIso());
  const [city, setCity] = useState(() => getSelectedCity());
  const [showAllSports, setShowAllSports] = useState(false);
  const [sportSlide, setSportSlide] = useState(0);
  const touchStartX = useRef(0);
  const venuesSliderRef = useRef(null);
  const sportsSliderRef = useRef(null);

  function slideStrip(ref, dir) {
    if (!ref?.current) return;
    ref.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  }

  useEffect(() => {
    const syncCity = (e) => setCity(e.detail || getSelectedCity());
    const syncBookings = () => setBookings(getDemoBookings());
    window.addEventListener('qc:city', syncCity);
    window.addEventListener('qc:bookings', syncBookings);
    return () => {
      window.removeEventListener('qc:city', syncCity);
      window.removeEventListener('qc:bookings', syncBookings);
    };
  }, []);

  useEffect(() => {
    let active = true;
    facilityService
      .list({ page: 0, size: 6 })
      .then((res) => {
        if (active) setVenues(res?.items || []);
      })
      .catch(() => {
        if (active) setVenues([]);
      });
    matchService
      .list({ page: 0, size: 2 })
      .then((res) => {
        if (!active) return;
        const live = (res?.items || []).map((item) => {
          const m = item?.match || item;
          return {
            id: m.matchId,
            sport: m.sportName || 'Sport',
            title: m.title,
            venue: m.facilityName || 'Venue',
            dateLabel: m.startTime ? `${formatDate(m.startTime)} · ${formatTime(m.startTime)}` : 'Upcoming',
            joined: m.joinedPlayers ?? 1,
            maxPlayers: m.maxPlayers ?? 4,
            pricePerPlayer: Math.round(Number(item?.estimatedSplitCostPerPlayer ?? m.entryFee ?? 0)),
          };
        });
        setMatches(live.length > 0 ? live : SAMPLE_MATCHES.slice(0, 2));
      })
      .catch(() => {
        if (active) setMatches(SAMPLE_MATCHES.slice(0, 2));
      });
    if (user) {
      bookingService
        .my({ page: 0, size: 3 })
        .then((res) => {
          if (active) {
            const live = res?.items || [];
            setBookings(live.length > 0 ? live : getDemoBookings());
          }
        })
        .catch(() => {
          if (active) setBookings(getDemoBookings());
        });
    }
    return () => {
      active = false;
    };
  }, [user]);

  const firstName = (user?.fullName || 'Player').split(' ')[0];
  // Use live DB venues when available, falling back to showcase only when empty — NO duplicates!
  const sourceVenues = venues.length > 0 ? venues : SAMPLE_SHOWCASE_VENUES;
  const uniqueVenues = sourceVenues.filter(
    (v, idx, arr) => arr.findIndex((x) => String(x.facilityId) === String(v.facilityId)) === idx
  );
  const featured = uniqueVenues.slice(0, 6);
  const nextBooking = bookings.find(
    (b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING'
  );

  const primarySports = SPORTS_CATALOG.slice(0, 6);
  const extraSports = SPORTS_CATALOG.slice(6);
  const mobileSportsList = showAllSports ? SPORTS_CATALOG : primarySports;
  const sportPages = [];
  for (let i = 0; i < mobileSportsList.length; i += 2) {
    sportPages.push(mobileSportsList.slice(i, i + 2));
  }
  const activeSportSlide = Math.min(sportSlide, Math.max(0, sportPages.length - 1));

  function prevSportSlide() {
    setSportSlide((s) => (s <= 0 ? sportPages.length - 1 : s - 1));
  }

  function nextSportSlide() {
    setSportSlide((s) => (s >= sportPages.length - 1 ? 0 : s + 1));
  }

  function onSportTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }

  function onSportTouchEnd(e) {
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (dx < -40) nextSportSlide();
    else if (dx > 40) prevSportSlide();
  }

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-7 px-4 py-6 sm:px-8 sm:py-7">
      {/* Header Row with Interactive Calendar */}
      <div className="relative z-20 animate-fade-up flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#66716b] sm:text-[11px]">
            Player dashboard · {city}
          </p>
          <h1 className="text-[1.5rem] font-extrabold leading-tight tracking-tight text-[#111814] sm:text-[1.95rem] lg:text-[2.1rem]">
            Welcome back, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-[#66716b]">
            Picking slots for{' '}
            <span className="font-semibold text-[#18422f]">
              {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
              })}
            </span>
          </p>
        </div>
        <MiniCalendar value={selectedDate} onChange={setSelectedDate} align="right" />
      </div>

      {/* Hero Banner with District Play-style Slow Ambient Motion */}
      <section className="animate-fade-up group relative overflow-hidden rounded-[22px] bg-[#0f2b1e]" style={{ animationDelay: '60ms' }}>
        <img
          src="/images/hero-badminton.jpg"
          alt="Indoor badminton court"
          className="animate-hero-zoom absolute inset-0 h-full w-full object-cover object-center opacity-75"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(11,32,22,0.94) 0%, rgba(16,46,32,0.8) 46%, rgba(16,46,32,0.22) 100%)',
          }}
        />
        <div className="relative z-10 max-w-xl px-5 py-8 sm:px-10 sm:py-12 lg:px-11 lg:py-14">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#dceade] backdrop-blur-xs sm:text-[11px]">
            <IconBolt className="animate-pulse-soft h-3.5 w-3.5" />
            Your game starts here
          </span>
          <h2 className="mt-3.5 text-[1.9rem] font-extrabold leading-[1.08] tracking-tight text-white sm:mt-4 sm:text-[2.5rem] lg:text-[2.85rem]">
            Find your court.
            <br />
            Bring your game.
          </h2>
          <p className="mt-3.5 max-w-md text-sm leading-relaxed text-[#d7e5dc] sm:text-[15px]">
            Discover top sports venues across {city}, book a court in seconds, and play on your terms.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/user/explore?date=${selectedDate}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d9e7d6] px-5 py-3 text-sm font-bold text-[#143625] transition hover:bg-[#e7f1e5] active:scale-[0.98]"
            >
              <span>Explore venues</span>
              <span className="arrow-slide inline-block">→</span>
            </Link>
            <Link
              to="/user/community"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              Join a match
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content + Right Rail */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="min-w-0 space-y-8 xl:col-span-9">
          {/* Photo-Backed Browse by Sport with "View more sports" Toggle */}
          <section className="animate-fade-up" style={{ animationDelay: '110ms' }}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-[#111814]">
                  Browse by sport
                </h2>
                <p className="mt-0.5 text-sm text-[#66716b]">
                  From Badminton &amp; Football to Pickleball, Swimming &amp; Padel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAllSports((v) => !v);
                  setSportSlide(0);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2 text-xs font-bold text-[#18422f] transition hover:border-[#bdd4c5] hover:bg-[#eaf3ed] active:scale-[0.97]"
              >
                <span>{showAllSports ? 'Show fewer sports' : `View more sports (+${extraSports.length})`}</span>
                <IconChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${showAllSports ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {/* Mobile Sliding Carousel View (2 sports per slide, swipe + arrows + dots) */}
            <div className="sm:hidden">
              <div
                className="overflow-hidden rounded-2xl"
                onTouchStart={onSportTouchStart}
                onTouchEnd={onSportTouchEnd}
              >
                <div
                  className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ transform: `translateX(-${activeSportSlide * 100}%)` }}
                >
                  {sportPages.map((pair, pageIdx) => (
                    <div key={pageIdx} className="grid w-full shrink-0 grid-cols-2 gap-3">
                      {pair.map((sport) => (
                        <Link
                          key={sport.name}
                          to={`/user/explore?sport=${encodeURIComponent(sport.name)}`}
                          className="play-card group relative h-28 overflow-hidden rounded-2xl border border-[#e4e9e6] bg-[#18422f]"
                        >
                          <img
                            src={sport.image}
                            alt={sport.name}
                            className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-110"
                          />
                          <div className={`absolute inset-0 bg-gradient-to-t ${sport.accent}`} />
                          <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                            <p className="text-sm font-extrabold leading-tight">{sport.name}</p>
                            <p className="mt-0.5 truncate text-[10px] text-white/80">{sport.tagline}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {sportPages.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setSportSlide(idx)}
                      className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                        idx === activeSportSlide
                          ? 'w-6 bg-[#18422f]'
                          : 'w-1.5 bg-[#cdd7d1]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prevSportSlide}
                    aria-label="Previous sports"
                    className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[#e4e9e6] bg-white text-base font-bold text-[#111814] transition active:scale-95"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={nextSportSlide}
                    aria-label="Next sports"
                    className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[#e4e9e6] bg-white text-base font-bold text-[#111814] transition active:scale-95"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>

            {/* Tablet / Desktop Smooth Sliding Sports Strip */}
            <div className="relative hidden sm:block">
              <div
                ref={sportsSliderRef}
                className="no-scrollbar flex snap-x gap-3 overflow-x-auto pb-1 scroll-smooth"
              >
                {(showAllSports ? SPORTS_CATALOG : primarySports).map((sport) => (
                  <Link
                    key={sport.name}
                    to={`/user/explore?sport=${encodeURIComponent(sport.name)}`}
                    className="play-card group relative h-28 w-[168px] shrink-0 snap-start overflow-hidden rounded-2xl border border-[#e4e9e6] bg-[#18422f]"
                  >
                    <img
                      src={sport.image}
                      alt={sport.name}
                      className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-110"
                    />
                    <div className={`absolute inset-0 bg-gradient-to-t ${sport.accent}`} />
                    <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                      <p className="text-sm font-bold leading-tight">{sport.name}</p>
                      <p className="mt-0.5 truncate text-[10px] text-white/80">{sport.tagline}</p>
                    </div>
                  </Link>
                ))}
              </div>
              <button
                type="button"
                aria-label="Slide sports left"
                onClick={() => slideStrip(sportsSliderRef, -1)}
                className="absolute -left-3 top-1/2 hidden h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-[#e4e9e6] bg-white text-base font-bold text-[#18422f] shadow-md transition hover:scale-105 hover:bg-[#eaf3ed] sm:grid"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Slide sports right"
                onClick={() => slideStrip(sportsSliderRef, 1)}
                className="absolute -right-3 top-1/2 hidden h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-[#e4e9e6] bg-white text-base font-bold text-[#18422f] shadow-md transition hover:scale-105 hover:bg-[#eaf3ed] sm:grid"
              >
                ›
              </button>
            </div>
          </section>

          {/* Featured Venues — Smooth Sliding Carousel (Zero Duplicate Venues) */}
          <section className="animate-fade-up" style={{ animationDelay: '160ms' }}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[#111814]">
                  Featured venues
                </h2>
                <p className="mt-0.5 text-sm text-[#66716b]">
                  Top-rated places to play in {city}. Slide or tap any venue to book.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Slide venues left"
                  onClick={() => slideStrip(venuesSliderRef, -1)}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[#e4e9e6] bg-white text-base font-bold text-[#18422f] transition hover:bg-[#eaf3ed] active:scale-95"
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Slide venues right"
                  onClick={() => slideStrip(venuesSliderRef, 1)}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[#e4e9e6] bg-white text-base font-bold text-[#18422f] transition hover:bg-[#eaf3ed] active:scale-95"
                >
                  ›
                </button>
                <Link
                  to="/user/explore"
                  className="group ml-1 inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-[#18422f] hover:underline"
                >
                  <span>View all</span>
                  <span className="arrow-slide inline-block">→</span>
                </Link>
              </div>
            </div>
            <div
              ref={venuesSliderRef}
              className="no-scrollbar flex snap-x gap-4 overflow-x-auto pb-2 scroll-smooth"
            >
              {featured.map((v, i) => (
                <div key={v.facilityId} className="w-[290px] shrink-0 snap-start sm:w-[310px]">
                  <FacilityCard facility={v} index={i} />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Rail — 2-col on tablet, 3-col on small desktop, stacked rail on xl */}
        <aside className="min-w-0 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:col-span-3 xl:grid-cols-1 xl:content-start">
          {/* Upcoming Booking */}
          <div className="play-card surface-card space-y-4 p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf3ed] text-[#18422f]">
                <IconCalendar className="h-[18px] w-[18px]" />
              </span>
              <h3 className="text-sm font-bold text-[#111814]">Upcoming booking</h3>
            </div>
            {nextBooking ? (
              <div className="space-y-1 text-xs">
                <p className="font-bold text-[#111814]">{nextBooking.facilityName}</p>
                <p className="text-[#5c6862]">
                  {nextBooking.courtName} · {formatDate(nextBooking.startTime)}
                </p>
                <p className="font-semibold text-[#18422f]">
                  {formatTime(nextBooking.startTime)} – {formatTime(nextBooking.endTime)}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-[#111814]">No upcoming bookings</p>
                <p className="mt-0.5 text-xs text-[#66716b]">Your next game is a court away.</p>
              </div>
            )}
            <Link
              to="/user/bookings"
              className="group inline-flex items-center gap-1 text-xs font-bold text-[#18422f] hover:underline"
            >
              <span>View my bookings</span>
              <span className="arrow-slide inline-block">→</span>
            </Link>
          </div>

          {/* Find Your Playing Crew */}
          <div className="play-card sage-card relative space-y-3 overflow-hidden p-5">
            <svg
              className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 text-[#c9dfd1]"
              viewBox="0 0 100 100"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <rect x="18" y="8" width="64" height="84" transform="rotate(18 50 50)" />
              <line x1="20" y1="50" x2="80" y2="50" transform="rotate(18 50 50)" />
              <line x1="50" y1="8" x2="50" y2="92" transform="rotate(18 50 50)" />
            </svg>
            <span className="relative z-10 grid h-9 w-9 place-items-center rounded-xl bg-white/85 text-[#18422f]">
              <IconUsers className="h-[18px] w-[18px]" />
            </span>
            <div className="relative z-10">
              <h3 className="text-[15px] font-bold text-[#111814]">Find your playing crew</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#4f5d55]">
                Meet players nearby and find your perfect match.
              </p>
            </div>
            <Link
              to="/user/players"
              className="group relative z-10 inline-flex items-center gap-1 text-xs font-bold text-[#18422f] hover:underline"
            >
              <span>Find players</span>
              <span className="arrow-slide inline-block">→</span>
            </Link>
          </div>

          {/* Community Matches Preview */}
          <div className="surface-card space-y-4 p-5 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2.5">
              <IconTrophy className="h-[18px] w-[18px] text-[#18422f]" />
              <h3 className="text-sm font-bold text-[#111814]">Community matches</h3>
            </div>
            <div className="space-y-4">
              {matches.slice(0, 2).map((m) => {
                const pct = Math.round((m.joined / Math.max(m.maxPlayers, 1)) * 100);
                return (
                  <Link
                    key={m.id}
                    to="/user/community"
                    className="block space-y-1.5 border-b border-[#eef2ef] pb-3.5 transition hover:opacity-85 last:border-b-0 last:pb-0"
                  >
                    <span className="inline-flex rounded-full bg-[#eaf3ed] px-2 py-0.5 text-[10px] font-bold text-[#18422f]">
                      {m.sport}
                    </span>
                    <p className="text-xs font-bold text-[#111814]">{m.title}</p>
                    <p className="text-[11px] text-[#66716b]">
                      {m.venue} · {m.dateLabel}
                    </p>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8edea]">
                      <div className="h-full rounded-full bg-[#18422f]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#66716b]">{m.joined}/{m.maxPlayers} players</span>
                      <span className="font-bold text-[#18422f]">₹{m.pricePerPlayer} / player</span>
                    </div>
                  </Link>
                );
              })}
            </div>
            <Link
              to="/user/community"
              className="group inline-flex items-center gap-1 text-xs font-bold text-[#18422f] hover:underline"
            >
              <span>See all matches</span>
              <span className="arrow-slide inline-block">→</span>
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
