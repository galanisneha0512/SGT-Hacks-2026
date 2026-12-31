-- ============================================================================
-- QuickCourt Real-World Production Seed Data (15 tables incl. facility_images)
-- All accounts use @gmail.com IDs. Default password: Password@123
-- BCrypt hash (cost 10):
--   $2a$10$fpOjUV6dQuuT9P2sn9Zrz..VB6mk8nkMpXxy5rMGHSjqTQYAm9Af.
--
-- TIP: To wipe existing demo rows first on TiDB / MySQL, uncomment the block
--      below before running this script.
-- ============================================================================

USE quickcourt;

/*
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE notifications;
TRUNCATE TABLE enquiries;
TRUNCATE TABLE match_participants;
TRUNCATE TABLE matches;
TRUNCATE TABLE reviews;
TRUNCATE TABLE payments;
TRUNCATE TABLE bookings;
TRUNCATE TABLE court_blocks;
TRUNCATE TABLE court_hours;
TRUNCATE TABLE courts;
TRUNCATE TABLE facility_images;
TRUNCATE TABLE facility_sports;
TRUNCATE TABLE facilities;
TRUNCATE TABLE sports;
TRUNCATE TABLE user_sessions;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;
*/

SET @bcrypt_pw = '$2a$10$fpOjUV6dQuuT9P2sn9Zrz..VB6mk8nkMpXxy5rMGHSjqTQYAm9Af.';

CREATE TABLE IF NOT EXISTS facility_images (
    image_id      BIGINT PRIMARY KEY AUTO_INCREMENT,
    facility_id   BIGINT       NOT NULL,
    image_url     VARCHAR(500) NOT NULL,
    is_cover      TINYINT(1)   NOT NULL DEFAULT 0,
    display_order INT          NOT NULL DEFAULT 0,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    active_yn     TINYINT(1)   NOT NULL DEFAULT 1,
    CONSTRAINT fk_fi_facility
        FOREIGN KEY (facility_id) REFERENCES facilities(facility_id),
    INDEX idx_fi_facility_order (facility_id, active_yn, display_order)
);

-- ============================================================================
-- 1. USERS (1 Admin, 3 Owners, 8 Players — @gmail.com IDs)
-- ============================================================================
INSERT INTO users (
    full_name, email, password_hash, phone, role, skill_level, active_yn
) VALUES
('Vikram Desai',    'quickcourt.admin@gmail.com',    @bcrypt_pw, '9820100001', 'ADMIN',  NULL,           1),
('Rajesh Verma',    'rajesh.verma.qc@gmail.com',     @bcrypt_pw, '9820100002', 'OWNER',  NULL,           1),
('Meera Nair',      'meera.nair.qc@gmail.com',       @bcrypt_pw, '9820100003', 'OWNER',  NULL,           1),
('Karan Malhotra',  'karan.malhotra.qc@gmail.com',   @bcrypt_pw, '9820100004', 'OWNER',  NULL,           1),
('Arjun Sharma',    'arjun.sharma.qc@gmail.com',     @bcrypt_pw, '9820100005', 'PLAYER', 'INTERMEDIATE', 1),
('Priya Menon',     'priya.menon.qc@gmail.com',      @bcrypt_pw, '9820100006', 'PLAYER', 'BEGINNER',     1),
('Rohan Kulkarni',  'rohan.kulkarni.qc@gmail.com',   @bcrypt_pw, '9820100007', 'PLAYER', 'ADVANCED',     1),
('Ananya Rao',      'ananya.rao.qc@gmail.com',       @bcrypt_pw, '9820100008', 'PLAYER', 'INTERMEDIATE', 1),
('Kabir Mehta',     'kabir.mehta.qc@gmail.com',      @bcrypt_pw, '9820100009', 'PLAYER', 'INTERMEDIATE', 1),
('Nisha Rao',       'nisha.rao.qc@gmail.com',        @bcrypt_pw, '9820100010', 'PLAYER', 'ADVANCED',     1),
('Aditya Shah',     'aditya.shah.qc@gmail.com',      @bcrypt_pw, '9820100011', 'PLAYER', 'BEGINNER',     1),
('Isha Patel',      'isha.patel.qc@gmail.com',       @bcrypt_pw, '9820100012', 'PLAYER', 'ADVANCED',     1);

