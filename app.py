"""GramSetu local hackathon server. Bind only to loopback."""
from datetime import date, timedelta
import os
import time
from pathlib import Path
import re
from typing import Literal
import uuid

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.concurrency import run_in_threadpool
import sarvam
from booking import Store, RuleError, today, LIMITS

BASE = Path(__file__).resolve().parent
load_dotenv(BASE / ".env")
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", "testserver"])
store = Store(os.environ.get("GRAMSETU_DB", str(BASE/"gramsetu.db")))
Lang = Literal["te-IN", "hi-IN", "en-IN"]


@app.middleware("http")
async def session(request: Request, call_next):
    owner = request.cookies.get("gs", "")
    new = not re.fullmatch("[0-9a-f]{32}", owner)
    if new:
        owner = uuid.uuid4().hex
    request.state.owner = owner
    if request.method == "POST" and (
        request.headers.get("x-gramsetu") != "1" or
        request.headers.get("sec-fetch-site", "same-origin") not in ("same-origin", "none")
    ):
        return JSONResponse({"detail": "invalid"}, 403)
    resp = await call_next(request)
    if new:
        resp.set_cookie("gs", owner, httponly=True, samesite="strict")
    resp.headers["Cache-Control"] = "no-store"
    resp.headers["Content-Security-Policy"] = ("default-src 'self'; media-src 'self' blob:; "
                                               "object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    return resp


@app.exception_handler(RuleError)
async def rejected(request, exc):
    code = str(exc)
    return JSONResponse({"detail": code}, 503 if code in ("quota","unavailable","auth","no_key") else 409)


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Search(Model):
    action: Literal["find"]
    service: Literal["tractor", "harvester", "workers", "tailor"]
    qty: int = Field(strict=True, ge=1, le=30)
    hour: Literal[7, 9, 11]
    day: date
    token: uuid.UUID


class Action(Model):
    id: str
    token: uuid.UUID
    action: Literal["confirm","cancel","withdraw","start","finish","verify","dispute"]
    version: int = Field(strict=True, ge=1)
    quote: str | None = None
    total: int | None = Field(default=None, strict=True)


class Speech(Model):
    id: str
    quote: str
    lang: Lang


class Intent(Model):
    text: str = Field(min_length=1, max_length=500)


@app.get("/api/home")
def home(request: Request):
    return {"days": [str(today()+timedelta(days=i)) for i in range(1, 8)],
            "limits": LIMITS, "configured": bool(os.environ.get("SARVAM_API_KEY","").strip()),
            "history": store.history(request.state.owner)}


@app.post("/api/bookings")
def command(request: Request, payload: Search | Action):
    return store.execute(request.state.owner, str(payload.token),
                         payload.model_dump(mode="json", exclude={"token"}))


@app.post("/api/speak")
def speak(request: Request, payload: Speech):
    with store.connection() as db:
        b = store.snapshot(db, request.state.owner, payload.id)
    if not b["quotes"] or b["quotes"][-1]["id"] != payload.quote:
        raise RuleError("stale")
    if b["quotes"][-1]["expires"] <= time.time():
        raise RuleError("expired")
    data = sarvam.speak(sarvam.readback(b, payload.lang), payload.lang)
    return Response(data, media_type="audio/wav", headers={"X-Sarvam-Model": sarvam.TTS})


@app.post("/api/transcribe")
async def transcribe(request: Request, lang: Lang):
    audio = bytearray()
    async for chunk in request.stream():
        audio.extend(chunk)
        if len(audio) > 4_000_000:
            raise RuleError("invalid")
    mime = request.headers.get("content-type", "").split(";")[0]
    text = await run_in_threadpool(sarvam.transcribe, bytes(audio), lang, mime)
    return {"text": text}


@app.post("/api/draft")
def draft(payload: Intent):
    return sarvam.draft(payload.text)


app.mount("/", StaticFiles(directory=BASE/"web", html=True))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8765, access_log=False)
