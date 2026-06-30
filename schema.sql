-- ================================================================
-- StyleCraft AI — Database Schema (SQL equivalent reference)
-- ================================================================
-- NOTE: The live app uses MongoDB (NoSQL). This file is a relational
-- (SQL) equivalent of the same data model — useful for porting,
-- documentation, or reading the schema at a glance.
--
-- Tested syntax: MySQL 8 / MariaDB 10.5+ (also works on PostgreSQL
-- with minor type adjustments — see comments).
-- ================================================================

-- ----------------------------------------------------------------
-- 1. USERS
-- ----------------------------------------------------------------
CREATE TABLE users (
    user_id        VARCHAR(40)  PRIMARY KEY,           -- e.g. user_abc123
    email          VARCHAR(255) NOT NULL UNIQUE,
    name           VARCHAR(120) NOT NULL,
    picture        TEXT,                                -- Google profile URL
    phone          VARCHAR(30),
    credits        INT          NOT NULL DEFAULT 20,    -- starting credits
    ref_code       VARCHAR(20)  UNIQUE,                 -- referral code (SCxxxxxx)
    referred_by    VARCHAR(40),                         -- FK -> users.user_id (nullable)
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_referred_by
        FOREIGN KEY (referred_by) REFERENCES users(user_id)
        ON DELETE SET NULL
);
CREATE INDEX idx_users_ref_code ON users(ref_code);

