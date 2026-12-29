import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import ConfirmDialog from '../../../components/common/ConfirmDialog.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { managerService } from '../managerService.js';
import { FACILITY_STATUS_TONE } from '../../../utils/constants.js';
import { getFacilityImages } from '../../../utils/clientStore.js';
import { getVenueImage } from '../../../utils/showcaseData.js';

export default function MyFacilities() {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const userId = user?.userId;

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const res = await managerService.facilities(userId);
      setFacilities(res || []);
    } catch (err) {
      setError(err.message || 'Failed to load facilities');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmDelete() {
    if (!deleteTarget || !user?.userId) return;
    setDeleting(true);
    setError('');
    try {
      await managerService.deleteFacility(deleteTarget.facilityId, user.userId);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to delete facility');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageShell
      wide
      eyebrow="Venue Management"
      title="My Facilities"
      subtitle="Submit venues, update details, and manage courts."
      actions={
        <Link to="/manager/facilities/new">
          <Button>+ Add Facility</Button>
        </Link>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading your facilities..." />
      ) : facilities.length === 0 ? (
        <EmptyState
          icon="🏟️"
          title="No facilities submitted yet"
          description="Add your first sports venue and submit it for admin approval."
          action={
            <Link to="/manager/facilities/new">
              <Button>+ Add Facility</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {facilities.map((facility) => {
            const imgs = getFacilityImages(facility.facilityId);
            const coverUrl =
              imgs.find((i) => i.isCover)?.url ||
              imgs[0]?.url ||
              facility.coverImageUrl ||
              getVenueImage(facility);
            return (
              <div key={facility.facilityId} className="play-card surface-card flex flex-col justify-between overflow-hidden">
                <div className="relative h-44 w-full overflow-hidden bg-[#eaf3ed]">
                  <img
                    src={coverUrl}
                    alt={facility.facilityName}
                    onError={(e) => {
                      e.currentTarget.src = getVenueImage(facility);
                    }}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  {imgs.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                      +{imgs.length - 1} photos
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{facility.facilityName}</h3>
                        <p className="text-xs text-slate-500">
                          {[facility.address, facility.city, facility.state].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      <Badge tone={FACILITY_STATUS_TONE[facility.approvalStatus] || 'gray'} dot>
                        {facility.approvalStatus}
                      </Badge>
                    </div>

                    {facility.rejectionReason && (
                      <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                        <strong>Rejected:</strong> {facility.rejectionReason} (Editing resubmits for review.)
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {(facility.sports || []).map((s) => (
                        <Badge key={s.sportId} tone="blue">
                          {s.sportName}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div className="flex gap-2">
                      <Link to={`/manager/facilities/${facility.facilityId}/edit`}>
                        <Button size="sm" variant="secondary">
                          Edit
                        </Button>
                      </Link>
                      <Link to={`/manager/courts?facilityId=${facility.facilityId}`}>
                        <Button size="sm" variant="ghost">
                          Courts
                        </Button>
                      </Link>
                    </div>
                    <Button size="sm" variant="dangerOutline" onClick={() => setDeleteTarget(facility)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete facility?"
        message={`This will deactivate "${deleteTarget?.facilityName}" and hide it from players.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </PageShell>
  );
}
