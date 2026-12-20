#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

for source in extension.js calendar.js prefs.js; do
    node --input-type=module --check < "$source"
done
for zone in Asia/Tehran America/New_York Pacific/Kiritimati UTC; do
    TZ="$zone" gjs -m tests/calendar.js
done

mkdir -p dist
gnome-extensions pack --force --out-dir=dist --extra-source=calendar.js --extra-source=LICENSE .
python3 - <<'PY'
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile

metadata = json.loads(Path('metadata.json').read_text())
if metadata['uuid'] != 'jalali-calendar@pourdaavar.github.io' or metadata['shell-version'] != ['48', '49', '50']:
    raise SystemExit('Unexpected extension UUID or untested GNOME version')
schema = metadata['settings-schema']
files = {'extension.js', 'calendar.js', 'prefs.js', 'stylesheet.css', 'metadata.json',
         'LICENSE', f'schemas/{schema}.gschema.xml'}
archive = Path('dist') / (metadata['uuid'] + '.shell-extension.zip')
with ZipFile(archive) as bundle, TemporaryDirectory() as temp:
    names = [entry.filename for entry in bundle.infolist() if not entry.is_dir()]
    if sorted(names) != sorted(files):
        raise SystemExit(f'Unexpected archive contents: {names}')
    for name in files:
        if bundle.read(name) != Path(name).read_bytes():
            raise SystemExit(f'Packaged file differs from source: {name}')
    bundle.extract(f'schemas/{schema}.gschema.xml', temp)
    run(['glib-compile-schemas', '--strict', '--dry-run', f'{temp}/schemas'], check=True)
print(f'Validated {archive}')
PY
