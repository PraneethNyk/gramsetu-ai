"""Capture a real browser session. Live mode requires a valid Sarvam audio response."""
import argparse
from contextlib import contextmanager
import getpass
import io
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
import threading
import time
import wave

from dotenv import load_dotenv
from playwright.sync_api import sync_playwright
import uvicorn

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
OUTPUT = ROOT / 'recordings'
SIZE = {'width': 1080, 'height': 1920}


@contextmanager
def demo_server(folder):
    os.environ['GRAMSETU_DB'] = str(folder / 'recording.db')
    from app import app
    sock = socket.socket()
    sock.bind(('127.0.0.1', 0))
    server = uvicorn.Server(uvicorn.Config(app, log_level='error', access_log=False))
    worker = threading.Thread(target=server.run, kwargs={'sockets': [sock]}, daemon=True)
    worker.start()
    try:
        for _ in range(150):
            if server.started:
                break
            time.sleep(0.05)
        if not server.started:
            raise RuntimeError('Could not start local server.')
        yield 'http://127.0.0.1:'+str(sock.getsockname()[1])
    finally:
        server.should_exit = True
        worker.join(timeout=5)
        sock.close()


def ffmpeg():
    exe = shutil.which('ffmpeg')
    if exe:
        return exe
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def click(page, selector, pause=0.8):
    page.locator(selector).wait_for()
    page.wait_for_timeout(int(pause * 1000))  # reading time in the recording
    page.locator(selector).tap()


def live(page, temp, started):
    click(page, '[data-lang="te-IN"]', 0.5)
    click(page, '#find', 0.65)
    page.get_by_text('₹3,600', exact=True).wait_for()
    with page.expect_response(lambda r: r.url.endswith('/api/speak'), timeout=45000) as event:
        click(page, '#listen', 0.55)
    response = event.value
    if not response.ok:
        raise RuntimeError('Voice request failed: '+str(response.json().get('detail')))
    if response.headers.get('x-sarvam-model') != 'bulbul:v4-flash':
        raise RuntimeError('Unexpected model response')
    wav = response.body()
    with wave.open(io.BytesIO(wav), 'rb') as src:
        duration = src.getnframes() / src.getframerate()
        frames = src.readframes(src.getnframes())
        if not any(frames) or not 1 < duration < 13.6:
            raise RuntimeError('Check speech length or silence before recording.')
    (temp / 'quote.wav').write_bytes(wav)
    page.locator('#listen.playing').wait_for(timeout=6000)
    playing_at = time.monotonic() - started
    page.locator('#listen.playing').wait_for(state='detached', timeout=15500)
    click(page, '[data-action="confirm"]', 0.3)
    page.locator('[data-action="withdraw"]').wait_for()
    # Trim only the start if a slow network would clip the end of the sentence.
    begin = max(0, playing_at + duration + 1.2 - 15)
    page.wait_for_timeout(max(1000, int(1000*(begin+15.5-(time.monotonic()-started)))))
    return begin, playing_at - begin


def tour(page):
    click(page, '[data-lang="hi-IN"]', 1.4)
    click(page, '[data-service="tailor"]', 1.8)
    click(page, '#find', 1.1)
    page.get_by_text('₹1,500', exact=True).wait_for()
    click(page, '[data-lang="te-IN"]', 2.2)
    click(page, '#startTab', 1.9)
    click(page, '[data-service="tractor"]', 1.0)
    click(page, '#find', 1.3)
    click(page, '[data-lang="en-IN"]', 1.7)
    click(page, '[data-action="confirm"]', 1.8)
    click(page, '[data-action="withdraw"]', 2.1)
    page.get_by_text('₹3,750', exact=True).wait_for()
    click(page, '[data-action="confirm"]', 3)
    click(page, '[data-action="start"]', 1.7)
    click(page, '[data-action="finish"]', 1.6)
    click(page, '[data-action="verify"]', 1.8)
    page.get_by_text('Work verified', exact=True).wait_for()
    click(page, '.details summary', 1.1)
    page.wait_for_timeout(2900)


def capture(mode):
    load_dotenv(ROOT/'.env')
    if mode == 'tour':
        os.environ['SARVAM_API_KEY'] = ''
    elif not os.getenv('SARVAM_API_KEY', '').strip():
        if sys.stdin.isatty():
            os.environ['SARVAM_API_KEY'] = getpass.getpass('Sarvam key (hidden): ').strip()
        if not os.getenv('SARVAM_API_KEY'):
            raise RuntimeError('Set SARVAM_API_KEY. A live recording cannot use a placeholder.')
    OUTPUT.mkdir(exist_ok=True)
    name = 'checkpoint-2' if mode == 'live' else 'GramSetu-local-tour'
    out = OUTPUT/(name+'.mp4')
    with TemporaryDirectory() as work:
        temp = Path(work)
        with demo_server(temp) as url, sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('GRAMSETU_CHROME') or None)
            ctx = browser.new_context(viewport=SIZE, is_mobile=True, has_touch=True, record_video_dir=temp, record_video_size=SIZE)
            page = ctx.new_page()
            page.set_default_timeout(10000)
            errors = []
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            started = time.monotonic()
            try:
                page.goto(url)
                page.locator('#find').wait_for()
                if page.locator('#panel').bounding_box()['x'] > SIZE['width']*0.12:
                    raise RuntimeError("Phone layout did not load.")
                if mode == 'live':
                    begin, delay = live(page, temp, started)
                else:
                    tour(page)
                if errors:
                    raise RuntimeError('Browser reported an error.')
            finally:
                ctx.close()
                browser.close()
            video = page.video.path()
        args = [ffmpeg(), '-loglevel', 'error', '-y', '-i', str(video)]
        if mode == 'live':
            # Playwright stores video only. Mux the exact WAV received and played by this page.
            args += ['-i', str(temp/'quote.wav'), '-vf', f'trim=start={begin},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=2',
                     '-af', f'adelay={round(delay*1000)}:all=1,apad', '-t', '15',
                     '-c:a', 'aac', '-b:a', '128k']
        args += ['-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','20',
                 '-movflags','+faststart', str(temp/'out.mp4')]
        subprocess.run(args, check=True)
        shutil.copyfile(temp/'out.mp4', out)
    print('Saved', out)
    if mode == 'live':
        print('Check the Telugu audio, amount and playback before sharing. No key is in the video.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--tour', action='store_true', help='Silent local product tour only. Not Checkpoint 2.')
    args = parser.parse_args()
    capture('tour' if args.tour else 'live')
