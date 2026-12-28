export const SPORTS_CATALOG = [
  { name: 'Badminton', image: '/images/venue-badminton.jpg', accent: 'from-[#103824]/85 to-[#18422f]/35', tagline: 'Indoor wooden & synthetic' },
  { name: 'Football', image: '/images/venue-football.jpg', accent: 'from-[#1a3a22]/85 to-[#2b5230]/30', tagline: '5-a-side & 7-a-side turf' },
  { name: 'Tennis', image: '/images/venue-tennis.jpg', accent: 'from-[#133a4f]/85 to-[#1f5673]/30', tagline: 'Hard & clay courts' },
  { name: 'Pickleball', image: '/images/venue-pickleball.jpg', accent: 'from-[#114238]/85 to-[#1f6b5a]/30', tagline: 'Trending paddle rallies' },
  { name: 'Swimming', image: '/images/venue-swimming.jpg', accent: 'from-[#0d414a]/85 to-[#186e7d]/30', tagline: 'Heated lap pools' },
  { name: 'Padel', image: '/images/venue-padel.jpg', accent: 'from-[#163d2d]/85 to-[#215943]/30', tagline: 'Glass-walled arenas' },
  { name: 'Cricket', image: '/images/venue-football.jpg', accent: 'from-[#1f3b24]/85 to-[#315938]/30', tagline: 'Box cricket & nets' },
  { name: 'Basketball', image: '/images/venue-tennis.jpg', accent: 'from-[#3d2d1d]/85 to-[#5e4429]/30', tagline: 'Half & full courts' },
  { name: 'Table Tennis', image: '/images/venue-badminton.jpg', accent: 'from-[#18332c]/85 to-[#275247]/30', tagline: 'Air-conditioned tables' },
  { name: 'Squash', image: '/images/venue-padel.jpg', accent: 'from-[#1b3328]/85 to-[#2b4f3e]/30', tagline: 'Pro glass-back courts' },
  { name: 'Volleyball', image: '/images/venue-football.jpg', accent: 'from-[#283c24]/85 to-[#3d5e37]/30', tagline: 'Indoor & sand courts' },
  { name: 'Skating', image: '/images/venue-tennis.jpg', accent: 'from-[#193342]/85 to-[#295066]/30', tagline: 'Speed & freestyle rinks' },
];

export const CITIES = ['Mumbai', 'Navi Mumbai', 'Thane', 'Pune', 'Bengaluru', 'Delhi NCR', 'Hyderabad'];

export const MUMBAI_AREAS = ['Bandra', 'Lower Parel', 'Andheri West', 'Juhu', 'Powai', 'Worli', 'Malad', 'Chembur'];

export function getVenueImage(facility = {}) {
  const name = `${facility.facilityName || ''} ${(facility.sports || []).map((s) => s.sportName).join(' ')}`.toLowerCase();
  if (name.includes('pickleball')) return '/images/venue-pickleball.jpg';
  if (name.includes('swim') || name.includes('aqua') || name.includes('pool')) return '/images/venue-swimming.jpg';
  if (name.includes('padel')) return '/images/venue-padel.jpg';
  if (name.includes('football') || name.includes('turf') || name.includes('kickoff') || name.includes('cricket') || name.includes('soccer')) {
    return '/images/venue-football.jpg';
  }
  if (name.includes('tennis') || name.includes('baseline') || name.includes('basketball') || name.includes('skating')) {
    return '/images/venue-tennis.jpg';
  }
  return '/images/venue-badminton.jpg';
}

export function getVenueBadge(facility = {}, idx = 0) {
  const labels = ['Top rated', 'Popular', 'Player favourite'];
  if (facility.badge) return facility.badge;
  return labels[idx % labels.length];
}

