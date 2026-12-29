"""Create only the connected GramSetu release. Never include local credentials or data."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
from hashlib import sha256

ROOT = Path(__file__).resolve().parent.parent
APKS = ROOT / 'three APKs'
TARGET = APKS / 'GramSetu-Full-Pilot.zip'
SOURCES = [
    'web-test/src/*.js', 'web-test/src/*.css', 'web-test/private/*.cjs',
    'web-test/*.cjs', 'web-test/*.js', 'web-test/*.html', 'web-test/package.json', 'web-test/selenium_booking.py',
    'web-test/public/*.html', 'web-test/vendor/fflate.js', 'web-test/vendor/LICENSE-fflate',
    'web-test/vendor/india.txt.gz', 'web-test/vendor/GeoNames-README.txt',
    'web-launchers/build.sh', 'web-launchers/android/AndroidManifest.xml',
    'web-launchers/android/icon.svg', 'web-launchers/android/build-apk.sh',
    'three APKs/GramSetu-*.apk', 'three APKs/SHA256SUMS.txt',
    'render-gramsetu.yaml', 'ops/snapshot.sh', 'ops/package.py', 'ops/*.md', 'ops/*.cjs', 'ops/benchmarks.json',
    '.github/workflows/role-*.yml'
]

def build():
    files = {'START-HERE.md': APKS / 'README.md', 'three APKs/README.md': APKS / 'README.md'}
    for pattern in SOURCES:
        matches = sorted(ROOT.glob(pattern))
        if not matches:
            raise ValueError('Missing ' + pattern)
        for item in matches:
            if not item.is_file() or item.is_symlink() or ROOT not in item.resolve().parents:
                raise ValueError(item)
            files[item.relative_to(ROOT).as_posix()] = item
    if len([name for name in files if name.endswith('.apk')]) != 3:
        raise ValueError('Expected exactly three role packages')
    with ZipFile(TARGET, 'w') as output:
        for name, path in files.items():
            info = ZipInfo(name, (2026, 12, 29, 0, 0, 0))
            info.external_attr = (0o100755 if name.endswith('.sh') else 0o100644) << 16
            output.writestr(info, path.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=6)
    with ZipFile(TARGET) as output:
        assert output.testzip() is None
        print(len(output.namelist()), 'files', TARGET.stat().st_size, 'bytes')
    print(sha256(TARGET.read_bytes()).hexdigest(), TARGET.name)

if __name__ == '__main__':
    build()
