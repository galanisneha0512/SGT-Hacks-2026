import { Link } from "react-router-dom";
import Badge from "../common/Badge.jsx";

const STATUS_TONE = {
  APPROVED: "green",
  PENDING: "amber",
  DRAFT: "gray",
  REJECTED: "red",
  INACTIVE: "gray",
};

export default function FacilityCard({ facility = {} }) {
  const id = facility.facilityId;
  const sports = facility.sports || [];

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid h-36 place-items-center bg-gradient-to-br from-brand-100 to-slate-100 text-4xl">
        🏟️
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold">
            {facility.facilityName || "Sports facility"}
          </h3>
          <Badge tone={STATUS_TONE[facility.approvalStatus] || "blue"}>
            {facility.approvalStatus || "APPROVED"}
          </Badge>
        </div>

        <p className="mt-1 text-sm text-slate-500">
          {[facility.address, facility.city, facility.state]
            .filter(Boolean)
            .join(", ")}
        </p>

        {sports.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {sports.map((sport) => (
              <Badge key={sport.sportId} tone="gray">
                {sport.sportName}
              </Badge>
            ))}
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <Link
            to={`/user/facilities/${id}`}
            className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