SET @u_admin  = (SELECT user_id FROM users WHERE email = 'quickcourt.admin@gmail.com');
SET @u_owner1 = (SELECT user_id FROM users WHERE email = 'rajesh.verma.qc@gmail.com');
SET @u_owner2 = (SELECT user_id FROM users WHERE email = 'meera.nair.qc@gmail.com');
SET @u_owner3 = (SELECT user_id FROM users WHERE email = 'karan.malhotra.qc@gmail.com');
SET @u_p1     = (SELECT user_id FROM users WHERE email = 'arjun.sharma.qc@gmail.com');
SET @u_p2     = (SELECT user_id FROM users WHERE email = 'priya.menon.qc@gmail.com');
SET @u_p3     = (SELECT user_id FROM users WHERE email = 'rohan.kulkarni.qc@gmail.com');
SET @u_p4     = (SELECT user_id FROM users WHERE email = 'ananya.rao.qc@gmail.com');
SET @u_p5     = (SELECT user_id FROM users WHERE email = 'kabir.mehta.qc@gmail.com');
SET @u_p6     = (SELECT user_id FROM users WHERE email = 'nisha.rao.qc@gmail.com');
SET @u_p7     = (SELECT user_id FROM users WHERE email = 'aditya.shah.qc@gmail.com');
SET @u_p8     = (SELECT user_id FROM users WHERE email = 'isha.patel.qc@gmail.com');

-- ============================================================================
-- 2. SPORTS
-- ============================================================================
INSERT INTO sports (sport_name, description, active_yn) VALUES
('Badminton',     'Indoor synthetic and wooden badminton courts',    1),
('Football Turf', '5-a-side and 7-a-side artificial grass turf',     1),
('Box Cricket',   'Enclosed rooftop and turf box cricket arenas',    1),
('Table Tennis',  'Indoor TT tables with tournament lighting',       1),
('Pickleball',    'Outdoor and covered acrylic pickleball courts',   1),
('Tennis',        'Floodlit hard and synthetic lawn tennis courts',  1),
('Swimming',      'Temperature-controlled semi-Olympic lap pools',   1),
('Padel',         'Glass-walled panoramic padel tennis courts',      1);

SET @s_badminton  = (SELECT sport_id FROM sports WHERE sport_name = 'Badminton');
SET @s_football   = (SELECT sport_id FROM sports WHERE sport_name = 'Football Turf');
SET @s_cricket    = (SELECT sport_id FROM sports WHERE sport_name = 'Box Cricket');
SET @s_tt         = (SELECT sport_id FROM sports WHERE sport_name = 'Table Tennis');
SET @s_pickleball = (SELECT sport_id FROM sports WHERE sport_name = 'Pickleball');
SET @s_tennis     = (SELECT sport_id FROM sports WHERE sport_name = 'Tennis');
SET @s_swimming   = (SELECT sport_id FROM sports WHERE sport_name = 'Swimming');
SET @s_padel      = (SELECT sport_id FROM sports WHERE sport_name = 'Padel');

-- ============================================================================
-- 3. FACILITIES (Real-world coordinates across Mumbai, Pune & Bengaluru)
--    7 APPROVED, 2 PENDING, 1 REJECTED
-- ============================================================================
INSERT INTO facilities (
    owner_id, facility_name, description, address, city, state, pincode,
    latitude, longitude, contact_phone, approval_status,
    rejection_reason, approved_by, approved_at, active_yn
) VALUES
(@u_owner1, 'Bandra Gymkhana Shuttle Arena',
    'BWF-certified indoor wooden and synthetic badminton courts with shower rooms and pro shop.',
    '14 Pali Hill Road, Bandra West', 'Mumbai', 'Maharashtra', '400050',
    19.0607200, 72.8286400, '9820111201', 'APPROVED', NULL, @u_admin, '2026-10-01 10:00:00', 1),

(@u_owner1, 'Lower Parel Rooftop Turf',
    'FIFA-quality 5-a-side and 7-a-side rooftop football turf with stadium LED floodlights.',
    'Kamala Mills Compound, Lower Parel', 'Mumbai', 'Maharashtra', '400013',
    18.9985600, 72.8266100, '9820111202', 'APPROVED', NULL, @u_admin, '2026-10-08 11:30:00', 1),

