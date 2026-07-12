CREATE TABLE IF NOT EXISTS Capsule (
  id TEXT NOT NULL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  userId TEXT,
  registrationId TEXT UNIQUE,
  recipientName TEXT NOT NULL,
  recipientEmail TEXT NOT NULL,
  senderName TEXT NOT NULL,
  title TEXT NOT NULL,
  dedication TEXT,
  coverImagePath TEXT,
  opensAt DATETIME NOT NULL,
  lockedAt DATETIME,
  openedAt DATETIME,
  status TEXT NOT NULL DEFAULT 'draft',
  visibility TEXT NOT NULL DEFAULT 'private',
  passwordHash TEXT,
  starReference TEXT,
  starName TEXT,
  storageUsedBytes INTEGER NOT NULL DEFAULT 0,
  isDisabled INTEGER NOT NULL DEFAULT 0,
  disableReason TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id),
  FOREIGN KEY (registrationId) REFERENCES Registration(id)
);
CREATE TABLE IF NOT EXISTS CapsuleItem (
  id TEXT NOT NULL PRIMARY KEY,
  capsuleId TEXT NOT NULL,
  type TEXT NOT NULL,
  sortOrder INTEGER NOT NULL DEFAULT 0,
  filePath TEXT,
  originalFilename TEXT,
  mimeType TEXT,
  fileSizeBytes INTEGER,
  durationSeconds INTEGER,
  content TEXT,
  title TEXT,
  caption TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (capsuleId) REFERENCES Capsule(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS CapsuleNotification (
  id TEXT NOT NULL PRIMARY KEY,
  capsuleId TEXT NOT NULL,
  recipientEmail TEXT NOT NULL,
  recipientName TEXT NOT NULL,
  type TEXT NOT NULL,
  scheduledAt DATETIME NOT NULL,
  sentAt DATETIME,
  failed INTEGER NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (capsuleId) REFERENCES Capsule(id) ON DELETE CASCADE
);
SELECT 'TABLES_CREATED' as result;
SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'Capsule%';
