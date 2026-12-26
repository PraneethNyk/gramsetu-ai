from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from booking import Store, RuleError, today, uid, LIMITS


class BookingTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.store = Store(Path(tmp.name)/"test.db")
        self.req = dict(action="find", service="tractor", qty=3, day=str(today()+timedelta(days=1)), hour=7)

    def find(self, who="a", **kw):
        return self.store.execute(who, uid(), self.req | kw)

    def do(self, b, action, who="a", **kw):
        args = dict(id=b["id"], action=action, version=b["version"])
        if action == "confirm":
            q = b["quotes"][-1]
            args.update(quote=q["id"], total=q["total"])
        return self.store.execute(who, uid(), args | kw)

    def test_services(self):
        for s in LIMITS:
            b = self.find(service=s)
            self.assertEqual(b["state"], "offered")
            self.assertNotEqual(b["quotes"][0]["resource"], "t3")

    def test_validation(self):
        for fields in ({"qty":-1},{"qty":6},{"qty":1.2},{"day":str(today())},{"hour":21}):
            with self.assertRaises(RuleError):
                self.find(**fields)

    def test_idempotent(self):
        token = uid()
        a = self.store.execute("one", token, self.req)
        self.assertEqual(a, self.store.execute("one", token, self.req))
        with self.assertRaisesRegex(RuleError, "conflict"):
            self.store.execute("one", token, self.req | {"qty":4})

    def test_wrong_session_and_terms(self):
        b = self.find()
        for fields in ({"who":"other"}, {"total":1}, {"quote":uid()}, {"version":0}):
            with self.assertRaises(RuleError):
                self.do(b, "confirm", **fields)
        self.assertFalse(self.store.history("other"))
        self.assertEqual(len(self.store.history("a")[0]["events"]), 2)

    def test_expiry(self):
        b = self.find()
        with patch("booking.time.time",return_value=b["quotes"][0]["expires"]):
            with self.assertRaisesRegex(RuleError,"expired"):
                self.do(b,"confirm")

    def test_only_one_concurrent_reservation(self):
        a,b=self.find(),self.find(hour=9)
        def confirm(offer):
            try:
                return self.do(offer,"confirm")["state"]
            except RuleError as exc:
                return str(exc)
        with ThreadPoolExecutor(2) as pool:
            self.assertCountEqual(pool.map(confirm,[a,b]),["busy","confirmed"])

    def test_recovery_requires_fresh_approval(self):
        a=self.find()
        self.assertEqual(a["quotes"][0]["total"],360000)
        b=self.do(self.do(a,"confirm"),"withdraw")
        self.assertEqual(b["state"],"offered")
        self.assertEqual(b["quotes"][1]["total"],375000)
        self.assertEqual(b["quotes"][1]["start"]-b["quotes"][0]["start"],1800)
        self.assertEqual(self.find()["quotes"][0]["resource"],"t1")
        with self.assertRaisesRegex(RuleError,"terms"):
            self.do(b,"confirm",quote=a["quotes"][0]["id"],total=360000)
        c=self.do(self.do(b,"confirm"),"withdraw")
        self.assertEqual(c["state"],"escalated")

    def test_completion(self):
        b=self.find()
        with self.assertRaises(RuleError):
            self.do(b,"verify")
        for action in ["confirm","start","finish","verify"]:
            b=self.do(b,action)
        self.assertEqual(b["state"],"completed")
        with self.assertRaises(RuleError):
            self.do(b,"cancel")

    def test_dispute(self):
        b=self.do(self.do(self.find(),"confirm"),"start")
        b=self.do(b,"dispute")
        self.assertEqual(b["state"],"disputed")
        with self.assertRaises(RuleError):
            self.do(b,"finish")

    def test_cancellation_frees_resource(self):
        b=self.do(self.find(),"confirm")
        self.assertEqual(self.find()["quotes"][0]["resource"],"t2")
        self.do(b,"cancel")
        self.assertEqual(self.find()["quotes"][0]["resource"],"t1")

    def test_history_is_append_only(self):
        self.find()
        for sql in ["UPDATE quotes SET total=1","DELETE FROM events","UPDATE events SET actor='x'"]:
            with self.assertRaises(sqlite3.IntegrityError), self.store.connection(True) as db:
                db.execute(sql)