(@u_owner2, 'Juhu Baseline Tennis Club',
    'Cushioned acrylic tennis courts near Juhu Tara Road with coaching and ball machine rental.',
    '22 Juhu Tara Road, Juhu', 'Mumbai', 'Maharashtra', '400049',
    19.0988400, 72.8264400, '9820111203', 'APPROVED', NULL, @u_admin, '2026-10-15 09:45:00', 1),

(@u_owner2, 'Powai Pickleball Gardens',
    'Dedicated covered pickleball club with tournament-grade pro cushion flooring.',
    'Hiranandani Gardens, Powai', 'Mumbai', 'Maharashtra', '400076',
    19.1196700, 72.9050800, '9820111204', 'APPROVED', NULL, @u_admin, '2026-10-22 14:20:00', 1),

(@u_owner3, 'Andheri AquaWave Lap Pool',
    'Heated 25m indoor lap swimming pool with ozone filtration and certified lifeguards.',
    'Veera Desai Road, Andheri West', 'Mumbai', 'Maharashtra', '400053',
    19.1363200, 72.8276600, '9820111205', 'APPROVED', NULL, @u_admin, '2026-11-02 12:10:00', 1),

(@u_owner3, 'Worli Seaface Padel Club',
    'Panoramic glass-walled outdoor padel courts overlooking the sea face with cafe lounge.',
    'Dr Annie Besant Road, Worli', 'Mumbai', 'Maharashtra', '400018',
    19.0176100, 72.8152900, '9820111206', 'APPROVED', NULL, @u_admin, '2026-11-12 16:00:00', 1),

(@u_owner1, 'Indiranagar SmashHub Bengaluru',
    'Air-conditioned indoor arena featuring BWF-grade badminton courts and TT tables.',
    '42 100 Feet Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038',
    12.9718915, 77.6411545, '9845111207', 'APPROVED', NULL, @u_admin, '2026-11-20 10:30:00', 1),

(@u_owner2, 'Malad Link Box Cricket',
    'Covered rooftop box cricket pitches with digital scoreboard and live match replay.',
    'Mindspace Link Road, Malad West', 'Mumbai', 'Maharashtra', '400064',
    19.1864100, 72.8351800, '9820111208', 'PENDING', NULL, NULL, NULL, 1),

(@u_owner3, 'Koregaon Park Padel Studio',
    'Boutique 3-court padel and pickleball club in Koregaon Park.',
    'Lane 6, Koregaon Park', 'Pune', 'Maharashtra', '411001',
    18.5362100, 73.8939700, '9765111209', 'PENDING', NULL, NULL, NULL, 1),

(@u_owner2, 'HSR Rooftop Badminton House',
    'Rooftop badminton facility overlooking the tech park.',
    '99 Sector 2, HSR Layout', 'Bengaluru', 'Karnataka', '560102',
    12.9121181, 77.6445548, '9845111210', 'REJECTED',
    'Please upload updated floodlight lux and safety netting photos.', @u_admin, '2026-12-10 10:15:00', 1);

SET @f_bandra = (SELECT facility_id FROM facilities WHERE facility_name = 'Bandra Gymkhana Shuttle Arena');
SET @f_parel  = (SELECT facility_id FROM facilities WHERE facility_name = 'Lower Parel Rooftop Turf');
SET @f_juhu   = (SELECT facility_id FROM facilities WHERE facility_name = 'Juhu Baseline Tennis Club');
SET @f_powai  = (SELECT facility_id FROM facilities WHERE facility_name = 'Powai Pickleball Gardens');
SET @f_aqua   = (SELECT facility_id FROM facilities WHERE facility_name = 'Andheri AquaWave Lap Pool');
SET @f_worli  = (SELECT facility_id FROM facilities WHERE facility_name = 'Worli Seaface Padel Club');
SET @f_blr    = (SELECT facility_id FROM facilities WHERE facility_name = 'Indiranagar SmashHub Bengaluru');
SET @f_malad  = (SELECT facility_id FROM facilities WHERE facility_name = 'Malad Link Box Cricket');
SET @f_pune   = (SELECT facility_id FROM facilities WHERE facility_name = 'Koregaon Park Padel Studio');
SET @f_hsr    = (SELECT facility_id FROM facilities WHERE facility_name = 'HSR Rooftop Badminton House');

