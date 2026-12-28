import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageShell from "../../../components/common/PageShell.jsx";
import Badge from "../../../components/common/Badge.jsx";
import Button from "../../../components/common/Button.jsx";
import Loader from "../../../components/common/Loader.jsx";
import { useAuth } from "../../../hooks/useAuth.js";
import { managerService } from "../managerService.js";

const STATUS_TONE = {
  APPROVED: "green",
  PENDING: "amber",
  DRAFT: "gray",
  REJECTED: "red",
  INACTIVE: "gray",
};

export default function MyFacilities() {
  const { user } = useAuth();
  const ownerId = user?.userId || 2; // TODO: remove fallback once login/JWT is wired

  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await managerService.facilities(ownerId);
      setFacilities(res || []);
    } catch (err) {
      setError(err.message || "Failed to load facilities");
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(facilityId) {
    try {
      await managerService.deleteFacility(facilityId, ownerId);
      await load();
    } catch (err) {
      setError(err.message || "Failed to delete facility");
    }
  }

  return (
    <PageShell title="My Facilities" subtitle="Facility manager workspace">
      <div className="mb-4 flex justify-end">
        <Link
          to="/manager/facilities/new"
          className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          + Add Facility
        </Link>
      </div>

      {loading && <Loader label="Loading your facilities..." />}
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {!loading && facilities.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          No facilities submitted yet.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {facilities.map((facility) => (
          <div
            key={facility.facilityId}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold">{facility.facilityName}</h3>
                <p className="text-sm text-slate-500">
                  {facility.city}, {facility.state}
                </p>
              </div>
              <Badge tone={STATUS_TONE[facility.approvalStatus] || "gray"}>
                {facility.approvalStatus}
              </Badge>
            </div>

            {facility.rejectionReason && (
              <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">
                Rejected: {facility.rejectionReason}
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              {(facility.sports || []).map((s) => (
                <Badge key={s.sportId} tone="blue">
                  {s.sportName}
                </Badge>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="danger"
                onClick={() => handleDelete(facility.facilityId)}
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>
    </PageShell>
  );
}
