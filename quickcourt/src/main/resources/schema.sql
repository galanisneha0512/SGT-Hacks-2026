CREATE DATABASE IF NOT EXISTS quickcourt;
USE quickcourt;

-- =====================================================
-- 1. USERS
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20) UNIQUE,
    role ENUM('PLAYER', 'OWNER', 'ADMIN') NOT NULL DEFAULT 'PLAYER',
    skill_level ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED'),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1
);

-- =====================================================
-- 2. SPORTS
-- =====================================================
CREATE TABLE IF NOT EXISTS sports (
    sport_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    sport_name VARCHAR(60) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1
);

-- =====================================================
-- 3. FACILITIES
-- =====================================================
CREATE TABLE IF NOT EXISTS facilities (
    facility_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    owner_id BIGINT NOT NULL,
    facility_name VARCHAR(150) NOT NULL,
    description TEXT,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10),
    latitude DECIMAL(10,7),
    longitude DECIMAL(10,7),
    contact_phone VARCHAR(20),
    approval_status ENUM(
        'DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'INACTIVE'
    ) NOT NULL DEFAULT 'DRAFT',
    rejection_reason VARCHAR(500),
    approved_by BIGINT,
    approved_at DATETIME,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_facility_owner
        FOREIGN KEY (owner_id) REFERENCES users(user_id),
    CONSTRAINT fk_facility_approver
        FOREIGN KEY (approved_by) REFERENCES users(user_id),

    INDEX idx_facility_city_status (city, approval_status),
    INDEX idx_facility_owner (owner_id, active_yn)
);

-- =====================================================
-- 4. FACILITY_SPORTS
-- =====================================================
CREATE TABLE IF NOT EXISTS facility_sports (
    facility_id BIGINT NOT NULL,
    sport_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    PRIMARY KEY (facility_id, sport_id),

    CONSTRAINT fk_fs_facility
        FOREIGN KEY (facility_id) REFERENCES facilities(facility_id),
    CONSTRAINT fk_fs_sport
        FOREIGN KEY (sport_id) REFERENCES sports(sport_id)
);

-- =====================================================
-- 5. COURTS
-- =====================================================
CREATE TABLE IF NOT EXISTS courts (
    court_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    facility_id BIGINT NOT NULL,
    court_name VARCHAR(100) NOT NULL,
    price_per_slot DECIMAL(10,2) NOT NULL,
    slot_duration_minutes INT NOT NULL DEFAULT 60,
    opens_at TIME NOT NULL,
    closes_at TIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_court_facility
        FOREIGN KEY (facility_id) REFERENCES facilities(facility_id),

    CONSTRAINT chk_court_price CHECK (price_per_slot >= 0),
    CONSTRAINT chk_court_duration CHECK (slot_duration_minutes > 0),

    INDEX idx_court_facility (facility_id, active_yn)
);

-- =====================================================
-- 6. COURT_HOURS
-- =====================================================
CREATE TABLE IF NOT EXISTS court_hours (
    court_hours_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    court_id BIGINT NOT NULL,
    day_of_week TINYINT NOT NULL,
    opens_at TIME,
    closes_at TIME,
    is_closed TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_hours_court
        FOREIGN KEY (court_id) REFERENCES courts(court_id),

    CONSTRAINT chk_day_of_week CHECK (day_of_week BETWEEN 1 AND 7),
    CONSTRAINT uq_court_day UNIQUE (court_id, day_of_week)
);

-- =====================================================
-- 7. COURT_BLOCKS
-- =====================================================
CREATE TABLE IF NOT EXISTS court_blocks (
    block_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    court_id BIGINT NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    reason VARCHAR(255) NOT NULL,
    created_by BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_block_court
        FOREIGN KEY (court_id) REFERENCES courts(court_id),
    CONSTRAINT fk_block_creator
        FOREIGN KEY (created_by) REFERENCES users(user_id),

    CONSTRAINT chk_block_time CHECK (end_time > start_time),

    INDEX idx_block_court_time (court_id, start_time, end_time)
);

-- =====================================================
-- 8. BOOKINGS
-- =====================================================
CREATE TABLE IF NOT EXISTS bookings (
    booking_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    booking_reference VARCHAR(30) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    court_id BIGINT NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    slot_duration_minutes INT NOT NULL,
    base_amount DECIMAL(10,2) NOT NULL,
    discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    final_amount DECIMAL(10,2) NOT NULL,

    booking_status ENUM(
        'PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'EXPIRED'
    ) NOT NULL DEFAULT 'PENDING',

    payment_status ENUM(
        'UNPAID', 'PENDING', 'PAID', 'FAILED',
        'REFUNDED', 'PARTIALLY_REFUNDED'
    ) NOT NULL DEFAULT 'UNPAID',

    cancellation_reason VARCHAR(500),
    cancelled_at DATETIME,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_booking_user
        FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_booking_court
        FOREIGN KEY (court_id) REFERENCES courts(court_id),

    CONSTRAINT chk_booking_time CHECK (end_time > start_time),
    CONSTRAINT chk_booking_amount CHECK (final_amount >= 0),

    INDEX idx_booking_court_time
        (court_id, start_time, end_time, booking_status),
    INDEX idx_booking_user_status
        (user_id, booking_status, start_time)
);

