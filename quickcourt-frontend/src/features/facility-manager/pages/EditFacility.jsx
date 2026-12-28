import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import FacilityImageUpload from '../components/FacilityImageUpload.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { managerService } from '../managerService.js';
import { facilityService } from '../../facilities/facilityService.js';
import { getFacilityImages, saveFacilityImages } from '../../../utils/clientStore.js';

export default function EditFacility() {
  const { facilityId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [sports, setSports] = useState([]);
  const [images, setImages] = useState([]);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.userId) return;
      setLoading(true);
      try {
        const [ownedList, sportsList] = await Promise.all([
          managerService.facilities(user.userId),
          facilityService.sports(),
        ]);
        const target = (ownedList || []).find((f) => String(f.facilityId) === String(facilityId));
        if (!active) return;
        setSports(sportsList || []);
        if (!target) {
          setError('Facility not found in your account.');
        } else {
          setForm({
            facilityName: target.facilityName || '',
            description: target.description || '',
            address: target.address || '',
            city: target.city || '',
            state: target.state || '',
            pincode: target.pincode || '',
            contactPhone: target.contactPhone || '',
            sportIds: (target.sports || []).map((s) => s.sportId),
            approvalStatus: target.approvalStatus,
          });
          try {
            const remoteImages = await managerService.facilityImages(facilityId);
            if (active) {
              setImages(
                Array.isArray(remoteImages) && remoteImages.length > 0
                  ? remoteImages.map((img, idx) => ({
                      id: img.imageId ?? `remote-${idx}`,
                      url: img.imageUrl,
                      name: `Photo ${idx + 1}`,
                      isCover: Boolean(img.isCover),
                      displayOrder: img.displayOrder ?? idx,
                    }))
                  : getFacilityImages(facilityId)
              );
            }
          } catch {
            if (active) setImages(getFacilityImages(facilityId));
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load facility');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [facilityId, user?.userId]);

  function toggleSport(sportId) {
    setForm((prev) => ({
      ...prev,
      sportIds: prev.sportIds.includes(sportId)
        ? prev.sportIds.filter((id) => id !== sportId)
        : [...prev.sportIds, sportId],
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.sportIds.length === 0) {
      setError('Select at least one sport.');
      return;
    }
    setSaving(true);
    try {
      await managerService.updateFacility(facilityId, {
        ownerId: user.userId,
        facilityName: form.facilityName.trim(),
        description: form.description.trim() || null,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim() || null,
        contactPhone: form.contactPhone.trim() || null,
        sportIds: form.sportIds,
      });
      saveFacilityImages(facilityId, images);
      navigate('/manager/facilities');
    } catch (err) {
      setError(err.message || 'Failed to update facility');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading facility..." />;

  return (
    <PageShell
      eyebrow="Venue Management"
      title="Edit Facility"
      subtitle={
        form?.approvalStatus === 'REJECTED'
          ? 'Saving updates will resubmit this venue for admin approval.'
          : 'Update venue details and supported sports.'
      }
      actions={
        <Link to="/manager/facilities">
          <Button variant="secondary">← Back</Button>
        </Link>
      }
    >
      {!form ? (
        <div className="surface-card max-w-xl p-6 text-sm text-rose-600">
          {error || 'Facility not found.'}
        </div>
      ) : (
        <form onSubmit={submit} className="surface-card max-w-2xl space-y-5 p-6">
          <Input
            label="Facility name"
            required
            maxLength={150}
            value={form.facilityName}
            onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
          />
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Description</span>
            <textarea
              rows={3}
              maxLength={2000}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <Input
            label="Street address"
            required
            maxLength={255}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="City"
              required
              maxLength={100}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <Input
              label="State"
              required
              maxLength={100}
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
            <Input
              label="Pincode"
              maxLength={10}
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
            />
          </div>
          <Input
            label="Contact phone"
            maxLength={20}
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
          />
          <div>
            <span className="text-sm font-medium text-slate-700">Sports offered</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {sports.map((sport) => {
                const selected = form.sportIds.includes(sport.sportId);
                return (
                  <button
                    type="button"
                    key={sport.sportId}
                    onClick={() => toggleSport(sport.sportId)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {selected ? '✓ ' : ''}
                    {sport.sportName}
                  </button>
                );
              })}
            </div>
          </div>

          <FacilityImageUpload images={images} onChange={setImages} />

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Link to="/manager/facilities">
              <Button variant="secondary">Cancel</Button>
            </Link>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      )}
    </PageShell>
  );
}
