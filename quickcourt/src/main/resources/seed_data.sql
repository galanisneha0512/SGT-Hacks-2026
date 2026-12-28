-- ============================================================================
-- QuickCourt Rich Seed Data (covers all 15 tables including facility_images)
-- Safe to run on BOTH a fresh database (after schema.sql + facility_images)
-- AND a database that already has your initial sample rows.
--
-- Default login password for all seeded users below: Password@123
-- BCrypt hash generated with cost 10 ($2a$10$...) for Spring Security:
--   $2a$10$fpOjUV6dQuuT9P2sn9Zrz..VB6mk8nkMpXxy5rMGHSjqTQYAm9Af.
-- ============================================================================

USE quickcourt;

SET @bcrypt_pw = '$2a$10$fpOjUV6dQuuT9P2sn9Zrz..VB6mk8nkMpXxy5rMGHSjqTQYAm9Af.';

-- Ensure facility_images exists if not created yet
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
-- 1. USERS (1 Admin, 3 Owners, 8 Players — unique emails & phones)
-- ============================================================================
INSERT IGNORE INTO users (
    full_name, email, password_hash, phone, role, skill_level, active_yn
) VALUES
('Vikram Desai',     'vikram.admin@quickcourt.in',    @bcrypt_pw, '9100000001', 'ADMIN',  NULL,           1),
('Karan Malhotra',   'karan.owner@quickcourt.in',     @bcrypt_pw, '9100000002', 'OWNER',  NULL,           1),
('Sneha Joshi',      'sneha.owner@quickcourt.in',     @bcrypt_pw, '9100000003', 'OWNER',  NULL,           1),
('Devika Kapoor',    'devika.owner@quickcourt.in',    @bcrypt_pw, '9100000004', 'OWNER',  NULL,           1),
('Siddharth Patel',  'siddharth.player@quickcourt.in',@bcrypt_pw, '9100000005', 'PLAYER', 'INTERMEDIATE', 1),
('Nisha Rao',        'nisha.player@quickcourt.in',    @bcrypt_pw, '9100000006', 'PLAYER', 'ADVANCED',     1),
('Kabir Mehta',      'kabir.player@quickcourt.in',    @bcrypt_pw, '9100000007', 'PLAYER', 'BEGINNER',     1),
('Tara Iyer',        'tara.player@quickcourt.in',     @bcrypt_pw, '9100000008', 'PLAYER', 'INTERMEDIATE', 1),
('Aditya Verma',     'aditya.player@quickcourt.in',   @bcrypt_pw, '9100000009', 'PLAYER', 'ADVANCED',     1),
('Ishita Shah',      'ishita.player@quickcourt.in',   @bcrypt_pw, '9100000010', 'PLAYER', 'INTERMEDIATE', 1),
('Nikhil Gupta',     'nikhil.player@quickcourt.in',   @bcrypt_pw, '9100000011', 'PLAYER', 'BEGINNER',     1),
('Riya Chatterjee',  'riya.player@quickcourt.in',     @bcrypt_pw, '9100000012', 'PLAYER', 'ADVANCED',     1);

SET @u_admin  = (SELECT user_id FROM users WHERE email = 'vikram.admin@quickcourt.in');
SET @u_owner1 = (SELECT user_id FROM users WHERE email = 'karan.owner@quickcourt.in');
SET @u_owner2 = (SELECT user_id FROM users WHERE email = 'sneha.owner@quickcourt.in');
SET @u_owner3 = (SELECT user_id FROM users WHERE email = 'devika.owner@quickcourt.in');
SET @u_p1     = (SELECT user_id FROM users WHERE email = 'siddharth.player@quickcourt.in');
SET @u_p2     = (SELECT user_id FROM users WHERE email = 'nisha.player@quickcourt.in');
SET @u_p3     = (SELECT user_id FROM users WHERE email = 'kabir.player@quickcourt.in');
SET @u_p4     = (SELECT user_id FROM users WHERE email = 'tara.player@quickcourt.in');
SET @u_p5     = (SELECT user_id FROM users WHERE email = 'aditya.player@quickcourt.in');
SET @u_p6     = (SELECT user_id FROM users WHERE email = 'ishita.player@quickcourt.in');
SET @u_p7     = (SELECT user_id FROM users WHERE email = 'nikhil.player@quickcourt.in');
SET @u_p8     = (SELECT user_id FROM users WHERE email = 'riya.player@quickcourt.in');