-- ============================================================================
-- 4. FACILITY_SPORTS
-- ============================================================================
INSERT INTO facility_sports (facility_id, sport_id, active_yn) VALUES
(@f_bandra, @s_badminton,  1),
(@f_bandra, @s_tt,         1),
(@f_parel,  @s_football,   1),
(@f_parel,  @s_cricket,    1),
(@f_juhu,   @s_tennis,     1),
(@f_powai,  @s_pickleball, 1),
(@f_powai,  @s_badminton,  1),
(@f_aqua,   @s_swimming,   1),
(@f_worli,  @s_padel,      1),
(@f_worli,  @s_pickleball, 1),
(@f_blr,    @s_badminton,  1),
(@f_blr,    @s_tt,         1),
(@f_malad,  @s_cricket,    1),
(@f_pune,   @s_padel,      1),
(@f_pune,   @s_pickleball, 1),
(@f_hsr,    @s_badminton,  1);

-- ============================================================================
-- 5. FACILITY_IMAGES (Your exact Cloudinary URLs)
-- ============================================================================
INSERT INTO facility_images (facility_id, image_url, is_cover, display_order, active_yn) VALUES
(@f_bandra, 'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506330/venue-badminton.jpg',  1, 1, 1),
(@f_bandra, 'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506332/hero-badminton.jpg',   0, 2, 1),
(@f_parel,  'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506328/venue-football.jpg',   1, 1, 1),
(@f_juhu,   'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506336/venue-tennis.jpg',     1, 1, 1),
(@f_powai,  'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506331/venue-pickleball.jpg', 1, 1, 1),
(@f_aqua,   'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506336/venue-swimming.jpg',   1, 1, 1),
(@f_worli,  'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506332/venue-padel.jpg',      1, 1, 1),
(@f_blr,    'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506330/venue-badminton.jpg',  1, 1, 1),
(@f_malad,  'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506328/venue-football.jpg',   1, 1, 1),
(@f_pune,   'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506332/venue-padel.jpg',      1, 1, 1),
(@f_hsr,    'https://res.cloudinary.com/mymnw1d7/image/upload/v1798506330/venue-badminton.jpg',  1, 1, 1);

-- ============================================================================
-- 6. COURTS (varying durations: 30 / 45 / 60 min — owner configured!)
-- ============================================================================
INSERT INTO courts (
    facility_id, court_name, price_per_slot, slot_duration_minutes, opens_at, closes_at, active_yn
) VALUES
(@f_bandra, 'Bandra Synthetic Court 1',  550.00, 60, '06:00:00', '23:00:00', 1),
(@f_bandra, 'Bandra Wooden Court 2',     600.00, 60, '06:00:00', '23:00:00', 1),
(@f_bandra, 'Bandra TT Arena Table 1',   200.00, 30, '07:00:00', '22:00:00', 1),
(@f_parel,  'Lower Parel 5v5 Turf',     1400.00, 60, '06:00:00', '23:00:00', 1),
(@f_parel,  'Box Cricket Pitch 1',      1200.00, 60, '06:00:00', '23:00:00', 1),
(@f_juhu,   'Juhu Centre Court',         750.00, 60, '06:00:00', '22:00:00', 1),
(@f_powai,  'Powai Pickleball Court 1',  500.00, 60, '06:00:00', '22:00:00', 1),
(@f_aqua,   'Heated Lap Lane 1',         350.00, 45, '06:00:00', '21:00:00', 1),
(@f_worli,  'Worli Glass Court 1',      1100.00, 60, '07:00:00', '23:00:00', 1),
(@f_blr,    'Indiranagar Court 1',       500.00, 60, '06:00:00', '22:00:00', 1);

SET @c_b1  = (SELECT court_id FROM courts WHERE facility_id = @f_bandra AND court_name = 'Bandra Synthetic Court 1');
SET @c_b2  = (SELECT court_id FROM courts WHERE facility_id = @f_bandra AND court_name = 'Bandra Wooden Court 2');
SET @c_tt  = (SELECT court_id FROM courts WHERE facility_id = @f_bandra AND court_name = 'Bandra TT Arena Table 1');
SET @c_t5  = (SELECT court_id FROM courts WHERE facility_id = @f_parel  AND court_name = 'Lower Parel 5v5 Turf');
SET @c_bx  = (SELECT court_id FROM courts WHERE facility_id = @f_parel  AND court_name = 'Box Cricket Pitch 1');
SET @c_jh  = (SELECT court_id FROM courts WHERE facility_id = @f_juhu   AND court_name = 'Juhu Centre Court');
SET @c_pk  = (SELECT court_id FROM courts WHERE facility_id = @f_powai  AND court_name = 'Powai Pickleball Court 1');
SET @c_aq  = (SELECT court_id FROM courts WHERE facility_id = @f_aqua   AND court_name = 'Heated Lap Lane 1');
SET @c_wl  = (SELECT court_id FROM courts WHERE facility_id = @f_worli  AND court_name = 'Worli Glass Court 1');
SET @c_bl  = (SELECT court_id FROM courts WHERE facility_id = @f_blr    AND court_name = 'Indiranagar Court 1');

