#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

for source in extension.js calendar.js calendarView.js panelClock.js prefs.js; do
    node --input-type=module --check < "$source"
done
for zone in Asia/Tehran America/New_York Pacific/Kiritimati UTC; do
    TZ="$zone" gjs -m tests/calendar.js
done

mkdir -p dist
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp extension.js calendar.js calendarView.js panelClock.js prefs.js metadata.json stylesheet.css LICENSE "$stage/"
mkdir "$stage/schemas"
cp schemas/*.gschema.xml "$stage/schemas/"
domain=$(python3 -c 'import json; print(json.load(open("metadata.json"))["gettext-domain"])')
for catalog in po/*.po; do
    lang=$(basename "$catalog" .po)
    target="$stage/locale/$lang/LC_MESSAGES"
    mkdir -p "$target"
    if command -v msgfmt >/dev/null; then
        msgfmt -o "$target/$domain.mo" "$catalog"
    else
        pybabel compile -l "$lang" -i "$catalog" -o "$target/$domain.mo"
    fi
done
gnome-extensions pack --force --out-dir=dist --extra-source=calendar.js \
    --extra-source=calendarView.js --extra-source=panelClock.js \
    --extra-source=locale --extra-source=LICENSE "$stage"
python3 - <<'PY'
import gettext
import io
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile

metadata = json.loads(Path('metadata.json').read_text())
if metadata['uuid'] != 'jalali-calendar@pourdaavar.github.io' or metadata['shell-version'] != ['48', '49', '50']:
    raise SystemExit('Unexpected extension UUID or untested GNOME version')
schema = metadata['settings-schema']
catalogs = {f"locale/{po.stem}/LC_MESSAGES/{metadata['gettext-domain']}.mo"
            for po in Path('po').glob('*.po')}
files = {'extension.js', 'calendar.js', 'calendarView.js', 'panelClock.js',
         'prefs.js', 'stylesheet.css', 'metadata.json',
         'LICENSE', f'schemas/{schema}.gschema.xml'}
archive = Path('dist') / (metadata['uuid'] + '.shell-extension.zip')
with ZipFile(archive) as bundle, TemporaryDirectory() as temp:
    names = [entry.filename for entry in bundle.infolist() if not entry.is_dir()]
    if sorted(names) != sorted(files | catalogs):
        raise SystemExit(f'Unexpected archive contents: {names}')
    for name in files:
        if bundle.read(name) != Path(name).read_bytes():
            raise SystemExit(f'Packaged file differs from source: {name}')
    for catalog in catalogs:
        translations = gettext.GNUTranslations(io.BytesIO(bundle.read(catalog)))
        if catalog.startswith('locale/fa/') and translations.gettext('Calendar') != 'تقویم':
            raise SystemExit('Missing Persian translation')
    bundle.extract(f'schemas/{schema}.gschema.xml', temp)
    run(['glib-compile-schemas', '--strict', '--dry-run', f'{temp}/schemas'], check=True)
print(f'Validated {archive}')
PY