-- ============================================================================
-- 2. SPORTS (10 sports covering full UI catalog)
-- ============================================================================
INSERT IGNORE INTO sports (sport_name, description, active_yn) VALUES
('Badminton',     'Indoor synthetic and wooden badminton courts',       1),
('Football Turf', '5-a-side and 7-a-side artificial grass turf',        1),
('Box Cricket',   'Enclosed rooftop and turf box cricket arenas',       1),
('Table Tennis',  'Indoor TT tables with tournament lighting',          1),
('Pickleball',    'Outdoor and covered acrylic pickleball courts',      1),
('Tennis',        'Floodlit hard and synthetic lawn tennis courts',     1),
('Swimming',      'Temperature-controlled semi-Olympic lap pools',      1),
('Padel',         'Glass-walled panoramic padel tennis courts',         1),
('Basketball',    'Indoor maple hardwood and outdoor half-courts',      1),
('Squash',        'Air-conditioned glass-back squash courts',           1);

SET @s_badminton  = (SELECT sport_id FROM sports WHERE sport_name = 'Badminton');
SET @s_football   = (SELECT sport_id FROM sports WHERE sport_name = 'Football Turf');
SET @s_cricket    = (SELECT sport_id FROM sports WHERE sport_name = 'Box Cricket');
SET @s_tt         = (SELECT sport_id FROM sports WHERE sport_name = 'Table Tennis');
SET @s_pickleball = (SELECT sport_id FROM sports WHERE sport_name = 'Pickleball');
SET @s_tennis     = (SELECT sport_id FROM sports WHERE sport_name = 'Tennis');
SET @s_swimming   = (SELECT sport_id FROM sports WHERE sport_name = 'Swimming');
SET @s_padel      = (SELECT sport_id FROM sports WHERE sport_name = 'Padel');
SET @s_basketball = (SELECT sport_id FROM sports WHERE sport_name = 'Basketball');
SET @s_squash     = (SELECT sport_id FROM sports WHERE sport_name = 'Squash');

-- ============================================================================
-- 3. FACILITIES (10 venues: 7 APPROVED, 2 PENDING, 1 DRAFT)
-- ============================================================================
INSERT INTO facilities (
    owner_id, facility_name, description, address, city, state, pincode,
    latitude, longitude, contact_phone, approval_status,
    rejection_reason, approved_by, approved_at, active_yn
)
SELECT * FROM (
    SELECT @u_owner1 AS oid, 'The Green Court Bandra' AS fname,
           'BWF-grade indoor wooden and synthetic badminton courts with shower rooms and pro shop.' AS descr,
           '14 Pali Hill Road, Bandra West' AS addr, 'Mumbai' AS city, 'Maharashtra' AS st, '400050' AS pin,
           19.0607200 AS lat, 72.8286400 AS lng, '9820111201' AS phone, 'APPROVED' AS status,
           NULL AS reason, @u_admin AS app_by, '2026-07-05 10:00:00' AS app_at, 1 AS act
    UNION ALL SELECT @u_owner1, 'Kickoff Turf Lower Parel',
           'FIFA-quality 5-a-side and 7-a-side rooftop football turf with LED stadium floodlights.',
           'Kamala Mills Compound, Lower Parel', 'Mumbai', 'Maharashtra', '400013',
           18.9985600, 72.8266100, '9820111202', 'APPROVED', NULL, @u_admin, '2026-07-12 11:30:00', 1
    UNION ALL SELECT @u_owner2, 'Baseline Tennis Club Juhu',
           'Four cushioned acrylic tennis courts near Juhu Beach with coaching and ball machine rental.',
           '22 Juhu Tara Road, Juhu', 'Mumbai', 'Maharashtra', '400049',
           19.0988400, 72.8264400, '9820111203', 'APPROVED', NULL, @u_admin, '2026-08-01 09:45:00', 1
    UNION ALL SELECT @u_owner2, 'DinkYard Pickleball Powai',
           'Dedicated 6-court covered pickleball club with tournament-grade pro cushion flooring.',
           'Hiranandani Gardens, Powai', 'Mumbai', 'Maharashtra', '400076',
           19.1196700, 72.9050800, '9820111204', 'APPROVED', NULL, @u_admin, '2026-08-18 14:20:00', 1
    UNION ALL SELECT @u_owner3, 'AquaWave Lap Pool Andheri',
           'Heated 25m indoor lap swimming pool with ozone filtration and certified lifeguards.',
           'Veera Desai Road, Andheri West', 'Mumbai', 'Maharashtra', '400053',
           19.1363200, 72.8276600, '9820111205', 'APPROVED', NULL, @u_admin, '2026-09-02 12:10:00', 1
    UNION ALL SELECT @u_owner3, 'Casa Padel Worli',
           'Panoramic glass-walled outdoor padel courts overlooking the sea face with cafe lounge.',
           'Dr Annie Besant Road, Worli', 'Mumbai', 'Maharashtra', '400018',
           19.0176100, 72.8152900, '9820111206', 'APPROVED', NULL, @u_admin, '2026-09-15 16:00:00', 1
    UNION ALL SELECT @u_owner1, 'SmashPoint Arena Thane',
           'Multi-sport indoor hub featuring badminton, squash, basketball and table tennis.',
           'Ghodbunder Road, Thane West', 'Thane', 'Maharashtra', '400607',
           19.2546500, 72.9765400, '9820111207', 'APPROVED', NULL, @u_admin, '2026-10-03 10:30:00', 1
    UNION ALL SELECT @u_owner2, 'Pavilion Box Cricket Malad',
           'Covered rooftop box cricket pitches with digital scoreboard and live match replay.',
           'Mindspace Link Road, Malad West', 'Mumbai', 'Maharashtra', '400064',
           19.1864100, 72.8351800, '9820111208', 'PENDING', NULL, NULL, NULL, 1
    UNION ALL SELECT @u_owner3, 'Deccan Padel Studio Pune',
           'Boutique 3-court padel and pickleball club in Koregaon Park.',
           'Lane 6, Koregaon Park', 'Pune', 'Maharashtra', '411001',
           18.5362100, 73.8939700, '9820111209', 'PENDING', NULL, NULL, NULL, 1
    UNION ALL SELECT @u_owner1, 'Harbour Hoops Colaba',
           'Indoor hardwood half-court basketball facility currently finalizing lighting checks.',
           'Cuffe Parade, Colaba', 'Mumbai', 'Maharashtra', '400005',
           18.9136800, 72.8211200, '9820111210', 'DRAFT', NULL, NULL, NULL, 1
) AS new_fac
WHERE NOT EXISTS (
    SELECT 1 FROM facilities f WHERE f.facility_name = new_fac.fname
);