export const SAMPLE_PLAYERS = [
  { id: 'p1', initials: 'NR', name: 'Nisha Rao', area: 'Bandra West', sport: 'Badminton', skill: 'Intermediate', online: true, bio: 'Plays evening doubles 3× a week near Pali Hill. Looking for consistent rallying partners.' },
  { id: 'p2', initials: 'RM', name: 'Rohan Mehta', area: 'Lower Parel', sport: 'Football', skill: 'Advanced', online: true, bio: 'Regular 5-a-side midfielder and weekend turf organizer at Lower Parel.' },
  { id: 'p3', initials: 'AS', name: 'Ananya Shah', area: 'Juhu', sport: 'Tennis', skill: 'Beginner', online: false, bio: 'Recently picked up tennis and keen on friendly weekend baseline sets.' },
  { id: 'p4', initials: 'VI', name: 'Vikram Iyer', area: 'Andheri West', sport: 'Pickleball', skill: 'Intermediate', online: true, bio: 'Morning pickleball & badminton enthusiast around Lokhandwala & Juhu.' },
  { id: 'p5', initials: 'KP', name: 'Karthik Patel', area: 'Worli', sport: 'Padel', skill: 'Intermediate', online: true, bio: 'Hosts glass-court padel doubles every Friday evening at Worli Seaface.' },
  { id: 'p6', initials: 'DM', name: 'Divya Menon', area: 'Powai', sport: 'Swimming', skill: 'Advanced', online: false, bio: 'Masters lap swimmer open for early morning pace sets in Hiranandani.' },
  { id: 'p7', initials: 'AK', name: 'Aarav Kulkarni', area: 'Malad', sport: 'Cricket', skill: 'Intermediate', online: true, bio: 'Captains a friendly weekend box cricket squad near Mindspace Malad.' },
  { id: 'p8', initials: 'SJ', name: 'Sneha Joshi', area: 'Chembur', sport: 'Table Tennis', skill: 'Advanced', online: true, bio: 'District-level TT player looking for competitive best-of-5 practice sets.' },
];

export const SAMPLE_MATCHES = [
  {
    id: 'm1',
    sport: 'Badminton',
    title: 'Evening Badminton Doubles',
    venue: 'The Green Court Bandra',
    venueId: 'demo-1',
    dateLabel: 'Wed, 30 Dec · 7:00 pm',
    host: 'Nisha Rao',
    skill: 'Intermediate',
    totalCost: 1100,
    joined: 3,
    maxPlayers: 4,
    pricePerPlayer: 275,
  },
  {
    id: 'm2',
    sport: 'Football',
    title: 'Night 5-a-side Turf Clash',
    venue: 'Lower Parel Turf Arena',
    venueId: 'demo-2',
    dateLabel: 'Thu, 31 Dec · 8:00 pm',
    host: 'Rohan Mehta',
    skill: 'All levels',
    totalCost: 2000,
    joined: 7,
    maxPlayers: 10,
    pricePerPlayer: 200,
  },
  {
    id: 'm3',
    sport: 'Pickleball',
    title: 'Sunset Pickleball Rally',
    venue: 'Dink & Drive Pickleball Juhu',
    venueId: 'demo-4',
    dateLabel: 'Fri, 1 Jan · 6:30 pm',
    host: 'Vikram Iyer',
    skill: 'Beginner',
    totalCost: 1400,
    joined: 2,
    maxPlayers: 4,
    pricePerPlayer: 350,
  },
  {
    id: 'm4',
    sport: 'Padel',
    title: 'Glass Court Padel Doubles',
    venue: 'Veloce Padel Worli',
    venueId: 'demo-6',
    dateLabel: 'Sat, 2 Jan · 5:30 pm',
    host: 'Karthik Patel',
    skill: 'Intermediate',
    totalCost: 2800,
    joined: 3,
    maxPlayers: 4,
    pricePerPlayer: 700,
  },
];

export const SAMPLE_NOTIFICATIONS = [
  {
    notificationId: 'n1',
    title: 'Booking confirmed at The Green Court Bandra',
    message: 'Ref QC-MUM-482190 · Court 1 · Paid via UPI (₹550).',
    createdAt: null,
    read: false,
    tag: 'Booking',
  },
  {
    notificationId: 'n2',
    title: 'Payment pending for Dink & Drive Pickleball Juhu',
    message: 'Complete checkout via UPI, Card, Net Banking or Cash at Venue.',
    createdAt: null,
    read: false,
    tag: 'Payment',
  },
  {
    notificationId: 'n3',
    title: 'Weekend Promo: Use code PLAY10 for 10% off',
    message: 'Applicable on all Mumbai badminton, pickleball, and padel slots.',
    createdAt: null,
    read: false,
    tag: 'Offer',
  },
  {
    notificationId: 'n4',
    title: 'Rohan Mehta invited you to Night 5-a-side Turf Clash',
    message: 'Lower Parel Turf Arena · Thu, 31 Dec · 8:00 pm (3 spots left).',
    createdAt: null,
    read: true,
    tag: 'Match',
  },
];

