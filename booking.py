"""One SQLite transaction per command. Providers are simulated for this demo."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
import json
import sqlite3
import time
import uuid

IST = timezone(timedelta(hours=5, minutes=30))
LIMITS = {"tractor": 5, "harvester": 6, "workers": 10, "tailor": 30}
# Synthetic offers. Resource id, service, paise per unit, capacity, delay, history, verification.
SEED = [
    ("t1", "tractor", 120000, 5, 0, 48, 1),
    ("t2", "tractor", 125000, 5, 30, 19, 1),
    ("t3", "tractor", 90000, 5, 0, 0, 0),
    ("h1", "harvester", 200000, 6, 0, 24, 1),
    ("h2", "harvester", 210000, 6, 30, 12, 1),
    ("w1", "workers", 50000, 10, 0, 36, 1),
    ("w2", "workers", 53000, 8, 30, 17, 1),
    ("s1", "tailor", 15000, 30, 0, 31, 1),
    ("s2", "tailor", 16000, 20, 30, 13, 1),
]


class RuleError(Exception):
    pass


def uid():
    return uuid.uuid4().hex


def today():
    return datetime.now(IST).date()


class Store:
    def __init__(self, path):
        self.path = str(path)
        with self.connection(True) as db:
            db.executescript(Path(__file__).with_name("schema.sql").read_text(encoding="utf8"))
            db.executemany("INSERT OR IGNORE INTO resources VALUES(?,?,?,?,?,?,?)", SEED)

    @contextmanager
    def connection(self, write=False):
        db = sqlite3.connect(self.path, timeout=8)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        try:
            db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield db
            db.commit()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    @staticmethod
    def snapshot(db, owner, bid):
        row = db.execute("SELECT * FROM bookings WHERE id=? AND owner=?", (bid, owner)).fetchone()
        if not row:
            raise RuleError("missing")
        b = dict(row)
        b.pop("owner")
        b["quotes"] = [dict(r) for r in db.execute("""
            SELECT q.*,r.jobs,r.rate FROM quotes q JOIN resources r ON r.id=q.resource
            WHERE booking=? ORDER BY q.rowid""", (bid,))]
        b["events"] = [dict(r) for r in db.execute(
            "SELECT action,state,actor,quote,at FROM events WHERE booking=? ORDER BY seq", (bid,))]
        return b

    def history(self, owner):
        with self.connection() as db:
            ids = db.execute("SELECT id FROM bookings WHERE owner=? ORDER BY rowid DESC LIMIT 20",
                             (owner,)).fetchall()
            return [self.snapshot(db, owner, r[0]) for r in ids]

    @staticmethod
    def event(db, bid, actor, action, state, quote=None):
        db.execute("UPDATE bookings SET state=?, version=version+1 WHERE id=?", (state, bid))
        db.execute("INSERT INTO events(booking,actor,action,state,quote,at) VALUES(?,?,?,?,?,?)",
                   (bid, actor, action, state, quote, int(time.time())))

    def match(self, db, b):
        bid = b["id"]
        day = datetime.fromisoformat(b["day"]).replace(tzinfo=IST, hour=b["hour"])
        for r in db.execute("""SELECT * FROM resources WHERE verified=1 AND service=?
            AND capacity>=? AND id NOT IN (SELECT resource FROM quotes WHERE booking=?)
            ORDER BY rate,delay,jobs DESC""", (b["service"], b["qty"], bid)):
            start = int((day + timedelta(minutes=r["delay"])).timestamp())
            hours = {"workers": 8, "tailor": 1}.get(b["service"], b["qty"])
            finish = start + hours * 3600
            if db.execute("""SELECT 1 FROM reservations r JOIN quotes q ON r.quote=q.id
                WHERE resource=? AND released IS NULL AND start<? AND finish>?""",
                          (r["id"], finish, start)).fetchone():
                continue
            qid, now = uid(), int(time.time())
            db.execute("INSERT INTO quotes VALUES(?,?,?,?,?,?,?,?)",
                       (qid, bid, r["id"], r["rate"]*b["qty"], start, finish, now, now+900))
            self.event(db, bid, "demo_provider", "offer", "offered", qid)
            return
        self.event(db, bid, "system", "no_supply", "escalated")

    def execute(self, owner, token, data):
        cmd = json.dumps(data, sort_keys=True)
        with self.connection(True) as db:
            prev = db.execute("SELECT * FROM attempts WHERE owner=? AND token=?", (owner, token)).fetchone()
            if prev:
                if prev["command"] != cmd:
                    raise RuleError("conflict")
                return self.snapshot(db, owner, prev["booking"])
            if data["action"] == "find":
                service, qty = data["service"], data["qty"]
                if (service not in LIMITS or type(qty) is not int or not 1 <= qty <= LIMITS[service]
                        or data["hour"] not in (7, 9, 11)
                        or not today() < date.fromisoformat(data["day"]) <= today()+timedelta(days=7)):
                    raise RuleError("invalid")
                bid = uid()
                db.execute("INSERT INTO bookings VALUES(?,?,?,?,?,?,'requested',0)",
                           (bid, owner, service, qty, data["day"], data["hour"]))
                self.event(db, bid, "resident", "request", "requested")
                self.match(db, self.snapshot(db, owner, bid))
            else:
                bid = data["id"]
                b = self.snapshot(db, owner, bid)
                if b["version"] != data["version"]:
                    raise RuleError("stale")
                self.transition(db, b, data)
            db.execute("INSERT INTO attempts VALUES(?,?,?,?)", (owner, token, cmd, bid))
            return self.snapshot(db, owner, bid)

    def transition(self, db, b, data):
        action, state, bid = data["action"], b["state"], b["id"]
        q = b["quotes"][-1] if b["quotes"] else None
        qid = q["id"] if q else None
        now = int(time.time())
        if action == "confirm" and state == "offered":
            if data.get("quote") != qid or data.get("total") != q["total"]:
                raise RuleError("terms")
            if not q["accepted_by_provider"] or now >= min(q["expires"], q["start"]):
                raise RuleError("expired")
            try:
                db.execute("INSERT INTO reservations(quote) VALUES(?)", (qid,))
            except sqlite3.IntegrityError as err:
                raise RuleError("busy") from err
            self.event(db, bid, "resident", action, "confirmed", qid)
        elif action == "cancel" and state in ("offered", "confirmed", "escalated"):
            db.execute("UPDATE reservations SET released=? WHERE quote=? AND released IS NULL", (now, qid))
            self.event(db, bid, "resident", action, "cancelled", qid)
        elif action == "withdraw" and state == "confirmed":
            db.execute("UPDATE reservations SET released=? WHERE quote=?", (now, qid))
            self.event(db, bid, "demo_provider", action, "recovering", qid)
            self.match(db, b)
        else:
            moves = {("confirmed", "start"): ("demo_provider", "started"),
                     ("started", "finish"): ("demo_provider", "review"),
                     ("review", "verify"): ("resident", "completed"),
                     ("review", "dispute"): ("resident", "disputed"),
                     ("started", "dispute"): ("resident", "disputed")}
            if (state, action) not in moves:
                raise RuleError("invalid")
            actor, target = moves[state, action]
            self.event(db, bid, actor, action, target, qid)

