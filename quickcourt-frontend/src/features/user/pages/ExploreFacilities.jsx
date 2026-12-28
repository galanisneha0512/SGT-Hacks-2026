import { useEffect, useState } from "react";
import PageShell from "../../../components/common/PageShell.jsx";
import FacilityCard from "../../../components/cards/FacilityCard.jsx";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import Loader from "../../../components/common/Loader.jsx";
import Pagination from "../../../components/common/Pagination.jsx";
import { facilityService } from "../../facilities/facilityService.js";

export default function ExploreFacilities() {
  const [filters, setFilters] = useState({ query: "", city: "", sport: "" });
  const [applied, setApplied] = useState({ query: "", city: "", sport: "" });
  const [page, setPage] = useState(0); // Backend is 0-indexed
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await facilityService.list({ ...applied, page, size: 9 });
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message || "Failed to load facilities");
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

  return (
    <PageShell
      title="Explore sports facilities"
      subtitle="Search approved venues by name, city, or sport"
    >
      <form
        onSubmit={onSearch}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4"
      >
        <Input
          label="Search"
          name="query"
          placeholder="Venue or area..."
          value={filters.query}
          onChange={(e) => setFilters({ ...filters, query: e.target.value })}
        />
        <Input
          label="City"
          name="city"
          placeholder="e.g. Bengaluru"
          value={filters.city}
          onChange={(e) => setFilters({ ...filters, city: e.target.value })}
        />
        <Input
          label="Sport"
          name="sport"
          placeholder="e.g. Badminton"
          value={filters.sport}
          onChange={(e) => setFilters({ ...filters, sport: e.target.value })}
        />
        <div className="flex items-end">
          <Button type="submit" className="w-full">
            Search
          </Button>
        </div>
      </form>

      {loading && <Loader label="Loading facilities..." />}
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {!loading && !error && data.items.length === 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          No approved facilities match your search.
        </div>
      )}

      {!loading && !error && data.items.length > 0 && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((facility) => (
              <FacilityCard key={facility.facilityId} facility={facility} />
            ))}
          </div>
          {data.totalPages > 1 && (
            <Pagination
              page={page + 1}
              totalPages={data.totalPages}
              onChange={(nextPage) => setPage(nextPage - 1)}
            />
          )}
        </>
      )}
    </PageShell>
  );
}
