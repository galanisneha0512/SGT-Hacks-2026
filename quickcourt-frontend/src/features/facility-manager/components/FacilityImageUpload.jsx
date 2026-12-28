import { useRef, useState } from 'react';
import { IconPlus, IconStar } from '../../../components/common/Icons.jsx';

const MAX_IMAGES = 8;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const SAMPLE_ARENA_PHOTOS = [
  { label: 'Badminton', url: '/images/venue-badminton.jpg' },
  { label: 'Football Turf', url: '/images/venue-football.jpg' },
  { label: 'Tennis', url: '/images/venue-tennis.jpg' },
  { label: 'Pickleball', url: '/images/venue-pickleball.jpg' },
  { label: 'Swimming', url: '/images/venue-swimming.jpg' },
  { label: 'Padel', url: '/images/venue-padel.jpg' },
];

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.onload = () => {
      const dataUrl = reader.result;
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maxWidth = 1200;
        if (img.width <= maxWidth) {
          resolve(dataUrl);
          return;
        }
        const scale = maxWidth / img.width;
        const canvas = document.createElement('canvas');
        canvas.width = maxWidth;
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function normalizeCover(list) {
  if (list.length === 0) return list;
  const hasCover = list.some((item) => item.isCover);
  return list.map((item, idx) => ({
    ...item,
    isCover: hasCover ? Boolean(item.isCover) : idx === 0,
    displayOrder: idx,
  }));
}

export default function FacilityImageUpload({ images = [], onChange, maxImages = MAX_IMAGES }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [feedback, setFeedback] = useState('');
  const [processing, setProcessing] = useState(false);

  async function handleFiles(fileList) {
    setFeedback('');
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      setFeedback(`Maximum ${maxImages} photos allowed per facility.`);
      return;
    }

    const toProcess = files.slice(0, remaining);
    const errors = [];
    const added = [];
    setProcessing(true);

    try {
      for (const file of toProcess) {
        if (!ACCEPTED_TYPES.includes(file.type)) {
          errors.push(`${file.name} must be JPG, PNG, or WebP.`);
          continue;
        }
        if (file.size > MAX_FILE_BYTES) {
          errors.push(`${file.name} exceeds 5 MB limit.`);
          continue;
        }
        const url = await compressImageFile(file);
        added.push({
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url,
          name: file.name,
          isCover: false,
        });
      }
      if (files.length > remaining) {
        errors.push(`Only the first ${remaining} photo(s) were added (max ${maxImages}).`);
      }
      if (added.length > 0) {
        onChange(normalizeCover([...images, ...added]));
      }
      if (errors.length > 0) {
        setFeedback(errors.join(' '));
      }
    } catch (err) {
      setFeedback(err.message || 'Could not process image file.');
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function addByUrl() {
    setFeedback('');
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (images.length >= maxImages) {
      setFeedback(`Maximum ${maxImages} photos allowed.`);
      return;
    }
    const validUrl =
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('/images/') ||
      trimmed.startsWith('data:image/');
    if (!validUrl) {
      setFeedback('Enter a valid image URL starting with https://, http://, or /images/.');
      return;
    }
    if (images.some((i) => i.url === trimmed)) {
      setFeedback('This image URL is already added.');
      return;
    }
    onChange(
      normalizeCover([
        ...images,
        {
          id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: trimmed,
          name: 'Linked photo',
          isCover: images.length === 0,
        },
      ])
    );
    setUrlInput('');
  }

  function addSamplePhoto(sample) {
    setFeedback('');
    if (images.length >= maxImages) {
      setFeedback(`Maximum ${maxImages} photos allowed.`);
      return;
    }
    if (images.some((i) => i.url === sample.url)) {
      setFeedback(`${sample.label} photo is already added.`);
      return;
    }
    onChange(
      normalizeCover([
        ...images,
        {
          id: `sample-${sample.label.toLowerCase().replace(/\s+/g, '-')}`,
          url: sample.url,
          name: `${sample.label} arena`,
          isCover: images.length === 0,
        },
      ])
    );
  }

  function setCover(id) {
    onChange(images.map((item) => ({ ...item, isCover: item.id === id })));
  }

  function removeImage(id) {
    const next = images.filter((item) => item.id !== id);
    onChange(normalizeCover(next));
  }

  function moveImage(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(normalizeCover(copy));
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[#e4e9e6] bg-[#fafcfb] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#111814]">Facility Photos</h3>
          <p className="text-xs text-[#66716b]">
            Upload venue photos (JPG, PNG, WebP · max 5 MB each) or paste an image URL.
          </p>
        </div>
        <span className="rounded-full bg-[#eaf3ed] px-2.5 py-1 text-[11px] font-bold text-[#18422f] tabular-nums">
          {images.length} / {maxImages}
        </span>
      </div>

      {/* Drag & Drop / Browse Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
          dragging
            ? 'border-[#18422f] bg-[#eaf3ed]'
            : 'border-[#cdd7d1] bg-white hover:border-[#18422f]/60 hover:bg-[#f6faf7]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <span className="mb-2.5 grid h-11 w-11 place-items-center rounded-xl bg-[#eaf3ed] text-[#18422f]">
          <IconPlus className="h-5 w-5" />
        </span>
        <p className="text-sm font-bold text-[#111814]">
          {processing ? 'Processing photos...' : 'Drop venue photos here'}
        </p>
        <p className="mt-0.5 text-xs text-[#66716b]">
          First photo becomes the cover shown in Explore Venues.
        </p>
        <button
          type="button"
          disabled={processing || images.length >= maxImages}
          onClick={() => inputRef.current?.click()}
          className="mt-3 cursor-pointer rounded-xl bg-[#18422f] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#133626] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Choose files
        </button>
      </div>

      {/* Add via Image URL */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addByUrl();
            }
          }}
          placeholder="Or paste image URL (https://... or /images/venue-badminton.jpg)"
          className="min-w-0 flex-1 rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2 text-xs text-[#111814] placeholder:text-[#8a948e] outline-none focus:border-[#18422f] focus:ring-2 focus:ring-[#e5f0ea] sm:text-sm"
        />
        <button
          type="button"
          onClick={addByUrl}
          className="shrink-0 cursor-pointer rounded-xl border border-[#e4e9e6] bg-white px-4 py-2 text-xs font-bold text-[#18422f] transition hover:bg-[#eaf3ed]"
        >
          + Add URL
        </button>
      </div>

      {/* Quick Sample Arena Picks */}
      <div>
        <p className="mb-1.5 text-[11px] font-semibold text-[#66716b]">Quick-add sample photo:</p>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_ARENA_PHOTOS.map((sample) => (
            <button
              key={sample.url}
              type="button"
              onClick={() => addSamplePhoto(sample)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e4e9e6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2c3631] transition hover:border-[#18422f] hover:bg-[#eaf3ed] hover:text-[#18422f]"
            >
              <img src={sample.url} alt="" className="h-4 w-4 rounded-full object-cover" />
              <span>{sample.label}</span>
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          {feedback}
        </p>
      )}

      {/* Selected Gallery Previews */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className={`group relative overflow-hidden rounded-xl border bg-white transition ${
                img.isCover ? 'border-[#18422f] ring-2 ring-[#18422f]/15' : 'border-[#e4e9e6]'
              }`}
            >
              <div className="relative h-28 w-full overflow-hidden bg-[#eaf3ed]">
                <img
                  src={img.url}
                  alt={img.name || `Facility photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {img.isCover && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#18422f] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                    <IconStar className="h-2.5 w-2.5" /> Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(img.id)}
                  aria-label="Remove photo"
                  className="absolute right-2 top-2 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-white/95 text-xs font-bold text-rose-600 shadow-xs transition hover:bg-rose-50"
                >
                  ✕
                </button>
              </div>
              <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                {img.isCover ? (
                  <span className="truncate text-[10px] font-bold text-[#18422f]">Main photo</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCover(img.id)}
                    className="cursor-pointer truncate text-[10px] font-bold text-[#5c6862] hover:text-[#18422f] hover:underline"
                  >
                    Set cover
                  </button>
                )}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImage(idx, -1)}
                    aria-label="Move photo left"
                    className="grid h-5 w-5 cursor-pointer place-items-center rounded bg-[#f1f5f2] text-[10px] font-bold text-[#4c5751] hover:bg-[#dceade] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => moveImage(idx, 1)}
                    aria-label="Move photo right"
                    className="grid h-5 w-5 cursor-pointer place-items-center rounded bg-[#f1f5f2] text-[10px] font-bold text-[#4c5751] hover:bg-[#dceade] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