-- ----------------------------------------------------------------
-- 2. USER AVATAR (1:1 with users)
-- ----------------------------------------------------------------
CREATE TABLE user_avatar (
    user_id          VARCHAR(40)  PRIMARY KEY,
    full_body_image  LONGTEXT,                          -- base64 (optional)
    skin_tone        VARCHAR(40),
    gender           ENUM('Male','Female','Child'),
    hair_type        VARCHAR(40),
    hair_color       VARCHAR(40),
    height           VARCHAR(40),
    body_type        VARCHAR(40),
    updated_at       DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_avatar_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Face images (1:many with user_avatar; up to 3 per user)
CREATE TABLE user_avatar_face (
    id        BIGINT       AUTO_INCREMENT PRIMARY KEY,
    user_id   VARCHAR(40)  NOT NULL,
    position  TINYINT      NOT NULL,                    -- 0..2
    image_b64 LONGTEXT     NOT NULL,
    CONSTRAINT fk_face_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY uq_user_face (user_id, position)
);

-- ----------------------------------------------------------------
-- 3. USER PREFERENCES (1:1)
-- ----------------------------------------------------------------
CREATE TABLE user_prefs (
    user_id     VARCHAR(40) PRIMARY KEY,
    use_avatar  BOOLEAN     NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_prefs_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------
-- 4. END-USER SESSIONS (Emergent OAuth)
-- ----------------------------------------------------------------
CREATE TABLE user_sessions (
    session_token  VARCHAR(255) PRIMARY KEY,
    user_id        VARCHAR(40)  NOT NULL,
    expires_at     DATETIME     NOT NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
CREATE INDEX idx_sessions_user ON user_sessions(user_id);

-- ----------------------------------------------------------------
-- 5. ADMIN SESSIONS
-- ----------------------------------------------------------------
CREATE TABLE admin_sessions (
    token       VARCHAR(255) PRIMARY KEY,
    expires_at  DATETIME     NOT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- (Admin email/password live in environment variables, not DB)

-- ----------------------------------------------------------------
-- 6. GENERATIONS (each AI run)
-- ----------------------------------------------------------------
CREATE TABLE generations (
    gen_id        VARCHAR(40)  PRIMARY KEY,             -- gen_xxxxxxxxxxxx
    user_id       VARCHAR(40)  NOT NULL,
    prompt        TEXT         NOT NULL,
    gender        VARCHAR(20),
    style         VARCHAR(40),
    sleeves       VARCHAR(30),
    neck          VARCHAR(30),
    surprise      BOOLEAN      NOT NULL DEFAULT FALSE,
    use_avatar    BOOLEAN      NOT NULL DEFAULT FALSE,
    categories    JSON,                                 -- list of strings
    filters       JSON,                                 -- {Fit:'',Occasion:'',...}
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_gen_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
CREATE INDEX idx_gen_user_date ON generations(user_id, created_at DESC);

-- Generated images (1:many; up to 4 per generation)
CREATE TABLE generation_images (
    id        BIGINT      AUTO_INCREMENT PRIMARY KEY,
    gen_id    VARCHAR(40) NOT NULL,
    position  TINYINT     NOT NULL,                     -- 0..3
    image_b64 LONGTEXT    NOT NULL,
    CONSTRAINT fk_genimg_gen FOREIGN KEY (gen_id) REFERENCES generations(gen_id) ON DELETE CASCADE,
    UNIQUE KEY uq_gen_position (gen_id, position)
);

-- ----------------------------------------------------------------
-- 7. ORDERS (Razorpay credit purchases)
-- ----------------------------------------------------------------
CREATE TABLE orders (
    order_id     VARCHAR(60)  PRIMARY KEY,              -- Razorpay order id
    user_id      VARCHAR(40)  NOT NULL,
    pack_id      VARCHAR(20)  NOT NULL,                 -- pack_100 / pack_250 / pack_500
    credits      INT          NOT NULL,
    amount_inr   INT          NOT NULL,                 -- in rupees
    status       ENUM('created','paid','failed')  NOT NULL DEFAULT 'created',
    payment_id   VARCHAR(60),                           -- Razorpay payment id (set on success)
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at      DATETIME,
    CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
CREATE INDEX idx_orders_user ON orders(user_id, created_at DESC);
CREATE INDEX idx_orders_status ON orders(status);

-- ================================================================
-- HANDY QUERIES
-- ================================================================

-- 1) All users with credit + signup date (admin Users tab):
-- SELECT user_id, name, email, credits, ref_code, created_at
-- FROM users ORDER BY created_at DESC;

-- 2) Add credits to a user (admin "+10"):
-- UPDATE users SET credits = credits + 10 WHERE user_id = 'user_xxx';

-- 3) All Razorpay orders enriched with email (admin Payments tab):
-- SELECT o.order_id, u.email, o.pack_id, o.amount_inr, o.status, o.created_at
-- FROM orders o JOIN users u ON o.user_id = u.user_id
-- ORDER BY o.created_at DESC;

-- 4) Referral leaderboard:
-- SELECT u.user_id, u.name, u.ref_code, COUNT(r.user_id) AS invitees
-- FROM users u
-- LEFT JOIN users r ON r.referred_by = u.user_id
-- GROUP BY u.user_id, u.name, u.ref_code
-- ORDER BY invitees DESC;

-- 5) User's gallery (latest first):
-- SELECT g.gen_id, g.created_at, g.style, g.gender,
--        (SELECT COUNT(*) FROM generation_images WHERE gen_id = g.gen_id) AS num_images
-- FROM generations g
-- WHERE g.user_id = 'user_xxx'
-- ORDER BY g.created_at DESC;

-- 6) Revenue summary by pack:
-- SELECT pack_id, COUNT(*) AS sales, SUM(amount_inr) AS total_inr
-- FROM orders WHERE status = 'paid'
-- GROUP BY pack_id ORDER BY total_inr DESC;

-- 7) Expire stale sessions:
-- DELETE FROM user_sessions WHERE expires_at < NOW();
-- DELETE FROM admin_sessions WHERE expires_at < NOW();

-- ================================================================
-- POSTGRESQL DIFFERENCES (if you're using Postgres)
-- ================================================================
-- - Replace LONGTEXT with TEXT
-- - Replace TINYINT with SMALLINT
-- - Replace BIGINT AUTO_INCREMENT with BIGSERIAL
-- - Replace ENUM('a','b') with CHECK (col IN ('a','b'))
-- - Replace DATETIME with TIMESTAMP
-- - Replace JSON with JSONB
-- - Replace ON UPDATE CURRENT_TIMESTAMP with a trigger
-- ================================================================
-- END
-- ================================================================