SET @f_green    = (SELECT facility_id FROM facilities WHERE facility_name = 'The Green Court Bandra');
SET @f_kickoff  = (SELECT facility_id FROM facilities WHERE facility_name = 'Kickoff Turf Lower Parel');
SET @f_tennis   = (SELECT facility_id FROM facilities WHERE facility_name = 'Baseline Tennis Club Juhu');
SET @f_pickle   = (SELECT facility_id FROM facilities WHERE facility_name = 'DinkYard Pickleball Powai');
SET @f_aqua     = (SELECT facility_id FROM facilities WHERE facility_name = 'AquaWave Lap Pool Andheri');
SET @f_padel    = (SELECT facility_id FROM facilities WHERE facility_name = 'Casa Padel Worli');
SET @f_smash    = (SELECT facility_id FROM facilities WHERE facility_name = 'SmashPoint Arena Thane');
SET @f_box      = (SELECT facility_id FROM facilities WHERE facility_name = 'Pavilion Box Cricket Malad');
SET @f_deccan   = (SELECT facility_id FROM facilities WHERE facility_name = 'Deccan Padel Studio Pune');
SET @f_hoops    = (SELECT facility_id FROM facilities WHERE facility_name = 'Harbour Hoops Colaba');

-- ============================================================================
-- 4. FACILITY_SPORTS
-- ============================================================================
INSERT IGNORE INTO facility_sports (facility_id, sport_id, active_yn) VALUES
(@f_green,   @s_badminton,  1),
(@f_green,   @s_tt,         1),
(@f_kickoff, @s_football,   1),
(@f_kickoff, @s_cricket,    1),
(@f_tennis,  @s_tennis,     1),
(@f_pickle,  @s_pickleball, 1),
(@f_pickle,  @s_badminton,  1),
(@f_aqua,    @s_swimming,   1),
(@f_padel,   @s_padel,      1),
(@f_padel,   @s_pickleball, 1),
(@f_smash,   @s_badminton,  1),
(@f_smash,   @s_basketball, 1),
(@f_smash,   @s_squash,     1),
(@f_smash,   @s_tt,         1),
(@f_box,     @s_cricket,    1),
(@f_deccan,  @s_padel,      1),
(@f_deccan,  @s_pickleball, 1),
(@f_hoops,   @s_basketball, 1);

-- ============================================================================
-- 5. FACILITY_IMAGES (uses real images inside quickcourt-frontend/public/images/)
-- ============================================================================
INSERT INTO facility_images (facility_id, image_url, is_cover, display_order, active_yn)
SELECT * FROM (
    SELECT @f_green AS fid, '/images/venue-badminton.jpg' AS url, 1 AS cov, 1 AS ord, 1 AS act
    UNION ALL SELECT @f_green,   '/images/hero-badminton.jpg',   0, 2, 1
    UNION ALL SELECT @f_kickoff, '/images/venue-football.jpg',   1, 1, 1
    UNION ALL SELECT @f_tennis,  '/images/venue-tennis.jpg',     1, 1, 1
    UNION ALL SELECT @f_pickle,  '/images/venue-pickleball.jpg', 1, 1, 1
    UNION ALL SELECT @f_aqua,    '/images/venue-swimming.jpg',   1, 1, 1
    UNION ALL SELECT @f_padel,   '/images/venue-padel.jpg',      1, 1, 1
    UNION ALL SELECT @f_smash,   '/images/venue-badminton.jpg',  1, 1, 1
    UNION ALL SELECT @f_box,     '/images/venue-football.jpg',   1, 1, 1
    UNION ALL SELECT @f_deccan,  '/images/venue-padel.jpg',      1, 1, 1
    UNION ALL SELECT @f_hoops,   '/images/venue-badminton.jpg',  1, 1, 1
) AS new_img
WHERE NOT EXISTS (
    SELECT 1 FROM facility_images fi WHERE fi.facility_id = new_img.fid AND fi.image_url = new_img.url
);

