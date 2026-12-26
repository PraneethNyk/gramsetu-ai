import base64
from io import BytesIO
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import wave
from fastapi.testclient import TestClient
from booking import Store, uid, RuleError
import sarvam

# No network or real provider data. Use an isolated database even during app import.
TMP = TemporaryDirectory()
with patch.dict(os.environ, GRAMSETU_DB=str(Path(TMP.name)/"test.db")):
    import app


class WebTests(unittest.TestCase):
    def setUp(self):
        app.store=Store(Path(TMP.name)/(uid()+".db"))
        self.c=TestClient(app.app,headers={"X-GramSetu":"1"})
        self.home=self.c.get("/api/home").json()
        self.req={"action":"find","service":"tractor","day":self.home["days"][0],"hour":7,"qty":3,"token":uid()}

    def payload(self):
        b=self.c.post("/api/bookings",json=self.req).json()
        return dict(id=b["id"],quote=b["quotes"][0]["id"],lang="te-IN")

    def test_missing_key(self):
        with patch.dict(os.environ,SARVAM_API_KEY=""):
            self.assertEqual(self.c.post("/api/speak",json=self.payload()).json()["detail"],"no_key")

    def test_audio_contract(self):
        buf=BytesIO()
        with wave.open(buf,"wb") as wav:
            wav.setparams((1,2,16000,0,"NONE","NONE"))
            wav.writeframes(bytes(32000))
        with patch("sarvam.post",return_value={"audios":[base64.b64encode(buf.getvalue()).decode()]}) as post:
            for lang in ("te-IN","hi-IN","en-IN"):
                r=self.c.post("/api/speak",json=self.payload()|{"lang":lang})
                self.assertEqual(r.content,buf.getvalue())
                self.assertEqual(post.call_args.args[0],"text-to-speech")
                data=post.call_args.kwargs["json"]
                self.assertIn("3600",data["text"])
                self.assertEqual(data["language_code"],lang)

    def test_bad_audio(self):
        with patch("sarvam.post",return_value={"audios":["not audio"]}):
            self.assertEqual(self.c.post("/api/speak",json=self.payload()).status_code,503)

    def test_stt(self):
        with patch("sarvam.post",return_value={"transcript":"ట్రాక్టర్ కావాలి"}) as post:
            r=self.c.post("/api/transcribe?lang=te-IN",content=bytes(300),headers={"Content-Type":"audio/webm"})
            self.assertEqual(r.json()["text"],"ట్రాక్టర్ కావాలి")
            self.assertEqual(post.call_args.kwargs["data"]["model"],"saaras:v4")

    def test_draft_cannot_book(self):
        reply='{"service":"tractor","qty":3,"hour":7,"action":"confirm"}'
        with patch("sarvam.post",return_value={"choices":[{"message":{"content":reply}}]}):
            r=self.c.post("/api/draft",json={"text":"3 acres"})
            self.assertEqual(r.json(),{"service":"tractor","qty":3,"hour":7,"day":None})
            self.assertFalse(self.c.get("/api/home").json()["history"])

    def test_refuse_unsafe_draft(self):
        with patch("sarvam.post",return_value={"choices":[{"message":{"content":'{"service":"tractor","qty":99}'}}]}):
            with self.assertRaisesRegex(RuleError,"unclear"):
                sarvam.draft("tractor")

    def test_no_public_secrets(self):
        self.assertEqual(self.c.get("/.env").status_code,404)
        self.assertEqual(self.c.get("/gramsetu.db").status_code,404)
        self.assertEqual(self.c.post("/api/bookings",json=self.req,headers={"sec-fetch-site":"cross-site"}).status_code,403)
        self.assertEqual(self.c.post("/api/bookings",json=self.req|{"qty":"3"}).status_code,422)
        self.assertEqual(self.c.post("/api/speak",json=self.payload()|{"text":"other"}).status_code,422)

    def test_speech_uses_natural_telugu_times(self):
        from datetime import datetime
        from booking import IST
        for minute, expected in [(0,"ఏడు గంటలకు"),(30,"ఏడున్నరకు")]:
            when = int(datetime(2026,12,27,7,minute,tzinfo=IST).timestamp())
            b={"service":"tractor","qty":3,"state":"offered","quotes":[{"total":360000,"start":when}]}
            self.assertIn(expected,sarvam.readback(b,"te-IN"))
            self.assertNotIn("7:00",sarvam.readback(b,"te-IN"))
            self.assertIn("साढ़े सात" if minute else "सात बजे",sarvam.readback(b,"hi-IN"))

    def test_structured_extraction_requires_manual_unknowns(self):
        with patch("sarvam.post",return_value={"choices":[{"message":{
                  "content":'{"service":"workers","qty":5,"day":"unknown","hour":0}'}}]}) as post:
            self.assertEqual(sarvam.draft("ఐదుగురు కూలీలు కావాలి"),
                             dict(service="workers",qty=5,day=None,hour=None))
            self.assertTrue(post.call_args.kwargs["json"]["response_format"]["json_schema"]["strict"])

    def test_normalize_hindi_numbers(self):
        self.assertEqual(sarvam.normalize_numbers("कल सुबह नौ बजे चार एकड़ खेत"),
                         "कल सुबह 9 बजे 4 एकड़ खेत")
        self.assertEqual(sarvam.normalize_numbers("७ बजे ३ एकड़, ౫ acres"),
                         "7 बजे 3 एकड़, 5 acres")
        self.assertEqual(sarvam.normalize_numbers("तीन सौ सत्तर रुपये"),"तीन सौ सत्तर रुपये")

    def test_hindi_draft_preserves_partial_request(self):
        with patch("sarvam.post", return_value={"choices":[{"message":{
                "content":'{"service":"tractor","qty":2,"day":"unknown","hour":0}'}}]}) as post:
            draft = sarvam.draft("दो एकड़ के लिए ट्रैक्टर")
            self.assertEqual(post.call_args.kwargs["json"]["messages"][-1]["content"],
                             "2 एकड़ के लिए ट्रैक्टर")
            self.assertEqual(draft, dict(service="tractor",qty=2,day=None,hour=None))