export const SAMPLE_SHOWCASE_VENUES = [
  {
    facilityId: 'demo-1',
    facilityName: 'The Green Court Bandra',
    description: 'Premier indoor BWF-grade synthetic badminton complex in Bandra West with anti-glare LED lighting, locker rooms, pro-shop stringing, and chilled hydration bar.',
    address: 'Linking Road, Bandra West',
    city: 'Bandra',
    state: 'Mumbai',
    pincode: '400050',
    latitude: 19.0607,
    longitude: 72.8362,
    landmarks: ['Bandra Station · 8 min', 'Pali Hill · 5 min', 'Carter Road · 10 min'],
    contactPhone: '+91 98201 11223',
    approvalStatus: 'APPROVED',
    environment: 'INDOOR',
    sports: [
      { sportId: 1, sportName: 'Badminton' },
      { sportId: 9, sportName: 'Table Tennis' },
    ],
    rating: 4.9,
    reviewCount: 312,
    pricePerHour: 550,
    badge: 'Top rated',
    amenities: ['Valet Parking', 'AC Lounge', 'Showers', 'Pro Shop', 'Water'],
    courts: [
      { courtId: 'd1-c1', courtName: 'Court 1 · BWF Synthetic', pricePerSlot: 550, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
      { courtId: 'd1-c2', courtName: 'Court 2 · Wooden Pro', pricePerSlot: 650, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
      { courtId: 'd1-c3', courtName: 'Court 3 · Synthetic', pricePerSlot: 550, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
    ],
    isSample: true,
  },
  {
    facilityId: 'demo-2',
    facilityName: 'Lower Parel Turf Arena',
    description: 'Rooftop FIFA-certified football turf overlooking the Mumbai skyline with high-mast floodlights, dugouts, bib rentals, and post-match refreshments.',
    address: 'Kamala Mills Compound, Lower Parel',
    city: 'Lower Parel',
    state: 'Mumbai',
    pincode: '400013',
    latitude: 18.9977,
    longitude: 72.8258,
    landmarks: ['Lower Parel Stn · 6 min', 'Worli Metro · 9 min', 'Phoenix Palladium · 5 min'],
    contactPhone: '+91 98201 44556',
    approvalStatus: 'APPROVED',
    environment: 'OUTDOOR',
    sports: [
      { sportId: 2, sportName: 'Football' },
      { sportId: 7, sportName: 'Cricket' },
    ],
    rating: 4.8,
    reviewCount: 245,
    pricePerHour: 1400,
    badge: 'Popular',
    amenities: ['Floodlights', 'Parking', 'Bibs', 'Dugouts', 'Cafe'],
    courts: [
      { courtId: 'd2-c1', courtName: 'Pitch A · 5-a-side Turf', pricePerSlot: 1400, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
      { courtId: 'd2-c2', courtName: 'Pitch B · 7-a-side Turf', pricePerSlot: 2000, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
    ],
    isSample: true,
  },
  {
    facilityId: 'demo-3',
    facilityName: 'Baseline Tennis Andheri',
    description: 'All-weather blue acrylic hard courts built to ITF standards, shaded benches, ball-machine rentals, and certified weekend coaching in Andheri West.',
    address: 'Veera Desai Road, Andheri West',
    city: 'Andheri West',
    state: 'Mumbai',
    pincode: '400053',
    latitude: 19.1317,
    longitude: 72.8323,
    landmarks: ['DN Nagar Metro · 5 min', 'Andheri Station · 12 min', 'Lokhandwala · 8 min'],
    contactPhone: '+91 98201 77889',
    approvalStatus: 'APPROVED',
    environment: 'OUTDOOR',
    sports: [{ sportId: 3, sportName: 'Tennis' }],
    rating: 4.7,
    reviewCount: 168,
    pricePerHour: 800,
    badge: 'Player favourite',
    amenities: ['Coaching', 'Floodlights', 'Parking', 'Locker Room'],
    courts: [
      { courtId: 'd3-c1', courtName: 'Show Court 1', pricePerSlot: 800, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '22:00' },
      { courtId: 'd3-c2', courtName: 'Court 2 · Hard', pricePerSlot: 750, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '22:00' },
    ],
    isSample: true,
  },
  {
    facilityId: 'demo-4',
    facilityName: 'Dink & Drive Pickleball Juhu',
    description: 'Dedicated coastal pickleball arena in Juhu featuring tournament-cushion courts, paddle demo bar, floodlights, and open-play social evenings.',
    address: 'JVPD Scheme, Juhu',
    city: 'Juhu',
    state: 'Mumbai',
    pincode: '400049',
    latitude: 19.1075,
    longitude: 72.8263,
    landmarks: ['Juhu Beach · 7 min', 'Vile Parle Stn · 10 min', 'Cooper Hospital · 4 min'],
    contactPhone: '+91 98201 22334',
    approvalStatus: 'APPROVED',
    environment: 'OUTDOOR',
    sports: [{ sportId: 4, sportName: 'Pickleball' }],
    rating: 4.9,
    reviewCount: 142,
    pricePerHour: 700,
    badge: 'Trending',
    amenities: ['Paddle Rental', 'Floodlights', 'Lounge', 'Parking'],
    courts: [
      { courtId: 'd4-c1', courtName: 'Court 1 · Pro Cushion', pricePerSlot: 700, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
      { courtId: 'd4-c2', courtName: 'Court 2 · Social', pricePerSlot: 650, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
    ],
    isSample: true,
  },
  {
    facilityId: 'demo-5',
    facilityName: 'AquaStride Lap Pool Powai',
    description: 'Temperature-controlled 25m indoor swimming pool in Hiranandani Powai with ozone filtration, dedicated lap lanes, heated showers, and lifeguards.',
    address: 'Hiranandani Gardens, Powai',
    city: 'Powai',
    state: 'Mumbai',
    pincode: '400076',
    latitude: 19.1197,
    longitude: 72.9051,
    landmarks: ['Powai Lake · 6 min', 'Galleria Mall · 3 min', 'Sakinaka Metro · 14 min'],
    contactPhone: '+91 98201 66778',
    approvalStatus: 'APPROVED',
    environment: 'INDOOR',
    sports: [{ sportId: 5, sportName: 'Swimming' }],
    rating: 4.8,
    reviewCount: 203,
    pricePerHour: 450,
    badge: 'Heated pool',
    amenities: ['Heated Water', 'Lifeguard', 'Showers', 'Lockers', 'Parking'],
    courts: [
      { courtId: 'd5-c1', courtName: 'Fast Lap Lane', pricePerSlot: 450, slotDurationMinutes: 60, opensAt: '05:30', closesAt: '21:30' },
      { courtId: 'd5-c2', courtName: 'Open Swim Lane', pricePerSlot: 400, slotDurationMinutes: 60, opensAt: '05:30', closesAt: '21:30' },
    ],
    isSample: true,
  },
  {
    facilityId: 'demo-6',
    facilityName: 'Veloce Padel Worli',
    description: 'Panoramic glass-walled padel courts near Worli Seaface with Mondo turf, pro LED floodlights, racket rentals, and a specialty coffee bar.',
    address: 'Dr. Annie Besant Road, Worli',
    city: 'Worli',
    state: 'Mumbai',
    pincode: '400018',
    latitude: 19.0176,
    longitude: 72.8152,
    landmarks: ['Worli Seaface · 5 min', 'Atria Mall · 7 min', 'Prabhadevi Stn · 11 min'],
    contactPhone: '+91 98201 99001',
    approvalStatus: 'APPROVED',
    environment: 'OUTDOOR',
    sports: [{ sportId: 6, sportName: 'Padel' }],
    rating: 4.9,
    reviewCount: 118,
    pricePerHour: 1400,
    badge: 'New arena',
    amenities: ['Racket Rental', 'Coffee Bar', 'Floodlights', 'Showers'],
    courts: [
      { courtId: 'd6-c1', courtName: 'Panoramic Court 1', pricePerSlot: 1400, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
      { courtId: 'd6-c2', courtName: 'Panoramic Court 2', pricePerSlot: 1400, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:00' },
    ],
    isSample: true,
  },
  {
    facilityId: 'demo-7',
    facilityName: 'Mindspace Box Cricket Malad',
    description: 'High-net enclosed box cricket pitches with soft tennis balls, electronic scoreboards, seating gallery, and late-night corporate tournament slots.',
    address: 'Link Road, Malad West',
    city: 'Malad',
    state: 'Mumbai',
    pincode: '400064',
    latitude: 19.1864,
    longitude: 72.8355,
    landmarks: ['Mindspace · 4 min', 'Inorbit Mall · 6 min', 'Malad Metro · 7 min'],
    contactPhone: '+91 98201 55442',
    approvalStatus: 'APPROVED',
    environment: 'OUTDOOR',
    sports: [{ sportId: 7, sportName: 'Cricket' }],
    rating: 4.7,
    reviewCount: 176,
    pricePerHour: 1100,
    badge: 'Night slots',
    amenities: ['Scoreboard', 'Bats & Balls', 'Floodlights', 'Parking'],
    courts: [
      { courtId: 'd7-c1', courtName: 'Box Arena 1', pricePerSlot: 1100, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:59' },
      { courtId: 'd7-c2', courtName: 'Box Arena 2', pricePerSlot: 1100, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '23:59' },
    ],
    isSample: true,
  },
  {
    facilityId: 'demo-8',
    facilityName: 'HoopHouse Chembur',
    description: 'Full-size maple hardwood indoor basketball court and spin-friendly table tennis hall with spectator stands and locker access.',
    address: 'Diamond Garden, Chembur',
    city: 'Chembur',
    state: 'Mumbai',
    pincode: '400071',
    latitude: 19.0522,
    longitude: 72.9005,
    landmarks: ['Diamond Garden · 2 min', 'Chembur Monorail · 6 min', 'Eastern Freeway · 8 min'],
    contactPhone: '+91 98201 33449',
    approvalStatus: 'APPROVED',
    environment: 'INDOOR',
    sports: [
      { sportId: 8, sportName: 'Basketball' },
      { sportId: 9, sportName: 'Table Tennis' },
    ],
    rating: 4.8,
    reviewCount: 109,
    pricePerHour: 950,
    badge: 'Pro hardwood',
    amenities: ['Maple Floor', 'AC Hall', 'Lockers', 'Parking'],
    courts: [
      { courtId: 'd8-c1', courtName: 'Full Court · Hardwood', pricePerSlot: 950, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '22:00' },
      { courtId: 'd8-c2', courtName: 'Half Court · 3×3', pricePerSlot: 550, slotDurationMinutes: 60, opensAt: '06:00', closesAt: '22:00' },
    ],
    isSample: true,
  },
];

export function generateDemoSlots(court, dateIso) {
  const openHour = parseInt((court?.opensAt || '06:00').split(':')[0], 10);
  const closeHour = parseInt((court?.closesAt || '22:00').split(':')[0], 10);
  const price = Number(court?.pricePerSlot) || 500;
  const now = new Date();
  const isToday =
    dateIso ===
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const seed = String(court?.courtId || '1').length + (dateIso ? dateIso.charCodeAt(dateIso.length - 1) : 0);
  const slots = [];

  for (let h = openHour; h < closeHour; h += 1) {
    const startTime = `${dateIso}T${String(h).padStart(2, '0')}:00:00`;
    const endTime = `${dateIso}T${String(h + 1).padStart(2, '0')}:00:00`;
    let status = 'AVAILABLE';
    let reason = 'Available to book';

    if (isToday && h <= now.getHours()) {
      status = 'PAST';
      reason = 'Slot time has passed';
    } else if ((h + seed) % 5 === 0) {
      status = 'BOOKED';
      reason = 'Already reserved';
    } else if (h === 13 && seed % 2 === 0) {
      status = 'BLOCKED';
      reason = 'Court maintenance';
    }

    slots.push({
      startTime,
      endTime,
      price,
      status,
      reason,
      period: h < 12 ? 'MORNING' : h < 17 ? 'AFTERNOON' : 'EVENING',
    });
  }

  return slots;
}