-- ============================================================================
-- 7. COURT_HOURS (Full weekly schedules)
-- ============================================================================
INSERT INTO court_hours (court_id, day_of_week, opens_at, closes_at, is_closed, active_yn)
SELECT c.court_id, d.dow, c.opens_at, c.closes_at,
       CASE WHEN c.court_id = @c_aq AND d.dow = 1 THEN 1 ELSE 0 END, 1
FROM courts c
JOIN (SELECT 1 AS dow UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7) d
WHERE c.court_id IN (@c_b1, @c_t5, @c_jh, @c_pk, @c_aq, @c_wl, @c_bl);

-- ============================================================================
-- 8. COURT_BLOCKS (Upcoming maintenance)
-- ============================================================================
INSERT INTO court_blocks (court_id, start_time, end_time, reason, created_by, active_yn) VALUES
(@c_b1, '2027-01-03 13:00:00', '2027-01-03 15:00:00', 'Synthetic mat deep cleaning', @u_owner1, 1),
(@c_t5, '2027-01-04 12:00:00', '2027-01-04 14:00:00', 'Turf rubber infill top-up',     @u_owner1, 1),
(@c_aq, '2027-01-05 14:00:00', '2027-01-05 16:00:00', 'Ozone filter backwash check',   @u_owner3, 1);

