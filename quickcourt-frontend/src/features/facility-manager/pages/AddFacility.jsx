import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';
import FacilityImageUpload from '../components/FacilityImageUpload.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { managerService } from '../managerService.js';
import { facilityService } from '../../facilities/facilityService.js';
import { saveFacilityImages } from '../../../utils/clientStore.js';

export default function AddFacility() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [sports, setSports] = useState([]);
  const [images, setImages] = useState([]);
  const [form, setForm] = useState({
    facilityName: '',
    description: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    contactPhone: '',
    sportIds: [],
    submitForApproval: true,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    facilityService
      .sports()
      .then((list) => {
        setSports(list || []);
        if (list?.length > 0) {
          setForm((prev) =>
            prev.sportIds.length === 0 ? { ...prev, sportIds: [list[0].sportId] } : prev
          );
        }
      })
      .catch(() => setSports([]));
  }, []);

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
      const created = await managerService.createFacility({
        ownerId: user.userId,
        facilityName: form.facilityName.trim(),
        description: form.description.trim() || null,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim() || null,
        contactPhone: form.contactPhone.trim() || null,
        sportIds: form.sportIds,
        submitForApproval: form.submitForApproval,
      });

      if (images.length > 0 && created?.facilityId) {
        // Persist locally immediately so owner previews work even before /images backend endpoint exists
        saveFacilityImages(created.facilityId, images);
        // Best-effort sync to backend facility_images table if endpoint is available
        for (let i = 0; i < images.length; i += 1) {
          const img = images[i];
          if (img.url && !img.url.startsWith('data:')) {
            try {
              await managerService.addFacilityImage(created.facilityId, {
                imageUrl: img.url,
                isCover: Boolean(img.isCover),
                displayOrder: i,
              });
            } catch {
              // backend /images controller not yet implemented; local preview already saved
              break;
            }
          }
        }
      }

      navigate('/manager/facilities');
    } catch (err) {
      setError(err.message || 'Failed to create facility');
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageShell
      eyebrow="Venue Management"
      title="Add Facility"
      subtitle="Submit a new sports venue for admin approval."
      actions={
        <Link to="/manager/facilities">
          <Button variant="secondary">← Back</Button>
        </Link>
      }
    >
      <form onSubmit={submit} className="surface-card max-w-2xl space-y-5 p-6">
        <Input
          label="Facility name"
          required
          maxLength={150}
          placeholder="e.g. Ace Arena Badminton Club"
          value={form.facilityName}
          onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
        />
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">Description</span>
          <textarea
            rows={3}
            maxLength={2000}
            placeholder="Highlight parking, changing rooms, lighting, flooring, etc."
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
          {sports.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">Loading sports catalog...</p>
          ) : (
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
          )}
        </div>

        <FacilityImageUpload images={images} onChange={setImages} />

        <label className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.submitForApproval}
            onChange={(e) => setForm({ ...form, submitForApproval: e.target.checked })}
            className="h-4 w-4 accent-brand-600"
          />
          Submit immediately for admin approval (unchecked saves as Draft)
        </label>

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
            {saving ? 'Saving...' : 'Create Facility'}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
