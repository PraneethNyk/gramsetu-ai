"""Render just the isolated field test screenshots and measured alert audio.

Run with Python 3 and ffmpeg on a machine with DejaVu Sans installed.
Only use the synthetic sessions produced by web-test/field-ui.cjs.
"""
from bisect import bisect_right
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
from sys import argv
import json

ROOT = Path(argv[1])
DEST = Path(__file__).resolve().parent
MARKS = json.loads((ROOT / 'marks.json').read_text())
FPS = 8
FFMPEG = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
SECTIONS = [
    ('assign', 'call', '04-Team-approval', 'Choose a worker for one service', 'Wanaparthy    /    One provider, two services'),
    ('call', 'endCall', '05-Internet-call', 'Ring, answer and end a call', 'Test microphones    /    Recorded provider ringtone'),
    ('finish', 'done', '06-Work-completion', 'Check time and confirm the work', 'Simulated clock    /    Test code, no payment'),
]

def title(text, x, y, size, color='ffffff', bold=True):
    font = FONT + ('-Bold' if bold else '') + '.ttf'
    return (f"drawtext=fontfile={font}:text='{text}':fontsize={size}:"
            f"fontcolor=0x{color}:x={x}:y={y}")

def stream(role, start, stop, target):
    # Both browsers use the same monotonic time source. Hold the previous
    # captured frame until the next one arrives. No artificial interactions.
    times = sorted(int(p.stem.split('-')[1]) for p in ROOT.glob(role + '-*.jpg'))
    assert times and times[0] < stop and times[-1] > start
    with target.open('wb') as out:
        for ms in range(start, stop, 1000 // FPS):
            at = times[max(0, bisect_right(times, ms)-1)]
            out.write((ROOT / f'{role}-{at}.jpg').read_bytes())

def clip(start_label, stop_label, name, heading, note):
    start, stop = MARKS[start_label], MARKS[stop_label]
    with TemporaryDirectory() as folder:
        cmd = FFMPEG.copy()
        for role in ('customer', 'provider'):
            path = Path(folder) / (role + '.mjpg')
            stream(role, start, stop, path)
            cmd += ['-framerate', str(FPS), '-f', 'mjpeg', '-i', str(path)]
        graph = ('[0:v]pad=406:810:0:0:0x102f2b[left];'
                 '[left][1:v]hstack,pad=836:994:20:112:0x102f2b,')
        graph += ','.join([
            title('GramSetu   /   MOBILE CHROME TEST', 20, 15, 15, '9de3c5'),
            title(heading, 20, 42, 25),
            title('Customer', 20, 82, 18, 'baf4d1'),
            title('Provider', 426, 82, 18, 'ffd2a2'),
            title(note, 20, 940, 17),
            title('Isolated accounts    /    APK web experience', 20, 968, 14, 'c9e4d9', False)
        ]) + ',format=yuv420p[v]'
        sound = start_label == 'call'
        if sound:
            delay_ms = MARKS['audio'] - start
            cmd += ['-i', str(ROOT / 'ring.webm')]
            graph += f';[2:a]adelay={delay_ms}:all=1,apad[a]'
        cmd += ['-filter_complex', graph, '-map', '[v]']
        if sound:
            cmd += ['-map', '[a]', '-c:a', 'aac', '-b:a', '96k', '-shortest']
        cmd += ['-c:v', 'libx264', '-threads', '3', '-crf', '19', '-preset', 'fast',
                '-movflags', '+faststart', '-t', str((stop-start)/1000), str(DEST / (name+'.mp4'))]
        run(cmd, check=True)
        print(name, (stop-start)/1000)

for section in SECTIONS:
    clip(*section)