-- =====================================================
-- 9. PAYMENTS
-- =====================================================
CREATE TABLE IF NOT EXISTS payments (
    payment_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    booking_id BIGINT NOT NULL,
    transaction_reference VARCHAR(100) UNIQUE,
    payment_type ENUM('PAYMENT', 'REFUND') NOT NULL DEFAULT 'PAYMENT',
    payment_method ENUM('UPI', 'CARD', 'CASH', 'OTHER') NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_status ENUM(
        'INITIATED', 'SUCCESS', 'FAILED', 'REFUNDED'
    ) NOT NULL DEFAULT 'INITIATED',
    payment_provider VARCHAR(100),
    paid_at DATETIME,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_payment_booking
        FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),

    CONSTRAINT chk_payment_amount CHECK (amount >= 0),

    INDEX idx_payment_booking_status (booking_id, payment_status)
);

-- =====================================================
-- 10. REVIEWS
-- =====================================================
CREATE TABLE IF NOT EXISTS reviews (
    review_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    facility_id BIGINT NOT NULL,
    booking_id BIGINT NOT NULL UNIQUE,
    rating TINYINT NOT NULL,
    review_text TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_review_user
        FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_review_facility
        FOREIGN KEY (facility_id) REFERENCES facilities(facility_id),
    CONSTRAINT fk_review_booking
        FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),

    CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5),

    INDEX idx_review_facility_rating (facility_id, rating)
);

-- =====================================================
-- 11. MATCHES
-- =====================================================
CREATE TABLE IF NOT EXISTS matches (
    match_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    host_user_id BIGINT NOT NULL,
    facility_id BIGINT NOT NULL,
    sport_id BIGINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    skill_level ENUM(
        'BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL'
    ) NOT NULL DEFAULT 'ALL',
    max_players INT NOT NULL,
    entry_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    match_status ENUM(
        'OPEN', 'FULL', 'CANCELLED', 'COMPLETED'
    ) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_match_host
        FOREIGN KEY (host_user_id) REFERENCES users(user_id),
    CONSTRAINT fk_match_facility
        FOREIGN KEY (facility_id) REFERENCES facilities(facility_id),
    CONSTRAINT fk_match_sport
        FOREIGN KEY (sport_id) REFERENCES sports(sport_id),

    CONSTRAINT chk_match_time CHECK (end_time > start_time),
    CONSTRAINT chk_match_players CHECK (max_players > 0),
    CONSTRAINT chk_match_fee CHECK (entry_fee >= 0),

    INDEX idx_match_discovery (sport_id, start_time, match_status)
);

-- =====================================================
-- 12. MATCH_PARTICIPANTS
-- =====================================================
CREATE TABLE IF NOT EXISTS match_participants (
    participant_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    match_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    participant_status ENUM('JOINED', 'CANCELLED')
        NOT NULL DEFAULT 'JOINED',
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_participant_match
        FOREIGN KEY (match_id) REFERENCES matches(match_id),
    CONSTRAINT fk_participant_user
        FOREIGN KEY (user_id) REFERENCES users(user_id),

    CONSTRAINT uq_match_user UNIQUE (match_id, user_id)
);

-- =====================================================
-- 13. ENQUIRIES
-- =====================================================
CREATE TABLE IF NOT EXISTS enquiries (
    enquiry_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    facility_id BIGINT NOT NULL,
    subject VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    owner_response TEXT,
    enquiry_status ENUM('OPEN', 'RESPONDED', 'CLOSED')
        NOT NULL DEFAULT 'OPEN',
    responded_at DATETIME,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_enquiry_user
        FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_enquiry_facility
        FOREIGN KEY (facility_id) REFERENCES facilities(facility_id),

    INDEX idx_enquiry_facility_status
        (facility_id, enquiry_status)
);

-- =====================================================
-- 14. NOTIFICATIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS notifications (
    notification_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    notification_type ENUM(
        'BOOKING', 'PAYMENT', 'MATCH', 'SYSTEM'
    ) NOT NULL,
    reference_id BIGINT,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    active_yn TINYINT(1) NOT NULL DEFAULT 1,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id) REFERENCES users(user_id),

    INDEX idx_notification_user_read
        (user_id, is_read, created_at)
);
