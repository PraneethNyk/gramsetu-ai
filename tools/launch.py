import getpass
import os
from pathlib import Path
import sys
import threading
import webbrowser

from dotenv import load_dotenv
import uvicorn

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
load_dotenv(root / ".env")
if not os.getenv("SARVAM_API_KEY"):
    os.environ["SARVAM_API_KEY"] = getpass.getpass("Sarvam key (hidden, Enter for local mode): ").strip()
from app import app

url = "http://127.0.0.1:8765"
print("Open", url, "and press Ctrl+C here to stop.")
threading.Timer(1.2, webbrowser.open, args=(url,)).start()
uvicorn.run(app, host="127.0.0.1", port=8765, access_log=False)
