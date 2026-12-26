PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS resources (
    id TEXT PRIMARY KEY,
    service TEXT NOT NULL,
    rate INTEGER NOT NULL CHECK(rate > 0), -- paise
    capacity INTEGER NOT NULL CHECK(capacity > 0),
    delay INTEGER NOT NULL CHECK(delay >= 0),
    jobs INTEGER NOT NULL CHECK(jobs >= 0),
    verified INTEGER NOT NULL CHECK(verified IN (0,1))
);
CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, service TEXT NOT NULL,
    qty INTEGER NOT NULL CHECK(qty > 0), day TEXT NOT NULL, hour INTEGER NOT NULL,
    state TEXT NOT NULL CHECK(state IN ('requested','offered','confirmed','recovering','escalated',
       'started','review','completed','disputed','cancelled')),
    version INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY, booking TEXT NOT NULL REFERENCES bookings(id),
    resource TEXT NOT NULL REFERENCES resources(id), total INTEGER NOT NULL CHECK(total > 0),
    start INTEGER NOT NULL, finish INTEGER NOT NULL CHECK(finish > start),
    accepted_by_provider INTEGER NOT NULL, expires INTEGER NOT NULL,
    UNIQUE(booking, resource)
);
CREATE TABLE IF NOT EXISTS reservations (
    quote TEXT PRIMARY KEY REFERENCES quotes(id), released INTEGER
);
CREATE TRIGGER IF NOT EXISTS no_double_booking BEFORE INSERT ON reservations
WHEN EXISTS (
    SELECT 1 FROM quotes n, quotes q JOIN reservations r ON r.quote = q.id
    WHERE n.id = NEW.quote AND n.resource = q.resource AND r.released IS NULL
    AND n.start < q.finish AND q.start < n.finish
)
BEGIN SELECT RAISE(ABORT,'busy'); END;
CREATE TABLE IF NOT EXISTS events (
    seq INTEGER PRIMARY KEY, booking TEXT NOT NULL REFERENCES bookings(id),
    actor TEXT NOT NULL, action TEXT NOT NULL, state TEXT NOT NULL,
    quote TEXT REFERENCES quotes(id), at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS attempts (
    owner TEXT NOT NULL, token TEXT NOT NULL, command TEXT NOT NULL,
    booking TEXT NOT NULL REFERENCES bookings(id), PRIMARY KEY(owner, token)
);
CREATE TRIGGER IF NOT EXISTS keep_quotes BEFORE UPDATE ON quotes
BEGIN SELECT RAISE(ABORT,'immutable quote'); END;
CREATE TRIGGER IF NOT EXISTS keep_events BEFORE UPDATE ON events
BEGIN SELECT RAISE(ABORT,'immutable event'); END;
CREATE TRIGGER IF NOT EXISTS preserve_events BEFORE DELETE ON events
BEGIN SELECT RAISE(ABORT,'immutable event'); END;
