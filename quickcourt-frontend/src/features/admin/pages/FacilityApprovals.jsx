import { useCallback, useEffect, useState } from "react";
import PageShell from "../../../components/common/PageShell.jsx";
import Badge from "../../../components/common/Badge.jsx";
import Button from "../../../components/common/Button.jsx";
import Loader from "../../../components/common/Loader.jsx";
import Pagination from "../../../components/common/Pagination.jsx";
import { useAuth } from "../../../hooks/useAuth.js";
import { adminService } from "../adminService.js";

const STATUS_TONE = {
  APPROVED: "green",
  PENDING: "amber",
  DRAFT: "gray",
  REJECTED: "red",
  INACTIVE: "gray",
};

export default function FacilityApprovals() {
  const { user } = useAuth();
  const adminId = user?.userId || 1; // TODO: remove fallback once login/JWT is wired

  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0 });
  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminService.facilities({
        status: statusFilter,
        page,
        size: 10,
      });
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load facilities");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function review(facilityId, approvalStatus) {
    setError("");
    const rejectionReason = (reasons[facilityId] || "").trim();
    if (approvalStatus === "REJECTED" && !rejectionReason) {
      setError("Enter a rejection reason before rejecting.");
      return;
    }

    try {
      await adminService.reviewFacility(facilityId, {
        adminId,
        approvalStatus,
        rejectionReason,
      });
      await load();
    } catch (err) {
      setError(err.message || "Action failed");
    }
  }

  return (
    <PageShell title="Facility Approvals" subtitle="Review submitted venues">
      <div className="mb-4 flex flex-wrap gap-2">
        {["PENDING", "APPROVED", "REJECTED", ""].map((status) => (
          <Button
            key={status || "ALL"}
            variant={statusFilter === status ? "primary" : "secondary"}
            onClick={() => {
              setPage(0);
              setStatusFilter(status);
            }}
          >
            {status || "ALL"}
          </Button>
        ))}
      </div>

      {loading && <Loader label="Loading facilities..." />}
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {!loading && data.items.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          No facilities found for this filter.
        </div>
      )}

      <div className="space-y-4">
        {data.items.map((facility) => (
          <div
            key={facility.facilityId}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold">{facility.facilityName}</h3>
                <p className="text-sm text-slate-500">
                  {facility.address}, {facility.city}, {facility.state}
                </p>
              </div>
              <Badge tone={STATUS_TONE[facility.approvalStatus] || "gray"}>
                {facility.approvalStatus}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-2">
              {(facility.sports || []).map((s) => (
                <Badge key={s.sportId} tone="blue">
                  {s.sportName}
                </Badge>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                placeholder="Rejection reason (required to reject)"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={reasons[facility.facilityId] || ""}
                onChange={(e) =>
                  setReasons({
                    ...reasons,
                    [facility.facilityId]: e.target.value,
                  })
                }
              />
              <Button onClick={() => review(facility.facilityId, "APPROVED")}>
                Approve
              </Button>
              <Button
                variant="danger"
                onClick={() => review(facility.facilityId, "REJECTED")}
              >
                Reject
              </Button>
            </div>
          </div>
        ))}
      </div>

      {data.totalPages > 1 && (
        <Pagination
          page={page + 1}
          totalPages={data.totalPages}
          onChange={(nextPage) => setPage(nextPage - 1)}
        />
      )}
    </PageShell>
  );
}
