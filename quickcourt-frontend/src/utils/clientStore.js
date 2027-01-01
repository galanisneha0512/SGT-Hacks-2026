const FAVORITES_KEY = 'qc_favorite_venues';
const DEMO_BOOKINGS_KEY = 'qc_demo_bookings_v2';
const CITY_KEY = 'qc_selected_city_v2';
const THEME_KEY = 'qc_theme_mode';
const WA_PHONE_KEY = 'qc_whatsapp_phone';

export function getSavedWhatsAppPhone() {
  try {
    return localStorage.getItem(WA_PHONE_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedWhatsAppPhone(phone) {
  try {
    localStorage.setItem(WA_PHONE_KEY, phone || '');
  } catch {
    // ignore
  }
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function makeIsoOffset(daysOffset, hour) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}T${String(hour).padStart(2, '0')}:00:00`;
}

export const SEEDED_DEMO_BOOKINGS = [
  {
    bookingId: 'demo-seed-1',
    bookingReference: 'QC-MUM-482190',
    facilityId: 'demo-1',
    facilityName: 'The Green Court Bandra',
    courtId: 'd1-c1',
    courtName: 'Court 1 · BWF Synthetic',
    startTime: makeIsoOffset(1, 19),
    endTime: makeIsoOffset(1, 20),
    slotDurationMinutes: 60,
    baseAmount: 550,
    discountAmount: 0,
    finalAmount: 550,
    bookingStatus: 'CONFIRMED',
    paymentStatus: 'PAID',
    paymentMethod: 'UPI',
    transactionReference: 'UPI-9948271645',
    whatsappReminder: true,
    whatsappPhone: '+91 98201 12345',
    reminderLeadMinutes: 60,
    isDemo: true,
  },
  {
    bookingId: 'demo-seed-2',
    bookingReference: 'QC-MUM-519042',
    facilityId: 'demo-4',
    facilityName: 'Dink & Drive Pickleball Juhu',
    courtId: 'd4-c1',
    courtName: 'Court 1 · Pro Cushion',
    startTime: makeIsoOffset(3, 18),
    endTime: makeIsoOffset(3, 19),
    slotDurationMinutes: 60,
    baseAmount: 700,
    discountAmount: 0,
    finalAmount: 700,
    bookingStatus: 'PENDING',
    paymentStatus: 'UNPAID',
    whatsappReminder: true,
    whatsappPhone: '+91 98201 12345',
    reminderLeadMinutes: 30,
    isDemo: true,
  },
  {
    bookingId: 'demo-seed-3',
    bookingReference: 'QC-MUM-310827',
    facilityId: 'demo-2',
    facilityName: 'Lower Parel Turf Arena',
    courtId: 'd2-c1',
    courtName: 'Pitch A · 5-a-side Turf',
    startTime: makeIsoOffset(-4, 20),
    endTime: makeIsoOffset(-4, 21),
    slotDurationMinutes: 60,
    baseAmount: 1400,
    discountAmount: 140,
    finalAmount: 1260,
    bookingStatus: 'COMPLETED',
    paymentStatus: 'PAID',
    paymentMethod: 'CARD',
    transactionReference: 'CARD-7712948501',
    isDemo: true,
  },
  {
    bookingId: 'demo-seed-4',
    bookingReference: 'QC-MUM-209415',
    facilityId: 'demo-5',
    facilityName: 'AquaStride Lap Pool Powai',
    courtId: 'd5-c1',
    courtName: 'Fast Lap Lane',
    startTime: makeIsoOffset(-7, 7),
    endTime: makeIsoOffset(-7, 8),
    slotDurationMinutes: 60,
    baseAmount: 450,
    discountAmount: 0,
    finalAmount: 450,
    bookingStatus: 'CANCELLED',
    paymentStatus: 'REFUNDED',
    cancellationReason: 'Rain & travel delay',
    isDemo: true,
  },
];

export function getFavorites() {
  const raw = readJson(FAVORITES_KEY, []);
  if (!Array.isArray(raw)) return [];
  // Deduplicate and drop legacy phantom demo IDs ('demo-1', 'demo-6') so Saved never gets stuck
  const cleaned = [...new Set(raw.map(String).filter((id) => id && !id.startsWith('demo-')))];
  if (cleaned.length !== raw.length) {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(cleaned));
    } catch {
      // ignore storage errors
    }
  }
  return cleaned;
}

export function toggleFavorite(venueId) {
  const id = String(venueId);
  const current = getFavorites();
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [...current, id];
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event('qc:favorites'));
  return !exists;
}

export function getDemoBookings() {
  const stored = readJson(DEMO_BOOKINGS_KEY, null);
  if (stored === null) {
    try {
      localStorage.setItem(DEMO_BOOKINGS_KEY, JSON.stringify(SEEDED_DEMO_BOOKINGS));
    } catch {
      // ignore
    }
    return SEEDED_DEMO_BOOKINGS;
  }
  return stored;
}

export function getDemoBookingById(bookingId) {
  return getDemoBookings().find((b) => String(b.bookingId) === String(bookingId)) || null;
}

export function addDemoBooking(booking) {
  const current = getDemoBookings();
  const next = [booking, ...current];
  try {
    localStorage.setItem(DEMO_BOOKINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event('qc:bookings'));
  return booking;
}

export function updateDemoBooking(bookingId, patch) {
  const current = getDemoBookings();
  const next = current.map((b) =>
    String(b.bookingId) === String(bookingId) ? { ...b, ...patch } : b
  );
  try {
    localStorage.setItem(DEMO_BOOKINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event('qc:bookings'));
  return next.find((b) => String(b.bookingId) === String(bookingId)) || null;
}

export function cancelDemoBooking(bookingId, reason = 'Cancelled by player') {
  return updateDemoBooking(bookingId, {
    bookingStatus: 'CANCELLED',
    cancellationReason: reason,
  });
}

export function getSelectedCity() {
  try {
    return localStorage.getItem(CITY_KEY) || 'Mumbai';
  } catch {
    return 'Mumbai';
  }
}

export function setSelectedCity(city) {
  try {
    localStorage.setItem(CITY_KEY, city);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('qc:city', { detail: city }));
}

export function getThemeMode() {
  try {
    return localStorage.getItem(THEME_KEY) || 'light';
  } catch {
    return 'light';
  }
}

export function applyThemeMode(mode) {
  const next = mode === 'dark' ? 'dark' : 'light';
  if (next === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('qc:theme', { detail: next }));
  return next;
}

const REVIEWS_KEY = 'qc_venue_reviews_v1';
const HELPFUL_KEY = 'qc_helpful_reviews_v1';

const SEEDED_REVIEWS_BY_VENUE = {
  'demo-1': [
    {
      reviewId: 'r-101',
      author: 'Riya Sharma',
      initials: 'RS',
      rating: 5,
      courtName: 'Court 1 · BWF Synthetic',
      comment: 'Super grippy synthetic mats and glare-free LEDs. Probably the cleanest indoor badminton courts in Bandra West!',
      tags: ['Clean Courts', 'Great Lighting'],
      helpfulCount: 14,
      createdAt: '2026-12-24T18:30:00',
    },
    {
      reviewId: 'r-102',
      author: 'Siddharth Nair',
      initials: 'SN',
      rating: 5,
      courtName: 'Court 2 · Wooden Pro',
      comment: 'Worth the extra ₹100 for the wooden pro court. Staff was quick with check-in and valet parking made it effortless.',
      tags: ['Good Parking', 'Friendly Staff'],
      helpfulCount: 8,
      createdAt: '2026-12-20T09:15:00',
    },
    {
      reviewId: 'r-103',
      author: 'Kabir Malhotra',
      initials: 'KM',
      rating: 4,
      courtName: 'Court 3 · Synthetic',
      comment: 'Great vibe and well-ventilated hall. Weekend evenings fill up fast so book a couple days ahead.',
      tags: ['Value for Money'],
      helpfulCount: 4,
      createdAt: '2026-12-14T20:00:00',
    },
  ],
  'demo-2': [
    {
      reviewId: 'r-201',
      author: 'Rohan Mehta',
      initials: 'RM',
      rating: 5,
      courtName: 'Pitch A · 5-a-side Turf',
      comment: 'Epic rooftop skyline view under floodlights! Turf cushioning is gentle on the knees even during fast 5-a-side games.',
      tags: ['Great Lighting', 'Clean Courts'],
      helpfulCount: 19,
      createdAt: '2026-12-25T21:10:00',
    },
    {
      reviewId: 'r-202',
      author: 'Aditya Verma',
      initials: 'AV',
      rating: 4,
      courtName: 'Pitch B · 7-a-side Turf',
      comment: 'Solid pitch and clean bibs provided. Cafe nearby is great for post-match shakes.',
      tags: ['Friendly Staff', 'Good Parking'],
      helpfulCount: 6,
      createdAt: '2026-12-17T19:45:00',
    },
  ],
  'demo-3': [
    {
      reviewId: 'r-301',
      author: 'Ananya Shah',
      initials: 'AS',
      rating: 5,
      courtName: 'Show Court 1',
      comment: 'True bounce on the blue acrylic surface and crisp line markings. Great evening coaching batch too.',
      tags: ['Clean Courts', 'Value for Money'],
      helpfulCount: 7,
      createdAt: '2026-12-22T07:45:00',
    },
  ],
  'demo-4': [
    {
      reviewId: 'r-401',
      author: 'Vikram Iyer',
      initials: 'VI',
      rating: 5,
      courtName: 'Court 1 · Pro Cushion',
      comment: 'Best pickleball crowd in Mumbai! Cushioned courts, demo paddles available, and breezy Juhu weather at sunset.',
      tags: ['Friendly Staff', 'Great Lighting'],
      helpfulCount: 12,
      createdAt: '2026-12-26T17:30:00',
    },
  ],
  'demo-5': [
    {
      reviewId: 'r-501',
      author: 'Divya Menon',
      initials: 'DM',
      rating: 5,
      courtName: 'Fast Lap Lane',
      comment: 'Crystal clear ozone water and heated just right for 6 AM swims. Lifeguards and locker rooms are spotless.',
      tags: ['Clean Courts', 'Friendly Staff'],
      helpfulCount: 11,
      createdAt: '2026-12-23T06:50:00',
    },
  ],
  'demo-6': [
    {
      reviewId: 'r-601',
      author: 'Karthik Patel',
      initials: 'KP',
      rating: 5,
      courtName: 'Panoramic Court 1',
      comment: 'Panoramic glass walls feel like a European club! Mondo turf plays fast and the coffee bar is a huge bonus.',
      tags: ['Clean Courts', 'Great Lighting'],
      helpfulCount: 15,
      createdAt: '2026-12-27T18:10:00',
    },
  ],
};

function defaultReviewsForVenue(facilityId) {
  return (
    SEEDED_REVIEWS_BY_VENUE[String(facilityId)] || [
      {
        reviewId: `r-def-${facilityId}`,
        author: 'Tanvi Deshmukh',
        initials: 'TD',
        rating: 5,
        courtName: 'Main Court',
        comment: 'Clean facility, smooth check-in, and well-maintained playing surface. Definitely booking again!',
        tags: ['Clean Courts', 'Friendly Staff'],
        helpfulCount: 5,
        createdAt: '2026-12-21T18:00:00',
      },
    ]
  );
}

export function getVenueReviews(facilityId) {
  const store = readJson(REVIEWS_KEY, {});
  const id = String(facilityId);
  return store[id] || defaultReviewsForVenue(id);
}

export function addVenueReview(facilityId, review) {
  const id = String(facilityId);
  const store = readJson(REVIEWS_KEY, {});
  const current = store[id] || defaultReviewsForVenue(id);
  const next = [review, ...current];
  store[id] = next;
  try {
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('qc:reviews', { detail: id }));
  return next;
}

export function getHelpfulIds() {
  return readJson(HELPFUL_KEY, []);
}

export function toggleReviewHelpful(facilityId, reviewId) {
  const id = String(facilityId);
  const helpful = getHelpfulIds();
  const has = helpful.includes(reviewId);
  const nextHelpful = has ? helpful.filter((x) => x !== reviewId) : [...helpful, reviewId];
  try {
    localStorage.setItem(HELPFUL_KEY, JSON.stringify(nextHelpful));
  } catch {
    // ignore
  }

  const store = readJson(REVIEWS_KEY, {});
  const list = store[id] || defaultReviewsForVenue(id);
  store[id] = list.map((r) =>
    r.reviewId === reviewId
      ? { ...r, helpfulCount: Math.max(0, (r.helpfulCount || 0) + (has ? -1 : 1)) }
      : r
  );
  try {
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('qc:reviews', { detail: id }));
  return { helpful: !has, reviews: store[id] };
}

const FACILITY_IMAGES_KEY = 'qc_facility_images_v1';

export function getFacilityImages(facilityId) {
  const store = readJson(FACILITY_IMAGES_KEY, {});
  return store[String(facilityId)] || [];
}

export function saveFacilityImages(facilityId, images = []) {
  const id = String(facilityId);
  const store = readJson(FACILITY_IMAGES_KEY, {});
  const normalized = (images || []).map((img, idx) => ({
    id: img.id || `img-${Date.now()}-${idx}`,
    url: img.url,
    name: img.name || `Photo ${idx + 1}`,
    isCover: Boolean(img.isCover ?? idx === 0),
    displayOrder: idx,
  }));
  if (normalized.length > 0 && !normalized.some((i) => i.isCover)) {
    normalized[0].isCover = true;
  }
  store[id] = normalized;
  try {
    localStorage.setItem(FACILITY_IMAGES_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent('qc:facility-images', { detail: id }));
  return normalized;
}
