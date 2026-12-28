"""Build the test packages. Each role has a separate identity and icon."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json,shutil,sys,subprocess
here=Path(__file__).resolve().parent
root=here.parent
dest=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'three APKs'
dest.mkdir(parents=True,exist_ok=True)
origins=json.loads((root/'origins.json').read_text())
for role,color in [('customer','#075643'),('provider','#93431c'),('admin','#354276')]:
    origin=origins.get(role,'https://gramsetu.invalid')
    assert origin.startswith('https://') and all(ch.isalnum() or ch in ':/-.' for ch in origin)
    with TemporaryDirectory() as build:
        app=Path(build)/'android'
        app.mkdir()
        shutil.copyfile(root/'dist'/(role+('-hosted' if role in origins else '')+'.html'),app.parent/'index.html')
        for src in ['FieldActivity.java','AndroidManifest.xml','build-apk.sh','icon.svg']:
            text=(here/src).read_text().replace('APP_ORIGIN',origin).replace('ROLE',role).replace('LABEL',role.title()).replace('#075643',color)
            if role!='customer' and src=='AndroidManifest.xml':
                text='\n'.join(line for line in text.splitlines() if '_LOCATION' not in line and not (role=='admin' and 'RECORD_AUDIO' in line))+'\n'
            (app/src).write_text(text)
        subprocess.run(['bash','build-apk.sh',str(dest/('GramSetu-'+role.title()+'.apk'))],cwd=app,check=True)