-- ============================================================================
-- 6. COURTS (16 courts across facilities)
-- ============================================================================
INSERT INTO courts (
    facility_id, court_name, price_per_slot, slot_duration_minutes, opens_at, closes_at, active_yn
)
SELECT * FROM (
    SELECT @f_green AS fid, 'Bandra Synthetic Court 1' AS cname, 550.00 AS price, 60 AS dur, '06:00:00' AS op, '23:00:00' AS cl, 1 AS act
    UNION ALL SELECT @f_green,   'Bandra Wooden Court 2',   600.00, 60, '06:00:00', '23:00:00', 1
    UNION ALL SELECT @f_green,   'Bandra TT Arena Table 1', 300.00, 60, '07:00:00', '22:00:00', 1
    UNION ALL SELECT @f_kickoff, 'Lower Parel 5v5 Turf',   1400.00, 60, '06:00:00', '23:00:00', 1
    UNION ALL SELECT @f_kickoff, 'Lower Parel 7v7 Turf',   1800.00, 60, '06:00:00', '23:00:00', 1
    UNION ALL SELECT @f_kickoff, 'Box Cricket Zone 1',     1200.00, 60, '06:00:00', '23:00:00', 1
    UNION ALL SELECT @f_tennis,  'Juhu Centre Court',       750.00, 60, '06:00:00', '22:00:00', 1
    UNION ALL SELECT @f_tennis,  'Juhu Practice Court 2',   650.00, 60, '06:00:00', '22:00:00', 1
    UNION ALL SELECT @f_pickle,  'Powai Pickleball Court 1',500.00, 60, '06:00:00', '22:00:00', 1
    UNION ALL SELECT @f_pickle,  'Powai Pickleball Court 2',500.00, 60, '06:00:00', '22:00:00', 1
    UNION ALL SELECT @f_aqua,    'Heated Lap Lane 1',       450.00, 60, '06:00:00', '21:00:00', 1
    UNION ALL SELECT @f_aqua,    'Heated Lap Lane 2',       450.00, 60, '06:00:00', '21:00:00', 1
    UNION ALL SELECT @f_padel,   'Worli Glass Court 1',    1100.00, 60, '07:00:00', '23:00:00', 1
    UNION ALL SELECT @f_padel,   'Worli Glass Court 2',    1100.00, 60, '07:00:00', '23:00:00', 1
    UNION ALL SELECT @f_smash,   'Thane Badminton Court A', 400.00, 60, '06:00:00', '22:00:00', 1
    UNION ALL SELECT @f_smash,   'Thane Squash Court 1',    450.00, 60, '07:00:00', '22:00:00', 1
) AS new_c
WHERE NOT EXISTS (
    SELECT 1 FROM courts c WHERE c.facility_id = new_c.fid AND c.court_name = new_c.cname
);

SET @c_g1   = (SELECT court_id FROM courts WHERE facility_id = @f_green   AND court_name = 'Bandra Synthetic Court 1');
SET @c_g2   = (SELECT court_id FROM courts WHERE facility_id = @f_green   AND court_name = 'Bandra Wooden Court 2');
SET @c_gtt  = (SELECT court_id FROM courts WHERE facility_id = @f_green   AND court_name = 'Bandra TT Arena Table 1');
SET @c_k5   = (SELECT court_id FROM courts WHERE facility_id = @f_kickoff AND court_name = 'Lower Parel 5v5 Turf');
SET @c_k7   = (SELECT court_id FROM courts WHERE facility_id = @f_kickoff AND court_name = 'Lower Parel 7v7 Turf');
SET @c_kbox = (SELECT court_id FROM courts WHERE facility_id = @f_kickoff AND court_name = 'Box Cricket Zone 1');
SET @c_t1   = (SELECT court_id FROM courts WHERE facility_id = @f_tennis  AND court_name = 'Juhu Centre Court');
SET @c_pk1  = (SELECT court_id FROM courts WHERE facility_id = @f_pickle  AND court_name = 'Powai Pickleball Court 1');
SET @c_aq1  = (SELECT court_id FROM courts WHERE facility_id = @f_aqua    AND court_name = 'Heated Lap Lane 1');
SET @c_pd1  = (SELECT court_id FROM courts WHERE facility_id = @f_padel   AND court_name = 'Worli Glass Court 1');
SET @c_sm1  = (SELECT court_id FROM courts WHERE facility_id = @f_smash   AND court_name = 'Thane Badminton Court A');
SET @c_smsq = (SELECT court_id FROM courts WHERE facility_id = @f_smash   AND court_name = 'Thane Squash Court 1');

