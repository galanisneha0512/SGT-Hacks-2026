import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageShell from "../../../components/common/PageShell.jsx";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import { useAuth } from "../../../hooks/useAuth.js";
import { managerService } from "../managerService.js";

// Matches your seeded MySQL sports table IDs
const SPORT_OPTIONS = [
  { sportId: 1, sportName: "Badminton" },
  { sportId: 2, sportName: "Football Turf" },
  { sportId: 3, sportName: "Box Cricket" },
  { sportId: 4, sportName: "Table Tennis" },
  { sportId: 5, sportName: "Pickleball" },
];

export default function AddFacility() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const ownerId = user?.userId || 2; // TODO: remove fallback once login/JWT is wired

  const [form, setForm] = useState({
    facilityName: "",
    description: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    contactPhone: "",
    sportIds: [1],
    submitForApproval: true,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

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
    setError("");
    if (form.sportIds.length === 0) {
      setError("Select at least one sport");
      return;
    }

    setSaving(true);
    try {
      await managerService.createFacility({
        ownerId,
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
      navigate("/manager/facilities");
    } catch (err) {
      setError(err.message || "Failed to create facility");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageShell
      title="Add Facility"
      subtitle="Submit a venue for admin approval"
    >
      <form
        onSubmit={submit}
        className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <Input
          label="Facility name"
          required
          maxLength={150}
          value={form.facilityName}
          onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
        />
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">
            Description
          </span>
          <textarea
            rows={3}
            maxLength={2000}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-brand-500"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>
        <Input
          label="Address"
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
          <span className="text-sm font-medium text-slate-700">Sports</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {SPORT_OPTIONS.map((sport) => {
              const selected = form.sportIds.includes(sport.sportId);
              return (
                <button
                  type="button"
                  key={sport.sportId}
                  onClick={() => toggleSport(sport.sportId)}
                  className={`rounded-full border px-3 py-1.5 text-sm ${
                    selected
                      ? "border-brand-600 bg-brand-50 text-brand-700 font-semibold"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {sport.sportName}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.submitForApproval}
            onChange={(e) =>
              setForm({ ...form, submitForApproval: e.target.checked })
            }
          />
          Submit immediately for admin approval (unchecked saves as Draft)
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Create Facility"}
        </Button>
      </form>
    </PageShell>
  );
}
