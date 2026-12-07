#!/usr/bin/env python3
"""Package the verified production tree and lightweight QA without duplicating it."""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parent.parent
RUNTIME_DIRS = ('assets', 'css', 'data', 'js')
RUNTIME_FILES = ('index.html', 'manifest.json', 'sw.js')
QA_DIRS = ('tests', 'tools', 'QA', 'results')
QA_FILES = ('package.json', 'REFACTOR_STATUS.md')
EXCLUDED_DIRS = {'.git', 'node_modules', '__pycache__', 'local', 'playwright-report', 'test-results'}
EXCLUDED_EXTS = {'.zip', '.diff', '.patch', '.log', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.ttf', '.woff', '.woff2', '.otf', '.pyc'}


def selected(directory, qa=False):
    for path in sorted((ROOT / directory).rglob('*')):
        parts = path.relative_to(ROOT).parts
        if not path.is_file() or any(p.startswith('.') or p in EXCLUDED_DIRS for p in parts):
            continue
        if path.is_symlink() or not path.resolve().is_relative_to(ROOT):
            raise SystemExit(f'Unsafe file: {path}')
        if qa and path.suffix.lower() in EXCLUDED_EXTS:
            continue
        yield path


def field(worker, name):
    return json.loads(re.search(r'^const ' + name + r' = (.*);$', worker, re.M).group(1))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist')
    args = parser.parse_args()
    version = re.search(r"\bVERSION\s*=\s*['\"]([^'\"]+)['\"]", (ROOT/'js/core/version.js').read_text()).group(1)
    if not re.fullmatch(r'\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?', version):
        raise SystemExit('Invalid release version')
    subprocess.run([sys.executable, str(ROOT/'tools/build-sw.py'), str(ROOT), '--check'], check=True)
    runtime = sorted([ROOT/p for p in RUNTIME_FILES] + [p for d in RUNTIME_DIRS for p in selected(d)])
    qa = sorted([ROOT/p for p in QA_FILES] + [p for d in QA_DIRS for p in selected(d, True)])
    runtime_names = {p.relative_to(ROOT).as_posix() for p in runtime}
    qa_names = {p.relative_to(ROOT).as_posix() for p in qa}
    if runtime_names & qa_names:
        raise SystemExit('QA duplicates runtime')
    if any(p.suffix.lower() in {'.ttf', '.otf', '.woff', '.woff2'} for p in runtime):
        raise SystemExit('Review font redistribution before packaging')
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in qa:
            z.write(p, p.relative_to(ROOT).as_posix())
    qa_name = f'BRIKS_v{version}_Control_de_Calidad.zip'
    args.output.mkdir(parents=True, exist_ok=True)
    output = args.output / f'BRIKS_Web_v{version}_Produccion.zip'
    with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in runtime:
            z.write(p, 'briks/' + p.relative_to(ROOT).as_posix())
        z.writestr(qa_name, buf.getvalue())
    with zipfile.ZipFile(output) as z:
        if z.testzip():
            raise SystemExit('Invalid production CRC')
        worker = z.read('briks/sw.js').decode('utf8')
        hashes = field(worker, 'INTEGRITY')
        if field(worker, 'VERSION') != version or set(field(worker, 'APP')) != set(hashes):
            raise SystemExit('Invalid SW manifest')
        if set(hashes) != {'./'+p for p in runtime_names-{'sw.js','assets/share.jpg'}}:
            raise SystemExit('Unexpected precache inventory')
        for name, expected in hashes.items():
            actual = 'sha256-' + base64.b64encode(hashlib.sha256(z.read('briks/'+name[2:])).digest()).decode('ascii')
            if actual != expected:
                raise SystemExit(f'Incorrect archived SHA-256: {name}')
        with zipfile.ZipFile(io.BytesIO(z.read(qa_name))) as q:
            if q.testzip() or set(q.namelist()) != qa_names:
                raise SystemExit('Invalid QA archive')
    print(f'{output}: {len(runtime)} runtime files, {len(hashes)} hashes, {len(qa)} QA files ({len(buf.getvalue())/1024:.1f} KiB). CRC OK.')


if __name__ == '__main__':
    main()