-- ============================================================================
-- 7. COURT_HOURS (Full 7-day schedules for main courts)
-- ============================================================================
INSERT IGNORE INTO court_hours (court_id, day_of_week, opens_at, closes_at, is_closed, active_yn)
SELECT c.court_id, d.dow, c.opens_at, c.closes_at,
       CASE WHEN c.court_id = @c_aq1 AND d.dow = 1 THEN 1 ELSE 0 END, 1
FROM courts c
JOIN (SELECT 1 AS dow UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7) d
WHERE c.court_id IN (@c_g1, @c_g2, @c_k5, @c_t1, @c_pk1, @c_aq1, @c_pd1, @c_sm1);

-- ============================================================================
-- 8. COURT_BLOCKS (Upcoming maintenance windows)
-- ============================================================================
INSERT INTO court_blocks (court_id, start_time, end_time, reason, created_by, active_yn)
SELECT * FROM (
    SELECT @c_g1 AS cid, '2026-12-30 13:00:00' AS st, '2026-12-30 15:00:00' AS et, 'Wood floor resurfacing polish' AS rsn, @u_owner1 AS by_id, 1 AS act
    UNION ALL SELECT @c_k5,  '2026-12-31 11:00:00', '2026-12-31 13:00:00', 'Turf rubber infill top-up', @u_owner1, 1
    UNION ALL SELECT @c_aq1, '2027-01-02 14:00:00', '2027-01-02 16:00:00', 'Ozone filter backwash check', @u_owner3, 1
) AS new_blk
WHERE NOT EXISTS (
    SELECT 1 FROM court_blocks cb WHERE cb.court_id = new_blk.cid AND cb.start_time = new_blk.st
);

