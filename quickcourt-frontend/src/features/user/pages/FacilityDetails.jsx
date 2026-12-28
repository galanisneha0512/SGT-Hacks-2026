import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageShell from "../../../components/common/PageShell.jsx";
import Badge from "../../../components/common/Badge.jsx";
import Loader from "../../../components/common/Loader.jsx";
import { facilityService } from "../../facilities/facilityService.js";

export default function FacilityDetails() {
  const { facilityId } = useParams();
  const [facility, setFacility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await facilityService.get(facilityId);
        if (active) setFacility(res);
      } catch (err) {
        if (active) setError(err.message || "Facility not found");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [facilityId]);

  if (loading) return <Loader label="Loading facility details..." />;

  if (error || !facility) {
    return (
      <PageShell title="Facility details">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-red-600">{error || "Facility not found"}</p>
          <Link
            to="/user/explore"
            className="mt-4 inline-block text-sm text-brand-600"
          >
            ← Back to Explore
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={facility.facilityName}
      subtitle={`${facility.city}, ${facility.state}`}
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="green">{facility.approvalStatus}</Badge>
          {facility.contactPhone && (
            <span className="text-sm text-slate-600">
              Phone: {facility.contactPhone}
            </span>
          )}
        </div>

        <p className="text-slate-700">
          {facility.description || "No description provided."}
        </p>

        <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-semibold">Address</p>
          <p className="mt-1">
            {[facility.address, facility.city, facility.state, facility.pincode]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-700">Sports</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(facility.sports || []).map((sport) => (
              <Badge key={sport.sportId} tone="blue">
                {sport.sportName}
              </Badge>
            ))}
          </div>
        </div>

        <Link
          to="/user/explore"
          className="inline-block text-sm text-brand-600"
        >
          ← Back to Explore
        </Link>
      </div>
    </PageShell>
  );
}
