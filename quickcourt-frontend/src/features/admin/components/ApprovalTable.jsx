import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import { FACILITY_STATUS_TONE } from '../../../utils/constants.js';

export default function ApprovalTable({
  facilities = [],
  busyId = null,
  onInspect,
  onApprove,
  onReject,
}) {
  return (
    <div className="surface-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Facility</th>
              <th className="px-4 py-3.5">Location</th>
              <th className="px-4 py-3.5">Sports</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {facilities.map((facility) => {
              const isBusy = busyId === facility.facilityId;
              return (
                <tr key={facility.facilityId} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{facility.facilityName}</p>
                    <p className="text-xs text-slate-400">
                      ID #{facility.facilityId} · Owner #{facility.ownerId}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-600">
                    <p className="font-medium text-slate-800">{facility.city}, {facility.state}</p>
                    <p className="truncate max-w-[220px] text-slate-400">{facility.address}</p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {(facility.sports || []).slice(0, 3).map((s) => (
                        <Badge key={s.sportId} tone="gray">
                          {s.sportName}
                        </Badge>
                      ))}
                      {(facility.sports || []).length > 3 && (
                        <Badge tone="gray">+{facility.sports.length - 3}</Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <Badge tone={FACILITY_STATUS_TONE[facility.approvalStatus] || 'gray'} dot>
                      {facility.approvalStatus}
                    </Badge>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {onInspect && (
                        <Button size="sm" variant="ghost" onClick={() => onInspect(facility)}>
                          Details
                        </Button>
                      )}
                      {facility.approvalStatus !== 'APPROVED' && onApprove && (
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() => onApprove(facility)}
                        >
                          Approve
                        </Button>
                      )}
                      {facility.approvalStatus !== 'REJECTED' && onReject && (
                        <Button
                          size="sm"
                          variant="dangerOutline"
                          disabled={isBusy}
                          onClick={() => onReject(facility)}
                        >
                          Reject
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