-- ============================================================================
-- 9. BOOKINGS (14 bookings spanning Jul–Dec 2026 for rich 6-month analytics)
-- ============================================================================
INSERT IGNORE INTO bookings (
    booking_reference, user_id, court_id, start_time, end_time,
    slot_duration_minutes, base_amount, discount_amount, final_amount,
    booking_status, payment_status, cancellation_reason, cancelled_at, created_at, active_yn
) VALUES
-- Past COMPLETED bookings (power reviews + 6-month trend)
('QC-SEED-20260715-01', @u_p1, @c_g1,   '2026-07-15 19:00:00', '2026-07-15 20:00:00', 60,  550.00,   0.00,  550.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-07-14 10:00:00', 1),
('QC-SEED-20260810-02', @u_p2, @c_k5,   '2026-08-10 20:00:00', '2026-08-10 21:00:00', 60, 1400.00, 140.00, 1260.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-08-09 14:30:00', 1),
('QC-SEED-20260904-03', @u_p3, @c_t1,   '2026-09-04 07:00:00', '2026-09-04 08:00:00', 60,  750.00,   0.00,  750.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-09-03 18:15:00', 1),
('QC-SEED-20260922-04', @u_p4, @c_pk1,  '2026-09-22 18:00:00', '2026-09-22 19:00:00', 60,  500.00,  50.00,  450.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-09-21 11:20:00', 1),
('QC-SEED-20261011-05', @u_p5, @c_aq1,  '2026-10-11 08:00:00', '2026-10-11 09:00:00', 60,  450.00,   0.00,  450.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-10-10 09:00:00', 1),
('QC-SEED-20261108-06', @u_p6, @c_pd1,  '2026-11-08 19:00:00', '2026-11-08 20:00:00', 60, 1100.00, 100.00, 1000.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-11-07 16:40:00', 1),
('QC-SEED-20261124-07', @u_p7, @c_sm1,  '2026-11-24 18:00:00', '2026-11-24 19:00:00', 60,  400.00,   0.00,  400.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-11-23 12:10:00', 1),
('QC-SEED-20261214-08', @u_p8, @c_g2,   '2026-12-14 20:00:00', '2026-12-14 21:00:00', 60,  600.00,   0.00,  600.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-12-13 15:00:00', 1),
('QC-SEED-20261219-09', @u_p2, @c_k7,   '2026-12-19 19:00:00', '2026-12-19 20:00:00', 60, 1800.00, 180.00, 1620.00, 'COMPLETED', 'PAID',     NULL, NULL, '2026-12-18 10:25:00', 1),

-- Upcoming CONFIRMED bookings
('QC-SEED-20261229-10', @u_p1, @c_pk1,  '2026-12-29 19:00:00', '2026-12-29 20:00:00', 60,  500.00,   0.00,  500.00, 'CONFIRMED', 'PAID',     NULL, NULL, '2026-12-27 08:50:00', 1),
('QC-SEED-20261230-11', @u_p4, @c_pd1,  '2026-12-30 20:00:00', '2026-12-30 21:00:00', 60, 1100.00, 110.00,  990.00, 'CONFIRMED', 'PAID',     NULL, NULL, '2026-12-28 11:05:00', 1),

-- Pending payment booking
('QC-SEED-20261231-12', @u_p3, @c_t1,   '2026-12-31 08:00:00', '2026-12-31 09:00:00', 60,  750.00,   0.00,  750.00, 'PENDING',   'UNPAID',   NULL, NULL, '2026-12-28 21:00:00', 1),

-- Cancelled bookings: 1 settled refund + 1 pending async refund (shows in pendingRefunds KPI)
('QC-SEED-20261221-13', @u_p5, @c_kbox, '2026-12-21 19:00:00', '2026-12-21 20:00:00', 60, 1200.00,   0.00, 1200.00, 'CANCELLED', 'REFUNDED', 'Heavy rain forecast',      '2026-12-19 15:00:00', '2026-12-18 12:00:00', 1),
('QC-SEED-20261230-14', @u_p6, @c_smsq, '2026-12-30 18:00:00', '2026-12-30 19:00:00', 60,  450.00,   0.00,  450.00, 'CANCELLED', 'PENDING',  'Schedule conflict (70% ref)','2026-12-28 18:30:00', '2026-12-26 17:00:00', 1);

-- ============================================================================
-- 10. PAYMENTS (SUCCESS, INITIATED, FAILED, settled REFUND, pending REFUND)
-- ============================================================================
INSERT IGNORE INTO payments (
    booking_id, transaction_reference, payment_type, payment_method,
    amount, payment_status, payment_provider, paid_at, active_yn
) VALUES
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20260715-01'), 'TXN-SEED-01', 'PAYMENT', 'UPI',   550.00, 'SUCCESS',   'PhonePe',    '2026-07-14 10:02:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20260810-02'), 'TXN-SEED-02', 'PAYMENT', 'CARD', 1260.00, 'SUCCESS',   'Razorpay',   '2026-08-09 14:32:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20260904-03'), 'TXN-SEED-03', 'PAYMENT', 'UPI',   750.00, 'SUCCESS',   'GPay',       '2026-09-03 18:17:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20260922-04'), 'TXN-SEED-04', 'PAYMENT', 'UPI',   450.00, 'SUCCESS',   'Paytm',      '2026-09-21 11:22:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261011-05'), 'TXN-SEED-05', 'PAYMENT', 'CARD',  450.00, 'SUCCESS',   'Razorpay',   '2026-10-10 09:05:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261108-06'), 'TXN-SEED-06', 'PAYMENT', 'UPI',  1000.00, 'SUCCESS',   'GPay',       '2026-11-07 16:43:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261124-07'), 'TXN-SEED-07', 'PAYMENT', 'CASH',  400.00, 'SUCCESS',   'Venue Desk', '2026-11-24 17:55:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261214-08'), 'TXN-SEED-08', 'PAYMENT', 'UPI',   600.00, 'SUCCESS',   'PhonePe',    '2026-12-13 15:02:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261219-09'), 'TXN-SEED-09', 'PAYMENT', 'CARD', 1620.00, 'SUCCESS',   'Razorpay',   '2026-12-18 10:28:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261229-10'), 'TXN-SEED-10', 'PAYMENT', 'UPI',   500.00, 'SUCCESS',   'GPay',       '2026-12-27 08:52:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261230-11'), 'TXN-SEED-11', 'PAYMENT', 'CARD',  990.00, 'SUCCESS',   'Razorpay',   '2026-12-28 11:08:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261231-12'), 'TXN-SEED-12F','PAYMENT', 'UPI',   750.00, 'FAILED',    'PhonePe',    NULL,                  1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261221-13'), 'TXN-SEED-13', 'PAYMENT', 'CARD', 1200.00, 'SUCCESS',   'Razorpay',   '2026-12-18 12:04:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261221-13'), 'REF-SEED-13', 'REFUND',  'CARD', 1200.00, 'REFUNDED',  'Razorpay',   '2026-12-20 11:00:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261230-14'), 'TXN-SEED-14', 'PAYMENT', 'UPI',   450.00, 'SUCCESS',   'GPay',       '2026-12-26 17:03:00', 1),
((SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261230-14'), 'REF-SEED-14', 'REFUND',  'UPI',   315.00, 'INITIATED', 'GPay',       NULL,                  1);

-- ============================================================================
-- 11. REVIEWS (One per completed booking — powers star ratings & review pages)
-- ============================================================================
INSERT IGNORE INTO reviews (user_id, facility_id, booking_id, rating, review_text, active_yn) VALUES
(@u_p1, @f_green,   (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20260715-01'), 5, 'Best wooden courts in Bandra. Clean locker rooms and crisp LED lighting.', 1),
(@u_p8, @f_green,   (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261214-08'), 5, 'Zero glare on overhead clears and easy parking right outside Pali Hill.', 1),
(@u_p2, @f_kickoff, (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20260810-02'), 5, 'Amazing rooftop turf vibe in Lower Parel. Floodlights are super bright!', 1),
(@u_p2, @f_kickoff, (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261219-09'), 4, 'Top-notch 7v7 turf quality. Book early for 7–9 PM weekday slots.', 1),
(@u_p3, @f_tennis,  (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20260904-03'), 5, 'Morning sea breeze and smooth acrylic bounce. Loved every set.', 1),
(@u_p4, @f_pickle,  (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20260922-04'), 5, 'Super friendly Powai pickleball community. Great paddles available to rent.', 1),
(@u_p5, @f_aqua,    (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261011-05'), 4, 'Water temperature is spot-on and ozone pool feels fresh without harsh chlorine.', 1),
(@u_p6, @f_padel,   (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261108-06'), 5, 'World-class panoramic glass padel courts! Cafe coffee afterwards is a bonus.', 1),
(@u_p7, @f_smash,   (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261124-07'), 4, 'Great value indoor courts in Thane with ample seating for friends.', 1);

-- ============================================================================
-- 12. MATCHES (5 community matches: OPEN, FULL, COMPLETED)
-- ============================================================================
INSERT INTO matches (
    host_user_id, facility_id, sport_id, title, description,
    start_time, end_time, skill_level, max_players, entry_fee, match_status, active_yn
)
SELECT * FROM (
    SELECT @u_p1 AS hid, @f_green AS fid, @s_badminton AS sid, 'Bandra Evening Badminton Doubles' AS title,
           'Friendly best-of-3 doubles rotation. Yonex Mavis 350 shuttles provided.' AS descr,
           '2026-12-30 19:00:00' AS st, '2026-12-30 20:00:00' AS et, 'INTERMEDIATE' AS sk, 4 AS mp, 600.00 AS fee, 'OPEN' AS status, 1 AS act
    UNION ALL SELECT @u_p2, @f_kickoff, @s_football, 'Lower Parel 5-a-Side Floodlight Game',
           'Fast-paced turf football match. Bibs and match ball ready.',
           '2026-12-31 20:00:00', '2026-12-31 21:00:00', 'ALL', 10, 1400.00, 'OPEN', 1
    UNION ALL SELECT @u_p4, @f_pickle, @s_pickleball, 'Powai Pickleball Social Mixer',
           'Open dink & rally session for beginners and intermediates.',
           '2027-01-02 18:00:00', '2027-01-02 19:00:00', 'BEGINNER', 6, 600.00, 'OPEN', 1
    UNION ALL SELECT @u_p6, @f_padel, @s_padel, 'Worli Sunset Padel Doubles',
           'Competitive intermediate/advanced padel doubles match.',
           '2027-01-03 17:00:00', '2027-01-03 18:00:00', 'ADVANCED', 4, 1100.00, 'FULL', 1
    UNION ALL SELECT @u_p3, @f_tennis, @s_tennis, 'Juhu Sunday Morning Singles',
           'Friendly 2-set clay/acrylic tennis match.',
           '2026-12-20 07:00:00', '2026-12-20 08:00:00', 'INTERMEDIATE', 2, 750.00, 'COMPLETED', 1
) AS new_m
WHERE NOT EXISTS (
    SELECT 1 FROM matches m WHERE m.title = new_m.title
);

SET @m1 = (SELECT match_id FROM matches WHERE title = 'Bandra Evening Badminton Doubles');
SET @m2 = (SELECT match_id FROM matches WHERE title = 'Lower Parel 5-a-Side Floodlight Game');
SET @m3 = (SELECT match_id FROM matches WHERE title = 'Powai Pickleball Social Mixer');
SET @m4 = (SELECT match_id FROM matches WHERE title = 'Worli Sunset Padel Doubles');
SET @m5 = (SELECT match_id FROM matches WHERE title = 'Juhu Sunday Morning Singles');

-- ============================================================================
-- 13. MATCH_PARTICIPANTS
-- ============================================================================
INSERT IGNORE INTO match_participants (match_id, user_id, participant_status, active_yn) VALUES
(@m1, @u_p1, 'JOINED',    1),
(@m1, @u_p4, 'JOINED',    1),
(@m2, @u_p2, 'JOINED',    1),
(@m2, @u_p5, 'JOINED',    1),
(@m2, @u_p7, 'JOINED',    1),
(@m2, @u_p8, 'JOINED',    1),
(@m3, @u_p4, 'JOINED',    1),
(@m3, @u_p3, 'JOINED',    1),
(@m3, @u_p7, 'CANCELLED', 1),
(@m4, @u_p6, 'JOINED',    1),
(@m4, @u_p2, 'JOINED',    1),
(@m4, @u_p5, 'JOINED',    1),
(@m4, @u_p8, 'JOINED',    1),
(@m5, @u_p3, 'JOINED',    1),
(@m5, @u_p1, 'JOINED',    1);

-- ============================================================================
-- 14. ENQUIRIES (OPEN, RESPONDED, CLOSED)
-- ============================================================================
INSERT INTO enquiries (
    user_id, facility_id, subject, message, owner_response, enquiry_status, responded_at, active_yn
)
SELECT * FROM (
    SELECT @u_p1 AS uid, @f_green AS fid, 'Monthly coaching batch timings' AS subj,
           'Do you offer early morning weekday badminton coaching for adults?' AS msg,
           NULL AS resp, 'OPEN' AS status, NULL AS rat, 1 AS act
    UNION ALL SELECT @u_p2, @f_kickoff, 'Weekend 7v7 corporate league',
           'Looking to book Turf 7v7 every Saturday morning in January for 4 weeks.',
           'We can reserve 7–9 AM Saturdays with a 10% block discount. Please call to confirm.',
           'RESPONDED', '2026-12-27 16:40:00', 1
    UNION ALL SELECT @u_p4, @f_pickle, 'Paddle rental fees',
           'Are carbon-fiber pickleball paddles included in the court booking fee?',
           'Basic paddles are complimentary; pro carbon paddles are ₹100 per session.',
           'CLOSED', '2026-12-25 12:15:00', 1
    UNION ALL SELECT @u_p5, @f_aqua, 'Swimming cap policy',
           'Is a silicone cap mandatory for lap lane bookings?',
           NULL, 'OPEN', NULL, 1
) AS new_e
WHERE NOT EXISTS (
    SELECT 1 FROM enquiries e WHERE e.user_id = new_e.uid AND e.subject = new_e.subj
);

-- ============================================================================
-- 15. NOTIFICATIONS
-- ============================================================================
INSERT INTO notifications (
    user_id, title, message, notification_type, reference_id, is_read, active_yn
)
SELECT * FROM (
    SELECT @u_p1 AS uid, 'Booking Confirmed' AS title,
           'Your booking QC-SEED-20261229-10 for Powai Pickleball Court 1 is confirmed.' AS msg,
           'BOOKING' AS ntype, (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261229-10') AS ref_id, 0 AS rd, 1 AS act
    UNION ALL SELECT @u_p4, 'Booking Confirmed',
           'Your booking QC-SEED-20261230-11 for Worli Glass Court 1 is confirmed.',
           'BOOKING', (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261230-11'), 0, 1
    UNION ALL SELECT @u_p6, 'Refund Initiated (70%)',
           'INR 315.00 refund initiated for QC-SEED-20261230-14. Settlement takes 24–48 hours.',
           'PAYMENT', (SELECT booking_id FROM bookings WHERE booking_reference = 'QC-SEED-20261230-14'), 0, 1
    UNION ALL SELECT @u_p2, 'New Player Joined Your Match',
           'Riya Chatterjee joined Lower Parel 5-a-Side Floodlight Game.',
           'MATCH', @m2, 0, 1
    UNION ALL SELECT @u_owner2, 'New Player Enquiry',
           'You have a pending enquiry on Pavilion Box Cricket Malad.',
           'SYSTEM', @f_box, 0, 1
    UNION ALL SELECT @u_p1, 'Welcome to QuickCourt',
           'Use promo code PLAY10 for 10% off your next Mumbai court booking!',
           'SYSTEM', NULL, 1, 1
) AS new_n
WHERE NOT EXISTS (
    SELECT 1 FROM notifications n WHERE n.user_id = new_n.uid AND n.title = new_n.title AND n.message = new_n.msg
);

-- Quick verification counts
SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'sports', COUNT(*) FROM sports
UNION ALL SELECT 'facilities', COUNT(*) FROM facilities
UNION ALL SELECT 'facility_sports', COUNT(*) FROM facility_sports
UNION ALL SELECT 'facility_images', COUNT(*) FROM facility_images
UNION ALL SELECT 'courts', COUNT(*) FROM courts
UNION ALL SELECT 'court_hours', COUNT(*) FROM court_hours
UNION ALL SELECT 'court_blocks', COUNT(*) FROM court_blocks
UNION ALL SELECT 'bookings', COUNT(*) FROM bookings
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'matches', COUNT(*) FROM matches
UNION ALL SELECT 'match_participants', COUNT(*) FROM match_participants
UNION ALL SELECT 'enquiries', COUNT(*) FROM enquiries
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications;
