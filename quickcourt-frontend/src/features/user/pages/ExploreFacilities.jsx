import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import FacilityCard from '../../../components/cards/FacilityCard.jsx';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { facilityService } from '../../facilities/facilityService.js';

export default function ExploreFacilities() {
  const [searchParams] = useSearchParams();
  const initialSport = searchParams.get('sport') || '';

  const [sports, setSports] = useState([]);
  const [filters, setFilters] = useState({ query: '', city: '', sport: initialSport });
  const [applied, setApplied] = useState({ query: '', city: '', sport: initialSport });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    facilityService
      .sports()
      .then((list) => setSports(list || []))
      .catch(() => setSports([]));
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await facilityService.list({ ...applied, page, size: 9 });
        if (active) setData(res || { items: [], totalPages: 0, totalItems: 0 });
      } catch (err) {
        if (active) setError(err.message || 'Failed to load facilities');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [applied, page]);

  function onSearch(e) {
    e.preventDefault();
    setPage(0);
    setApplied({ ...filters });
  }

  function reset() {
    const empty = { query: '', city: '', sport: '' };
    setFilters(empty);
    setApplied(empty);
    setPage(0);
  }

  return (
    <PageShell
      eyebrow="Discover"
      title="Explore Sports Facilities"
      subtitle="Search verified venues and book real-time court slots instantly."
    >
      <form
        onSubmit={onSearch}
        className="surface-card mb-6 grid gap-3 p-4 sm:grid-cols-12"
      >
        <div className="sm:col-span-4">
          <Input
            label="Search"
            name="query"
            placeholder="Venue name or area..."
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          />
        </div>
        <div className="sm:col-span-3">
          <Input
            label="City"
            name="city"
            placeholder="e.g. Bengaluru"
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">Sport</span>
            <select
              value={filters.sport}
              onChange={(e) => setFilters({ ...filters, sport: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="">All sports</option>
              {sports.map((s) => (
                <option key={s.sportId} value={s.sportName}>
                  {s.sportName}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex items-end gap-2 sm:col-span-2">
          <Button type="submit" className="flex-1">
            Search
          </Button>
          {(applied.query || applied.city || applied.sport) && (
            <Button variant="secondary" onClick={reset} title="Clear filters">
              ✕
            </Button>
          )}
        </div>
      </form>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Finding venues..." />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="🏟️"
          title="No matching venues found"
          description="Try another city, sport, or clear your search filters."
          action={
            <Button variant="secondary" onClick={reset}>
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-xs font-medium text-slate-500 tabular-nums">
            Showing {data.items.length} of {data.totalItems ?? data.items.length} approved venues
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((facility) => (
              <FacilityCard key={facility.facilityId} facility={facility} />
            ))}
          </div>
          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            onChange={(nextPage) => setPage(nextPage - 1)}
          />
        </>
      )}
    </PageShell>
  );
}
