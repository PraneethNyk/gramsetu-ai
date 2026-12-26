"""Short, synthetic end-to-end tests. Never log an API key or untrusted model text."""
from datetime import timedelta
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from dotenv import load_dotenv
from booking import RuleError, today
import sarvam

CASES = {
    "te-IN": "రేపు ఉదయం ఏడు గంటలకు మూడు ఎకరాలు దున్నడానికి ట్రాక్టర్ కావాలి.",
    "hi-IN": "कल सुबह सात बजे तीन एकड़ के लिए ट्रैक्टर चाहिए।",
    "en-IN": "I need a tractor for three acres tomorrow at seven in the morning.",
}


def check(lang, sentence):
    stage = "text-to-speech"
    try:
        audio = sarvam.speak(sentence, lang)
        stage = "transcription"
        words = sarvam.transcribe(audio, lang, "audio/wav")
        stage = "field extraction"
        fields = sarvam.draft(words)
    except RuleError:
        print(lang, "failed at", stage)
        raise
    expected = {"service":"tractor", "qty":3, "hour":7,
                "day":str(today()+timedelta(days=1))}
    failures = [k for k in expected if fields[k] != expected[k]]
    print(lang, "synthetic audio -> transcript -> fields:",
          "check "+", ".join(failures) if failures else "PASS")
    return not failures


if __name__ == "__main__":
    load_dotenv(Path(__file__).resolve().parents[1]/".env")
    passed = 0
    for lang, sentence in CASES.items():
        try:
            passed += int(check(lang, sentence))
        except RuleError as exc:
            print(lang, "check failed:", str(exc))
            if str(exc) in ("auth", "quota", "no_key"):
                break
    print(f"{passed}/{len(CASES)} scripted requests matched. This is not a speech accuracy benchmark.")
    sys.exit(0 if passed == len(CASES) else 1)
