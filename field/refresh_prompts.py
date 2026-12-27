"""Update index.html from the contents of an extracted field-audio artifact."""
import base64
import json
from pathlib import Path
import re
import sys

folder = Path(__file__).resolve().parent
page = folder.parent / "index.html"
voice = Path(sys.argv[1])
expected = json.loads((folder / "transcripts.json").read_text("utf8"))
assert json.loads((voice / "transcripts.json").read_text("utf8")) == expected, "Review new wording first"
data = {}
for language in ("en", "hi", "te"):
    for key in ("home", "replacement", "review", "tractor"):
        label = language + "-" + key
        audio = (voice / (label + ".mp3")).read_bytes()
        if not 3000 < len(audio) < 200000:
            raise ValueError(label)
        data[label] = base64.b64encode(audio).decode("ascii")
s, count = re.subn(r'^const clips=\{.*\};$', 'const clips=' + json.dumps(data) + ';',
                   page.read_text('utf8'), flags=re.MULTILINE)
if count != 1:
    raise ValueError("Could not locate the prompt bundle")
page.write_text(s, "utf8")