-- ============================================================================
-- 9. BOOKINGS (Spread Sep–Jan for charts & reviews)
-- ============================================================================
INSERT INTO bookings (
    booking_reference, user_id, court_id, start_time, end_time,
    slot_duration_minutes, base_amount, discount_amount, final_amount,
    booking_status, payment_status, cancellation_reason, cancelled_at, created_at, active_yn
) VALUES
('QC-LIVE-20260912-01', @u_p1, @c_b1, '2026-09-12 19:00:00', '2026-09-12 20:00:00', 60,  550.00,   0.00,  550.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-09-11 10:00:00', 1),
('QC-LIVE-20261010-02', @u_p2, @c_t5, '2026-10-10 20:00:00', '2026-10-10 21:00:00', 60, 1400.00, 140.00, 1260.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-10-09 14:30:00', 1),
('QC-LIVE-20261025-03', @u_p3, @c_jh, '2026-10-25 07:00:00', '2026-10-25 08:00:00', 60,  750.00,   0.00,  750.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-10-24 18:15:00', 1),
('QC-LIVE-20261114-04', @u_p4, @c_pk, '2026-11-14 18:00:00', '2026-11-14 19:00:00', 60,  500.00,  50.00,  450.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-11-13 11:20:00', 1),
('QC-LIVE-20261126-05', @u_p5, @c_aq, '2026-11-26 08:00:00', '2026-11-26 08:45:00', 45,  350.00,   0.00,  350.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-11-25 09:00:00', 1),
('QC-LIVE-20261212-06', @u_p6, @c_wl, '2026-12-12 19:00:00', '2026-12-12 20:00:00', 60, 1100.00, 100.00, 1000.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-12-11 16:40:00', 1),
('QC-LIVE-20261221-07', @u_p7, @c_bl, '2026-12-21 18:00:00', '2026-12-21 19:00:00', 60,  500.00,   0.00,  500.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-12-20 12:10:00', 1),
('QC-LIVE-20270102-08', @u_p1, @c_pk, '2027-01-02 19:00:00', '2027-01-02 20:00:00', 60,  500.00,   0.00,  500.00, 'CONFIRMED', 'PAID',     NULL, NULL, '2026-12-30 09:50:00', 1),
('QC-LIVE-20270103-09', @u_p4, @c_wl, '2027-01-03 20:00:00', '2027-01-03 21:00:00', 60, 1100.00, 110.00,  990.00, 'CONFIRMED', 'PAID',     NULL, NULL, '2026-12-30 11:05:00', 1),
('QC-LIVE-20270104-10', @u_p2, @c_bx, '2027-01-04 19:00:00', '2027-01-04 20:00:00', 60, 1200.00,   0.00, 1200.00, 'CANCELLED', 'PENDING',  'Rain delay (70% ref)', '2026-12-30 15:00:00', '2026-12-28 12:00:00', 1);

-- ============================================================================
-- 10. PAYMENTS
-- ============================================================================
INSERT INTO payments (
    booking_id, transaction_reference, payment_type, payment_method,
    amount, payment_status, payment_provider, paid_at, active_yn
) VALUES
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20260912-01'), 'TXN-LIVE-01', 'PAYMENT', 'UPI',   550.00, 'SUCCESS',   'PhonePe',    '2026-09-11 10:02:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261010-02'), 'TXN-LIVE-02', 'PAYMENT', 'CARD', 1260.00, 'SUCCESS',   'Razorpay',   '2026-10-09 14:32:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261025-03'), 'TXN-LIVE-03', 'PAYMENT', 'UPI',   750.00, 'SUCCESS',   'GPay',       '2026-10-24 18:17:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261114-04'), 'TXN-LIVE-04', 'PAYMENT', 'UPI',   450.00, 'SUCCESS',   'Paytm',      '2026-11-13 11:22:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261126-05'), 'TXN-LIVE-05', 'PAYMENT', 'CARD',  350.00, 'SUCCESS',   'Razorpay',   '2026-11-25 09:05:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261212-06'), 'TXN-LIVE-06', 'PAYMENT', 'UPI',  1000.00, 'SUCCESS',   'GPay',       '2026-12-11 16:43:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261221-07'), 'TXN-LIVE-07', 'PAYMENT', 'CASH',  500.00, 'SUCCESS',   'Venue Desk', '2026-12-21 17:55:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20270102-08'), 'TXN-LIVE-08', 'PAYMENT', 'UPI',   500.00, 'SUCCESS',   'GPay',       '2026-12-30 09:52:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20270103-09'), 'TXN-LIVE-09', 'PAYMENT', 'CARD',  990.00, 'SUCCESS',   'Razorpay',   '2026-12-30 11:08:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20270104-10'), 'TXN-LIVE-10', 'PAYMENT', 'UPI',  1200.00, 'SUCCESS',   'PhonePe',    '2026-12-28 12:04:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20270104-10'), 'REF-LIVE-10', 'REFUND',  'UPI',   840.00, 'INITIATED', 'PhonePe',    NULL,                  1);

-- ============================================================================
-- 11. REVIEWS
-- ============================================================================
INSERT INTO reviews (user_id, facility_id, booking_id, rating, review_text, active_yn) VALUES
(@u_p1, @f_bandra, (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20260912-01'), 5, 'Crisp LED lighting and clean wooden courts right in Bandra.', 1),
(@u_p2, @f_parel,  (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261010-02'), 5, 'Amazing rooftop turf vibe in Lower Parel!', 1),
(@u_p3, @f_juhu,   (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261025-03'), 5, 'Morning sea breeze and smooth acrylic bounce near Juhu Beach.', 1),
(@u_p4, @f_powai,  (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261114-04'), 5, 'Great covered pickleball courts and welcoming community.', 1),
(@u_p5, @f_aqua,   (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261126-05'), 4, 'Heated ozone pool is super clean and well-maintained.', 1),
(@u_p6, @f_worli,  (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261212-06'), 5, 'World-class glass padel courts overlooking Worli sea face.', 1),
(@u_p7, @f_blr,    (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20261221-07'), 4, 'Prime Indiranagar location with zero glare on clears.', 1);

-- ============================================================================
-- 12. MATCHES (Upcoming open games)
-- ============================================================================
INSERT INTO matches (
    host_user_id, facility_id, sport_id, title, description,
    start_time, end_time, skill_level, max_players, entry_fee, match_status, active_yn
) VALUES
(@u_p1, @f_bandra, @s_badminton,  'Bandra Evening Badminton Doubles',
    'Friendly best-of-3 doubles rotation. Yonex Mavis 350 shuttles provided.',
    '2027-01-03 19:00:00', '2027-01-03 20:00:00', 'INTERMEDIATE', 4, 600.00,  'OPEN', 1),
(@u_p2, @f_parel,  @s_football,   'Lower Parel 5-a-Side Floodlight Game',
    'Fast-paced turf football match. Bibs and match ball ready.',
    '2027-01-04 20:00:00', '2027-01-04 21:00:00', 'ALL',         10, 1400.00, 'OPEN', 1),
(@u_p4, @f_powai,  @s_pickleball, 'Powai Pickleball Social Mixer',
    'Open dink & rally session for beginners and intermediates.',
    '2027-01-05 18:00:00', '2027-01-05 19:00:00', 'BEGINNER',     6, 600.00,  'OPEN', 1),
(@u_p6, @f_worli,  @s_padel,      'Worli Sunset Padel Doubles',
    'Competitive padel doubles session.',
    '2027-01-06 18:00:00', '2027-01-06 19:00:00', 'ADVANCED',     4, 1100.00, 'OPEN', 1);

SET @m1 = (SELECT match_id FROM matches WHERE title = 'Bandra Evening Badminton Doubles');
SET @m2 = (SELECT match_id FROM matches WHERE title = 'Lower Parel 5-a-Side Floodlight Game');
SET @m3 = (SELECT match_id FROM matches WHERE title = 'Powai Pickleball Social Mixer');
SET @m4 = (SELECT match_id FROM matches WHERE title = 'Worli Sunset Padel Doubles');

-- ============================================================================
-- 13. MATCH_PARTICIPANTS
-- ============================================================================
INSERT INTO match_participants (match_id, user_id, participant_status, active_yn) VALUES
(@m1, @u_p1, 'JOINED', 1),
(@m1, @u_p4, 'JOINED', 1),
(@m2, @u_p2, 'JOINED', 1),
(@m2, @u_p5, 'JOINED', 1),
(@m2, @u_p8, 'JOINED', 1),
(@m3, @u_p4, 'JOINED', 1),
(@m3, @u_p3, 'JOINED', 1),
(@m4, @u_p6, 'JOINED', 1),
(@m4, @u_p7, 'JOINED', 1);

-- ============================================================================
-- 14. ENQUIRIES
-- ============================================================================
INSERT INTO enquiries (
    user_id, facility_id, subject, message, owner_response, enquiry_status, responded_at, active_yn
) VALUES
(@u_p1, @f_bandra, 'Monthly coaching batch timings',
    'Do you offer early morning weekday badminton coaching for adults?',
    NULL, 'OPEN', NULL, 1),
(@u_p2, @f_parel, 'Weekend 7v7 corporate league',
    'Looking to book the turf every Saturday morning for 4 weeks.',
    'We can reserve 7–9 AM Saturdays with a 10% group discount.', 'RESPONDED', '2026-12-29 16:40:00', 1),
(@u_p4, @f_powai, 'Paddle rental fees',
    'Are carbon-fiber paddles included with court booking?',
    'Basic paddles are complimentary; pro carbon paddles are INR 100/session.', 'CLOSED', '2026-12-28 12:15:00', 1);

-- ============================================================================
-- 15. NOTIFICATIONS
-- ============================================================================
INSERT INTO notifications (
    user_id, title, message, notification_type, reference_id, is_read, active_yn
) VALUES
(@u_p1, 'Booking Confirmed',
    'Your booking QC-LIVE-20270102-08 for Powai Pickleball Court 1 is confirmed.',
    'BOOKING', (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20270102-08'), 0, 1),
(@u_p4, 'Booking Confirmed',
    'Your booking QC-LIVE-20270103-09 for Worli Glass Court 1 is confirmed.',
    'BOOKING', (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20270103-09'), 0, 1),
(@u_p2, 'Refund Initiated (70%)',
    'INR 840.00 refund initiated for QC-LIVE-20270104-10. Settlement takes 24–48 hours.',
    'PAYMENT', (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-LIVE-20270104-10'), 0, 1);

-- Verification summary
SELECT 'users' AS tbl, COUNT(*) AS rows_count FROM users
UNION ALL SELECT 'sports', COUNT(*) FROM sports
UNION ALL SELECT 'facilities', COUNT(*) FROM facilities
UNION ALL SELECT 'facility_images', COUNT(*) FROM facility_images
UNION ALL SELECT 'courts', COUNT(*) FROM courts
UNION ALL SELECT 'bookings', COUNT(*) FROM bookings
UNION ALL SELECT 'matches', COUNT(*) FROM matches;
