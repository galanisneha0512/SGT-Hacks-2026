import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { facilityService } from '../../features/facilities/facilityService.js';
import { notificationService } from '../../services/notificationService.js';
import { ROLE_LABEL } from '../../utils/constants.js';
import {
  CITIES,
  SAMPLE_MATCHES,
  SAMPLE_SHOWCASE_VENUES,
  SPORTS_CATALOG,
  getVenueImage,
} from '../../utils/showcaseData.js';
import {
  applyThemeMode,
  getSelectedCity,
  getThemeMode,
  setSelectedCity,
} from '../../utils/clientStore.js';
import {
  IconSearch,
  IconPin,
  IconBell,
  IconChevronDown,
  IconSun,
  IconMoon,
  IconStar,
} from '../common/Icons.jsx';

export default function Navbar({ unreadCount = 0, onOpenMenu = () => {} }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [liveVenues, setLiveVenues] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const [city, setCity] = useState(() => getSelectedCity());
  const [theme, setTheme] = useState(() => getThemeMode());
  const [cityMenu, setCityMenu] = useState(false);
  const [bellMenu, setBellMenu] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [profileMenu, setProfileMenu] = useState(false);

  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const cityRef = useRef(null);
  const bellRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    if (!bellMenu || !user) return;
    let active = true;
    notificationService
      .my({ page: 0, size: 3 })
      .then((res) => {
        if (active) setRecentNotifications(res?.items || []);
      })
      .catch(() => {
        if (active) setRecentNotifications([]);
      });
    return () => {
      active = false;
    };
  }, [bellMenu, user]);

  useEffect(() => {
    const syncCity = (e) => setCity(e.detail || getSelectedCity());
    const syncTheme = (e) => setTheme(e.detail || getThemeMode());
    window.addEventListener('qc:city', syncCity);
    window.addEventListener('qc:theme', syncTheme);
    return () => {
      window.removeEventListener('qc:city', syncCity);
      window.removeEventListener('qc:theme', syncTheme);
    };
  }, []);

  // Keyboard shortcut: "/" or Cmd+K focuses search
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === '/' && !inInput) {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (cityRef.current && !cityRef.current.contains(e.target)) setCityMenu(false);
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellMenu(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileMenu(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!searchOpen) return;
    let active = true;
    const timer = setTimeout(() => {
      facilityService
        .list({ query: q || undefined, size: 4 })
        .then((res) => {
          if (active) setLiveVenues(res?.items || []);
        })
        .catch(() => {
          if (active) setLiveVenues(null);
        });
    }, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, searchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const venuePool =
      liveVenues && liveVenues.length > 0 ? liveVenues : SAMPLE_SHOWCASE_VENUES;
    if (!q) {
      return {
        venues: venuePool.slice(0, 3),
        sports: SPORTS_CATALOG.slice(0, 4),
        matches: [],
      };
    }
    const venues = (
      liveVenues && liveVenues.length > 0
        ? liveVenues
        : SAMPLE_SHOWCASE_VENUES.filter((v) =>
            `${v.facilityName} ${v.city} ${v.address} ${(v.sports || []).map((s) => s.sportName).join(' ')}`
              .toLowerCase()
              .includes(q)
          )
    ).slice(0, 4);

    const sports = SPORTS_CATALOG.filter((s) =>
      `${s.name} ${s.tagline}`.toLowerCase().includes(q)
    ).slice(0, 4);

    const matches = SAMPLE_MATCHES.filter((m) =>
      `${m.title} ${m.sport} ${m.venue}`.toLowerCase().includes(q)
    ).slice(0, 2);

    return { venues, sports, matches };
  }, [query, liveVenues]);

  const flatLinks = useMemo(() => {
    const items = [];
    results.venues.forEach((v) => items.push(`/user/facilities/${v.facilityId}`));
    results.sports.forEach((s) => items.push(`/user/explore?sport=${encodeURIComponent(s.name)}`));
    results.matches.forEach(() => items.push('/user/community'));
    return items;
  }, [results]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setSearchOpen(false);
    if (activeIndex >= 0 && flatLinks[activeIndex]) {
      navigate(flatLinks[activeIndex]);
      setActiveIndex(-1);
      return;
    }
    const trimmed = query.trim();
    navigate(trimmed ? `/user/explore?query=${encodeURIComponent(trimmed)}` : '/user/explore');
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'Escape') {
      setSearchOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!searchOpen) setSearchOpen(true);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (flatLinks.length ? (prev + 1) % flatLinks.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        flatLinks.length ? (prev <= 0 ? flatLinks.length - 1 : prev - 1) : -1
      );
    }
  }

  const role = String(user?.role || '').toUpperCase();
  const displayName = user?.fullName || 'Guest Player';
  const displayRole = user ? ROLE_LABEL[role] || role : 'Explore mode';
  const initials = (user?.fullName || 'QC')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  function chooseCity(nextCity) {
    setCity(nextCity);
    setSelectedCity(nextCity);
    setCityMenu(false);
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(applyThemeMode(next));
  }

  async function handleLogout() {
    setProfileMenu(false);
    await logout();
    navigate('/login');
  }

  const hasResults =
    results.venues.length > 0 || results.sports.length > 0 || results.matches.length > 0;

  return (
    <header className="sticky top-0 z-30 border-b border-[#e8ece9] bg-white/95 backdrop-blur-md">
      <div className="flex h-[68px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-8">
        {/* Mobile Sliding Drawer Toggle Button */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#e4e9e6] bg-white text-[#18422f] transition hover:bg-[#eaf3ed] active:scale-95 lg:hidden"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h11" />
          </svg>
        </button>

        {/* Live Instant Search Bar */}
        <div ref={searchRef} className="relative min-w-0 max-w-[440px] flex-1">
          <form onSubmit={handleSearchSubmit} className="relative">
            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77827c]" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={searchOpen}
              aria-label="Search venues, sports or areas"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(-1);
                setSearchOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search venues, sports or areas..."
              className="w-full rounded-xl border border-[#e4e9e6] bg-[#fafbfa] py-2.5 pl-10 pr-14 text-sm text-[#111814] placeholder:text-[#7c8781] outline-none transition focus:border-[#18422f] focus:bg-white focus:ring-2 focus:ring-[#e5f0ea]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveIndex(-1);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-xs text-[#66716b] hover:bg-[#eaf3ed] hover:text-[#18422f]"
              >
                ✕
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-[#dce2de] bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#7c8781] sm:inline-block">
                /
              </kbd>
            )}
          </form>

          {/* Instant Search Autocomplete Dropdown */}
          {searchOpen && (
            <div className="animate-pop-in fixed left-3 right-3 top-[66px] z-50 max-h-[72dvh] overflow-y-auto rounded-2xl border border-[#e4e9e6] bg-white p-2 shadow-2xl shadow-black/15 sm:absolute sm:left-0 sm:right-0 sm:top-full sm:mt-2 sm:min-w-[360px]">
              {!hasResults ? (
                <div className="px-4 py-6 text-center text-sm text-[#66716b]">
                  No quick matches for <strong>&ldquo;{query}&rdquo;</strong>.
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/user/explore?query=${encodeURIComponent(query.trim())}`);
                    }}
                    className="mt-2 block w-full cursor-pointer text-xs font-bold text-[#18422f] hover:underline"
                  >
                    Search all venues →
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {results.venues.length > 0 && (
                    <div>
                      <p className="px-3 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-[#7c8781]">
                        {query.trim() ? 'Matching venues' : 'Popular in ' + city}
                      </p>
                      {results.venues.map((v, idx) => (
                        <button
                          key={v.facilityId}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery('');
                            navigate(`/user/facilities/${v.facilityId}`);
                          }}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                            activeIndex === idx ? 'bg-[#eaf3ed]' : 'hover:bg-[#f4f7f5]'
                          }`}
                        >
                          <img
                            src={getVenueImage(v)}
                            alt={v.facilityName}
                            className="h-10 w-12 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-[#111814]">{v.facilityName}</p>
                            <p className="truncate text-xs text-[#66716b]">
                              {v.city} · {(v.sports || []).map((s) => s.sportName).join(', ')}
                            </p>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#18422f]">
                            <IconStar className="h-3 w-3" />{' '}
                            {v.averageRating > 0 ? Number(v.averageRating).toFixed(1) : v.rating || '—'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.sports.length > 0 && (
                    <div className="border-t border-[#eef2ef] pt-2">
                      <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7c8781]">
                        Sports
                      </p>
                      <div className="flex flex-wrap gap-1.5 px-2 pb-1">
                        {results.sports.map((s) => (
                          <button
                            key={s.name}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              setQuery(s.name);
                              navigate(`/user/explore?sport=${encodeURIComponent(s.name)}`);
                            }}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#e4e9e6] bg-[#f7faf8] px-3 py-1.5 text-xs font-bold text-[#18422f] transition hover:border-[#18422f] hover:bg-[#eaf3ed]"
                          >
                            <img src={s.image} alt="" className="h-4 w-4 rounded-full object-cover" />
                            <span>{s.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.matches.length > 0 && (
                    <div className="border-t border-[#eef2ef] pt-2">
                      <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#7c8781]">
                        Open matches
                      </p>
                      {results.matches.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate('/user/community');
                          }}
                          className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[#f4f7f5]"
                        >
                          <div>
                            <p className="font-bold text-[#111814]">{m.title}</p>
                            <p className="text-[#66716b]">{m.venue}</p>
                          </div>
                          <span className="font-bold text-[#18422f]">₹{m.pricePerPlayer}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {query.trim() && (
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#eaf3ed] px-3 py-2.5 text-xs font-bold text-[#18422f] transition hover:bg-[#dceade]"
                    >
                      <span>View all results for &ldquo;{query.trim()}&rdquo;</span>
                      <span>→</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Utility Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {/* Interactive City Selector */}
          <div className="relative hidden sm:block" ref={cityRef}>
            <button
              type="button"
              onClick={() => {
                setCityMenu((o) => !o);
                setBellMenu(false);
                setProfileMenu(false);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition active:scale-[0.98] ${
                cityMenu
                  ? 'bg-[#eaf3ed] text-[#18422f]'
                  : 'text-[#2c3631] hover:bg-[#f4f7f5]'
              }`}
            >
              <IconPin className="h-4 w-4 text-[#18422f]" />
              <span>{city}</span>
              <IconChevronDown className={`h-3.5 w-3.5 text-[#66716b] transition-transform ${cityMenu ? 'rotate-180' : ''}`} />
            </button>

            {cityMenu && (
              <div className="animate-pop-in absolute right-0 z-50 mt-2 w-48 rounded-2xl border border-[#e4e9e6] bg-white p-1.5 shadow-xl shadow-black/15">
                <p className="px-3 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7c8781]">
                  Select city
                </p>
                {CITIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => chooseCity(c)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                      city === c
                        ? 'bg-[#eaf3ed] font-bold text-[#18422f]'
                        : 'font-medium text-[#2c3631] hover:bg-[#f4f7f5]'
                    }`}
                  >
                    <span>{c}</span>
                    {city === c && <span className="h-1.5 w-1.5 rounded-full bg-[#18422f]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-[#e4e9e6] bg-white text-[#2c3631] transition hover:bg-[#f7faf8] active:scale-95"
          >
            {theme === 'dark' ? (
              <IconSun className="h-[18px] w-[18px] text-amber-300" />
            ) : (
              <IconMoon className="h-[18px] w-[18px] text-[#18422f]" />
            )}
          </button>

          {/* Notification Bell Dropdown */}
          <div className="relative" ref={bellRef}>
            <button
              type="button"
              onClick={() => {
                setBellMenu((o) => !o);
                setCityMenu(false);
                setProfileMenu(false);
              }}
              title="Notifications"
              className={`relative grid h-10 w-10 cursor-pointer place-items-center rounded-xl border transition active:scale-95 ${
                bellMenu
                  ? 'border-[#18422f] bg-[#eaf3ed] text-[#18422f]'
                  : 'border-[#e4e9e6] bg-white text-[#2c3631] hover:bg-[#f7faf8]'
              }`}
            >
              <IconBell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="animate-pulse-soft absolute right-2 top-2 h-2 w-2 rounded-full bg-[#18422f] ring-2 ring-white" />
              )}
            </button>

            {bellMenu && (
              <div className="animate-pop-in absolute right-0 z-50 mt-2 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-[#e4e9e6] bg-white p-3 shadow-xl shadow-black/15">
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="text-xs font-extrabold text-[#111814]">Notifications</p>
                  <Link
                    to="/user/notifications"
                    onClick={() => setBellMenu(false)}
                    className="text-[11px] font-bold text-[#18422f] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <div className="space-y-2">
                  {recentNotifications.length > 0 ? (
                    recentNotifications.map((n) => (
                      <Link
                        key={n.notificationId}
                        to="/user/notifications"
                        onClick={() => setBellMenu(false)}
                        className={`block rounded-xl p-3 text-xs transition ${
                          n.read ? 'bg-[#f7faf8]' : 'bg-[#eaf3ed]'
                        }`}
                      >
                        <p className="font-bold text-[#111814]">{n.title}</p>
                        {n.message && <p className="mt-0.5 line-clamp-2 text-[#66716b]">{n.message}</p>}
                      </Link>
                    ))
                  ) : (
                    <>
                      <div className="rounded-xl bg-[#f7faf8] p-3 text-xs">
                        <p className="font-bold text-[#111814]">Booking confirmed · Bandra</p>
                        <p className="mt-0.5 text-[#66716b]">Court 1 · Paid via UPI (₹550)</p>
                      </div>
                      <div className="rounded-xl bg-[#eaf3ed] p-3 text-xs">
                        <p className="font-bold text-[#18422f]">Use code PLAY10</p>
                        <p className="mt-0.5 text-[#4c5751]">Get 10% off your next {city} slot.</p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Auth / Profile Controls */}
          {user ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenu((o) => !o);
                  setCityMenu(false);
                  setBellMenu(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl py-1 pl-1 pr-1.5 transition hover:bg-[#f4f7f5] active:scale-[0.98] sm:pr-2"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#18422f] text-xs font-bold text-white">
                  {initials}
                </span>
                <div className="hidden text-left leading-tight sm:block">
                  <p className="max-w-[130px] truncate text-sm font-bold text-[#111814]">
                    {displayName}
                  </p>
                  <p className="text-[11px] font-semibold text-[#18422f]">{displayRole}</p>
                </div>
                <IconChevronDown className={`hidden h-3.5 w-3.5 text-[#66716b] transition-transform sm:block ${profileMenu ? 'rotate-180' : ''}`} />
              </button>

              {profileMenu && (
                <div className="animate-pop-in absolute right-0 z-50 mt-2 w-52 rounded-2xl border border-[#e4e9e6] bg-white p-1.5 shadow-xl shadow-black/15">
                  <div className="border-b border-[#ecefee] px-3 py-2">
                    <p className="truncate text-sm font-bold text-[#111814]">{displayName}</p>
                    <p className="text-[11px] font-semibold text-[#18422f]">{displayRole} account</p>
                  </div>
                  <Link
                    to={role === 'OWNER' ? '/manager/profile' : '/user/profile'}
                    onClick={() => setProfileMenu(false)}
                    className="mt-1 block rounded-xl px-3 py-2 text-sm font-medium text-[#111814] hover:bg-[#f4f7f5]"
                  >
                    Your profile
                  </Link>
                  <Link
                    to="/user/bookings"
                    onClick={() => setProfileMenu(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-[#111814] hover:bg-[#f4f7f5]"
                  >
                    My bookings
                  </Link>
                  <div className="my-1 border-t border-[#ecefee]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#a33333] hover:bg-rose-50"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to="/register"
                className="hidden whitespace-nowrap rounded-xl border border-[#e4e9e6] bg-white px-3 py-2 text-xs font-bold text-[#18422f] transition hover:bg-[#f4f7f5] sm:inline-flex"
              >
                Create account
              </Link>
              <Link
                to="/login"
                className="inline-flex whitespace-nowrap rounded-xl bg-[#18422f] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#123324] active:scale-95"
              >
                Sign in
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
