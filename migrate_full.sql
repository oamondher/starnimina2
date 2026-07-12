-- Full schema migration for StarNomina production DB
-- Only creates tables if they don't exist

CREATE TABLE IF NOT EXISTS "Star" (
  "id"             TEXT NOT NULL PRIMARY KEY,
  "hipId"          INTEGER UNIQUE,
  "hdId"           INTEGER,
  "hrId"           INTEGER,
  "glId"           TEXT,
  "properName"     TEXT,
  "ra"             REAL NOT NULL,
  "dec"            REAL NOT NULL,
  "dist"           REAL,
  "mag"            REAL NOT NULL,
  "absMag"         REAL,
  "spect"          TEXT,
  "colorIndex"     REAL,
  "constellation"  TEXT,
  "isAvailable"    INTEGER NOT NULL DEFAULT 1,
  "isCircumpolar"  INTEGER NOT NULL DEFAULT 0,
  "isBinary"       INTEGER NOT NULL DEFAULT 0,
  "createdAt"      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Star_mag_idx" ON "Star"("mag");
CREATE INDEX IF NOT EXISTS "Star_constellation_idx" ON "Star"("constellation");
CREATE INDEX IF NOT EXISTS "Star_isAvailable_idx" ON "Star"("isAvailable");

CREATE TABLE IF NOT EXISTS "User" (
  "id"            TEXT NOT NULL PRIMARY KEY,
  "name"          TEXT,
  "email"         TEXT UNIQUE,
  "emailVerified" DATETIME,
  "image"         TEXT,
  "password"      TEXT,
  "role"          TEXT NOT NULL DEFAULT 'customer',
  "createdAt"     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Account" (
  "id"                TEXT NOT NULL PRIMARY KEY,
  "userId"            TEXT NOT NULL,
  "type"              TEXT NOT NULL,
  "provider"          TEXT NOT NULL,
  "providerAccountId" TEXT NOT NULL,
  "refresh_token"     TEXT,
  "access_token"      TEXT,
  "expires_at"        INTEGER,
  "token_type"        TEXT,
  "scope"             TEXT,
  "id_token"          TEXT,
  "session_state"     TEXT,
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE,
  UNIQUE ("provider", "providerAccountId")
);

CREATE TABLE IF NOT EXISTS "Session" (
  "id"           TEXT NOT NULL PRIMARY KEY,
  "sessionToken" TEXT NOT NULL UNIQUE,
  "userId"       TEXT NOT NULL,
  "expires"      DATETIME NOT NULL,
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "VerificationToken" (
  "identifier" TEXT NOT NULL,
  "token"      TEXT NOT NULL UNIQUE,
  "expires"    DATETIME NOT NULL,
  UNIQUE ("identifier", "token")
);

CREATE TABLE IF NOT EXISTS "Registration" (
  "id"                     TEXT NOT NULL PRIMARY KEY,
  "registrationCode"       TEXT NOT NULL UNIQUE,
  "starId"                 TEXT NOT NULL,
  "secondStarId"           TEXT,
  "secondStarName"         TEXT,
  "starName"               TEXT NOT NULL,
  "dedicatedTo"            TEXT,
  "personalMessage"        TEXT,
  "dedicationDate"         DATETIME NOT NULL,
  "occasion"               TEXT NOT NULL,
  "buyerName"              TEXT NOT NULL,
  "buyerEmail"             TEXT NOT NULL,
  "buyerPhone"             TEXT,
  "shippingName"           TEXT,
  "shippingAddress"        TEXT,
  "shippingCity"           TEXT,
  "shippingCountry"        TEXT,
  "shippingZip"            TEXT,
  "packageType"            TEXT NOT NULL,
  "certificateDesign"      TEXT NOT NULL DEFAULT 'classic',
  "certificateFrame"       TEXT NOT NULL DEFAULT 'none',
  "certificateBg"          TEXT NOT NULL DEFAULT 'default',
  "certificateOrientation" TEXT NOT NULL DEFAULT 'portrait',
  "starMapBg"              TEXT NOT NULL DEFAULT 'default',
  "starMapFrame"           TEXT NOT NULL DEFAULT 'none',
  "deliveryType"           TEXT NOT NULL DEFAULT 'giftbox',
  "price"                  REAL NOT NULL,
  "currency"               TEXT NOT NULL DEFAULT 'USD',
  "paymentIntentId"        TEXT UNIQUE,
  "paymentMethod"          TEXT,
  "paymentStatus"          TEXT NOT NULL DEFAULT 'pending',
  "orderStatus"            TEXT NOT NULL DEFAULT 'processing',
  "pdfGeneratedAt"         DATETIME,
  "pdfUrl"                 TEXT,
  "physicalShipped"        INTEGER NOT NULL DEFAULT 0,
  "trackingNumber"         TEXT,
  "createdAt"              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userId"                 TEXT,
  FOREIGN KEY ("starId") REFERENCES "Star"("id"),
  FOREIGN KEY ("secondStarId") REFERENCES "Star"("id"),
  FOREIGN KEY ("userId") REFERENCES "User"("id")
);
CREATE INDEX IF NOT EXISTS "Registration_buyerEmail_idx" ON "Registration"("buyerEmail");
CREATE INDEX IF NOT EXISTS "Registration_registrationCode_idx" ON "Registration"("registrationCode");
CREATE INDEX IF NOT EXISTS "Registration_userId_idx" ON "Registration"("userId");

CREATE TABLE IF NOT EXISTS "Review" (
  "id"        TEXT NOT NULL PRIMARY KEY,
  "name"      TEXT NOT NULL,
  "rating"    INTEGER NOT NULL,
  "content"   TEXT NOT NULL,
  "occasion"  TEXT,
  "isVisible" INTEGER NOT NULL DEFAULT 1,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Add userId FK to Capsule if not present (Capsule table already exists)
-- SQLite doesn't support ALTER TABLE ADD FOREIGN KEY, but the column already exists
-- Just ensure indexes exist
CREATE INDEX IF NOT EXISTS "Capsule_userId_idx" ON "Capsule"("userId");

SELECT 'Migration complete - tables created: Star, User, Account, Session, VerificationToken, Registration, Review';
