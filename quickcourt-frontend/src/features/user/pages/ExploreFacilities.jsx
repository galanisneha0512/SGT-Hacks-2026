import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import FacilityCard from '../../../components/cards/FacilityCard.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import { IconHeart } from '../../../components/common/Icons.jsx';
import { facilityService } from '../../facilities/facilityService.js';
import { MUMBAI_AREAS, SAMPLE_SHOWCASE_VENUES, SPORTS_CATALOG } from '../../../utils/showcaseData.js';
import { getFavorites } from '../../../utils/clientStore.js';

export default function ExploreFacilities() {
  const [searchParams] = useSearchParams();
  const [sports, setSports] = useState([]);
  const [filters, setFilters] = useState({
    sport: searchParams.get('sport') || '',
    city: searchParams.get('city') || '',
    query: searchParams.get('query') || '',
    maxPrice: '',
    sort: 'recommended',
    environment: 'ALL',
    favoritesOnly: false,
  });
  const [layout, setLayout] = useState('grid');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [favorites, setFavorites] = useState(() => getFavorites());
  const [userCoords, setUserCoords] = useState(null);
  const [radiusKm, setRadiusKm] = useState('');
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoMsg, setGeoMsg] = useState('');

  function requestNearby() {
    if (!navigator.geolocation) {
      setGeoMsg('Location access is not supported by this browser.');
      return;
    }
    setGeoBusy(true);
    setGeoMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setFilters((p) => ({ ...p, city: '', sort: 'nearest' }));
        setPage(0);
        setGeoBusy(false);
      },
      (err) => {
        setGeoBusy(false);
        setGeoMsg(
          err.code === 1
            ? 'Location permission denied. Allow location access in browser settings to sort nearby courts.'
            : 'Could not detect your location right now.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }

  function clearNearby() {
    setUserCoords(null);
    setRadiusKm('');
    setGeoMsg('');
    setFilters((p) => ({ ...p, sort: p.sort === 'nearest' ? 'recommended' : p.sort }));
    setPage(0);
  }

  useEffect(() => {
    const sync = () => setFavorites(getFavorites());
    window.addEventListener('qc:favorites', sync);
    return () => window.removeEventListener('qc:favorites', sync);
  }, []);

  useEffect(() => {
    const q = searchParams.get('query') || '';
    const sp = searchParams.get('sport') || '';
    const ct = searchParams.get('city') || '';
    setFilters((prev) => ({
      ...prev,
      query: q,
      sport: sp,
      city: ct,
    }));
    setPage(0);
  }, [searchParams]);

  useEffect(() => {
    facilityService
      .sports()
      .then((list) => setSports(list || []))
      .catch(() => setSports([]));
  }, []);

  useEffect(() => {
    let active = true;
    facilityService
      .list({
        query: filters.query,
        city: filters.city,
        sport: filters.sport,
        maxPrice: filters.maxPrice || undefined,
        lat: userCoords?.lat,
        lng: userCoords?.lng,
        radiusKm: userCoords && radiusKm ? Number(radiusKm) : undefined,
        page,
        size: 9,
      })
      .then((res) => {
        if (!active) return;
        setData(res || { items: [], totalPages: 0, totalItems: 0 });
        setOffline(false);
      })
      .catch(() => {
        if (!active) return;
        setOffline(true);
        setData({ items: [], totalPages: 0, totalItems: 0 });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters.query, filters.city, filters.sport, filters.maxPrice, userCoords, radiusKm, page]);

  const isShowcase = offline;
  const rawItems = isShowcase ? SAMPLE_SHOWCASE_VENUES : data.items;

  let visible = rawItems.filter((v) => {
    if (
      filters.sport &&
      !(v.sports || []).some((s) => s.sportName.toLowerCase().includes(filters.sport.toLowerCase()))
    ) {
      return false;
    }
    if (
      filters.city &&
      v.isSample &&
      !`${v.city} ${v.state}`.toLowerCase().includes(filters.city.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.query &&
      v.isSample &&
      !`${v.facilityName} ${v.city} ${(v.sports || []).map((s) => s.sportName).join(' ')}`
        .toLowerCase()
        .includes(filters.query.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.maxPrice &&
      Number(v.startingPrice ?? v.pricePerHour ?? 0) > Number(filters.maxPrice)
    ) {
      return false;
    }
    if (filters.environment !== 'ALL' && v.environment && v.environment !== filters.environment) {
      return false;
    }
    if (filters.favoritesOnly && !favorites.includes(String(v.facilityId))) {
      return false;
    }
    return true;
  });

  if (filters.sort === 'nearest' && userCoords) {
    visible = [...visible].sort(
      (a, b) => Number(a.distanceKm ?? 99999) - Number(b.distanceKm ?? 99999)
    );
  } else if (filters.sort === 'rating') {
    visible = [...visible].sort(
      (a, b) =>
        Number(b.averageRating ?? b.rating ?? 0) - Number(a.averageRating ?? a.rating ?? 0)
    );
  } else if (filters.sort === 'price_asc') {
    visible = [...visible].sort(
      (a, b) =>
        Number(a.startingPrice ?? a.pricePerHour ?? 0) -
        Number(b.startingPrice ?? b.pricePerHour ?? 0)
    );
  }

  const sportNames =
    sports.length > 0 ? sports.map((s) => s.sportName) : SPORTS_CATALOG.map((s) => s.name);

  return (
    <PageShell
      wide
      title="Explore venues"
      subtitle="Tap any court photo or Details button to inspect live slots and book."
    >
      {/* Filter Card */}
      <div className="animate-fade-up surface-card mb-4 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Sport</span>
          <select
            value={filters.sport}
            onChange={(e) => {
              setPage(0);
              setFilters((p) => ({ ...p, sport: e.target.value }));
            }}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm text-[#111814] outline-none focus:border-[#18422f] focus:ring-2 focus:ring-[#e5f0ea]"
          >
            <option value="">All sports</option>
            {sportNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Area / City</span>
          <select
            value={filters.city}
            onChange={(e) => {
              setPage(0);
              setFilters((p) => ({ ...p, city: e.target.value }));
            }}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm text-[#111814] outline-none focus:border-[#18422f] focus:ring-2 focus:ring-[#e5f0ea]"
          >
            <option value="">All Mumbai areas</option>
            {MUMBAI_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Price</span>
          <select
            value={filters.maxPrice}
            onChange={(e) => {
              setPage(0);
              setFilters((p) => ({ ...p, maxPrice: e.target.value }));
            }}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm text-[#111814] outline-none focus:border-[#18422f] focus:ring-2 focus:ring-[#e5f0ea]"
          >
            <option value="">Any price</option>
            <option value="500">Under ₹500 / hr</option>
            <option value="700">Under ₹700 / hr</option>
            <option value="1000">Under ₹1,000 / hr</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Sort</span>
          <select
            value={filters.sort}
            onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm text-[#111814] outline-none focus:border-[#18422f] focus:ring-2 focus:ring-[#e5f0ea]"
          >
            <option value="recommended">Recommended</option>
            {userCoords && <option value="nearest">Nearest first</option>}
            <option value="rating">Highest rated</option>
            <option value="price_asc">Price: low to high</option>
          </select>
        </label>
      </div>

      {/* Interactive Toggle Toolbar */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <div className="inline-flex rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
            {[
              ['ALL', 'All'],
              ['INDOOR', 'Indoor'],
              ['OUTDOOR', 'Outdoor'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilters((p) => ({ ...p, environment: val }))}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  filters.environment === val
                    ? 'bg-[#18422f] text-white shadow-xs'
                    : 'text-[#5c6862] hover:text-[#111814]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFilters((p) => ({ ...p, favoritesOnly: !p.favoritesOnly }))}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
              filters.favoritesOnly
                ? 'border-rose-200 bg-rose-50 text-rose-600'
                : 'border-[#e4e9e6] bg-white text-[#4c5751] hover:bg-[#f7faf8]'
            }`}
          >
            <IconHeart className="h-3.5 w-3.5 shrink-0" filled={filters.favoritesOnly} />
            <span>Saved ({favorites.length})</span>
          </button>

          {!userCoords ? (
            <button
              type="button"
              onClick={requestNearby}
              disabled={geoBusy}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#cde2d6] bg-[#eaf3ed] px-3.5 py-2 text-xs font-bold text-[#18422f] transition hover:bg-[#dceade] active:scale-95 disabled:opacity-60"
            >
              <span>{geoBusy ? 'Locating...' : 'Near me'}</span>
            </button>
          ) : (
            <div className="inline-flex shrink-0 items-center gap-1.5">
              <select
                value={radiusKm}
                onChange={(e) => {
                  setRadiusKm(e.target.value);
                  setPage(0);
                }}
                aria-label="Distance radius"
                className="rounded-xl border border-[#cde2d6] bg-[#eaf3ed] px-2.5 py-2 text-xs font-bold text-[#18422f] outline-none"
              >
                <option value="">Any distance</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="20">Within 20 km</option>
                <option value="50">Within 50 km</option>
              </select>
              <button
                type="button"
                onClick={clearNearby}
                className="cursor-pointer rounded-xl border border-[#e4e9e6] bg-white px-2.5 py-2 text-xs font-bold text-[#66716b] hover:bg-[#f7faf8]"
                title="Clear location filter"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        {/* Count + Animated Grid / List Toggle */}
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="shrink-0 whitespace-nowrap text-xs font-medium text-[#66716b] tabular-nums">
            {visible.length} {visible.length === 1 ? 'venue' : 'venues'}
          </span>
          <div className="inline-flex w-fit rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
            {[
              ['grid', 'Grid'],
              ['list', 'List'],
            ].map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setLayout(mode)}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  layout === mode
                    ? 'bg-white text-[#111814] shadow-xs'
                    : 'text-[#66716b] hover:text-[#111814]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {geoMsg && (
        <div className="mb-4 rounded-xl border border-[#ecd8b0] bg-[#fcf4e6] px-4 py-2.5 text-xs text-[#8a5a10]">
          {geoMsg}
        </div>
      )}

      {loading ? (
        <Loader label="Loading venues..." />
      ) : visible.length === 0 ? (
        <div className="surface-card space-y-3 p-10 text-center">
          <p className="text-sm font-bold text-[#111814]">No venues match your current filters.</p>
          <button
            type="button"
            onClick={() =>
              setFilters({
                sport: '',
                city: '',
                query: '',
                maxPrice: '',
                sort: 'recommended',
                environment: 'ALL',
                favoritesOnly: false,
              })
            }
            className="cursor-pointer rounded-xl bg-[#18422f] px-4 py-2 text-xs font-bold text-white hover:bg-[#133626]"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <>
          <div className={layout === 'grid' ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-4'}>
            {visible.map((facility, idx) => (
              <div
                key={facility.facilityId}
                className="animate-fade-up"
                style={{ animationDelay: `${idx * 45}ms` }}
              >
                <FacilityCard facility={facility} index={idx} layout={layout} />
              </div>
            ))}
          </div>
          {!isShowcase && (
            <Pagination
              page={page + 1}
              totalPages={data.totalPages}
              onChange={(next) => setPage(next - 1)}
            />
          )}
        </>
      )}
    </PageShell>
  );
}
