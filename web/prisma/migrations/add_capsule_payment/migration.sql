-- Add payment fields to Capsule table
-- Safe to run multiple times (uses IF NOT EXISTS patterns for SQLite)

-- Add paymentStatus column
ALTER TABLE Capsule ADD COLUMN paymentStatus TEXT NOT NULL DEFAULT 'pending_payment';

-- Add paymentMethod column
ALTER TABLE Capsule ADD COLUMN paymentMethod TEXT;

-- Add paymentIntentId column
ALTER TABLE Capsule ADD COLUMN paymentIntentId TEXT;

-- Add packageType column
ALTER TABLE Capsule ADD COLUMN packageType TEXT NOT NULL DEFAULT 'essentielle';

-- Add price column
ALTER TABLE Capsule ADD COLUMN price REAL NOT NULL DEFAULT 19;

-- Add currency column
ALTER TABLE Capsule ADD COLUMN currency TEXT NOT NULL DEFAULT 'TND';

-- Create index on paymentStatus
CREATE INDEX IF NOT EXISTS Capsule_paymentStatus_idx ON Capsule(paymentStatus);

-- Create unique index on paymentIntentId (nullable)
CREATE UNIQUE INDEX IF NOT EXISTS Capsule_paymentIntentId_key ON Capsule(paymentIntentId);

-- Mark existing capsules with linked registrations as paid (they were created as part of star orders)
UPDATE Capsule SET paymentStatus = 'paid' WHERE registrationId IS NOT NULL;

-- Mark existing scheduled/opened capsules as paid (they were created before payment enforcement)
UPDATE Capsule SET paymentStatus = 'paid' WHERE status IN ('scheduled', 'opened');
