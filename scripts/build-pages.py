#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Package static files and their matching preferred sources, using only Python's standard library.

Copyright (c) 2026 CORE One Community Guide contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
IN THE SOFTWARE.

This notice applies only to this packaging script. Input assets retain their separate terms.
"""
from pathlib import Path, PurePosixPath
import argparse, gzip, hashlib, json, shutil, zipfile

GEOMETRY = {'.glb', '.stl', '.bin', '.gz', '.f64'}
PREFERRED_GEOMETRY_SOURCE = {'source/side-ir-service/geometry/M2x8-source.stl', 'source/fe-harness-runtime/inputs/terminal2.bin', 'source/fe-harness-runtime/inputs/terminal4-index.bin', 'source/fe-harness-runtime/inputs/terminal4-normal.bin', 'source/fe-harness-runtime/inputs/terminal4-position.bin', 'source/fe-harness-runtime/inputs/wire12.bin', 'source/fe-harness-runtime/inputs/wire34.bin'}
PREFERRED_GEOMETRY_SOURCE.update(['source/edition-gen2/official-gpl/C1+_FILAMENT_SENSOR_BODY_R2.stl', 'source/edition-gen2/official-gpl/C1+_UPG_VENT_BLOCK_R1-A.stl', 'source/edition-gen2/official-gpl/Cable-clip-R1.stl', 'source/edition-gen2/official-gpl/Expansion-joint-asembly-tool-R1.stl', 'source/edition-gen2/official-gpl/GT1.5-pulley-offset-tool_R1.stl', 'source/edition-gen2/official-gpl/Nozzle-wiper-holder-R1.stl', 'source/edition-gen2/official-gpl/c1+-filament-sensor-lever-r1.stl', 'source/edition-gen2/official-gpl/c1+-filament-sensor-switch-r1.stl', 'source/edition-gen2/official-gpl/c1_filament_sensor_cover_r1.stl', 'source/edition-gen2/official-gpl/c1_printhead_cover_right_lever_r1.stl', 'source/edition-gen2/official-gpl/puck-universal-r1.stl'])
PRIVATE = {'.git', '.github', '.local', '.codex', '.venv', 'venv', 'research',
           'node_modules', '__pycache__', '.pages-build'}
ROOT_FILES = {'.gitattributes', '.gitignore', 'README.md', 'LICENSES.md',
              'ATTRIBUTION.md', 'ASSET-LICENSE-INDEX.json', 'FILE-MANIFEST.json',
              'package.json', 'server.mjs'}
SOURCE_LINK = '<p data-no-translate><a href="./source.zip">ソース / Source / Zdroj / Quelltext (ZIP)</a></p>\n'

def sha(data):
    return hashlib.sha256(data).hexdigest()

def archive_path(name):
    p = PurePosixPath(name)
    if not name or p.is_absolute() or '..' in p.parts or '\\' in name:
        raise ValueError('Unsafe manifest path')
    return p

def source_eligible(name):
    p = archive_path(name)
    if any(x in PRIVATE or x.startswith('.env') for x in p.parts):
        return False
    if p.suffix.lower() in {'.pyc', '.pyo'}:
        return False
    if p.suffix.lower() in GEOMETRY and name not in PREFERRED_GEOMETRY_SOURCE:
        return False
    return name in ROOT_FILES or p.parts[0] in {'dist', 'scripts', 'source'}

def verified_files(root):
    data = json.loads((root / 'FILE-MANIFEST.json').read_bytes())
    rows = data['files']
    result = {}
    for row in rows:
        name = row['path']
        p = archive_path(name)
        if name in result or name == 'FILE-MANIFEST.json':
            raise ValueError('Duplicate/self manifest entry')
        target = root.joinpath(*p.parts)
        if target.is_symlink() or any(x.is_symlink() for x in target.parents if x != root.parent):
            raise ValueError('Linked files are not supported')
        b = target.read_bytes()
        if len(b) != row['bytes'] or sha(b) != row['sha256']:
            raise ValueError('Manifest mismatch: ' + name)
        result[name] = b
    result['FILE-MANIFEST.json'] = (root / 'FILE-MANIFEST.json').read_bytes()
    # The whitelist and manifest jointly prevent untracked workspace content
    # from entering the source archive or the static output.
    if not {'dist/index.html', 'dist/credits.html', 'LICENSES.md'} <= result.keys():
        raise ValueError('Missing static entry point or notices')
    return result

def write_zip(target, files):
    with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for name in sorted(files):
            info = zipfile.ZipInfo(name, (2000, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            z.writestr(info, files[name], compresslevel=6)

def add_transfer_copies(web):
    # Retain the original assets for direct links, source builds and fallback.
    # Only compress data already present in the verified public distribution.
    entry = 'packed-binary.js'
    marker = b'const packs={};'
    if web[entry].count(marker) != 1:
        raise ValueError('Missing asset catalogue marker')
    # These small component descriptors are needed before geometry can be
    # assembled. Read only manifest-verified, public assets, keeping their
    # original URL available for source checkouts and older viewers.
    metadata = {}
    for path in (
        'assets/corexy/manifest.json',
        'assets/door/manifest.json',
        'assets/hotend/meshes.json',
        'assets/j13/cad.json',
        'assets/loaded-curved/contact-parameters.json',
        'assets/loaded-curved/manifest.json',
        'assets/loaded-curved/stock.json',
        'assets/molex/cad.json',
        'assets/nextruder/loveboard.json',
        'assets/nextruder/official-meshes.json',
        'assets/nextruder/print-fan-fixing.json',
        'assets/nextruder/printhead-covers.json',
        'assets/xlcd/manifest.json',
    ):
        raw = web[path].decode('utf-8')
        json.loads(raw)
        metadata[path] = raw
    packs = {'metadata': metadata}
    prefixes = ('assets/nextruder/', 'assets/sensor/', 'assets/molex/', 'assets/corexy/',
                'assets/hotend/', 'assets/loaded-curved/', 'cable-assembly/native/models/', 'assets/door/',
                'assets/xy-mount/', 'assets/upgrade/', 'assets/hardware/', 'assets/j13/',
                'assets/fe-harness/', 'assets/fe-receptacles/',
                'cable-assembly/boundary/frozen-boundary-v1/')
    for path, raw in sorted(web.items()):
        supported = path.startswith(prefixes) and path.endswith(('.stl', '.glb', '.bin'))
        routing = path in ('cable-assembly/boundary/frozen-boundary-v1/material.json',
                           'cable-assembly/event-fe.bin', 'assets/fe-harness/rest-data.json')
        if not (supported or routing) or len(raw) < 32768:
            continue
        packed = gzip.compress(raw, compresslevel=6, mtime=0)
        if len(packed) > len(raw) * .85:
            continue
        digest = sha(raw)
        if gzip.decompress(packed) != raw:
            raise ValueError('Geometry round trip failed for ' + path)
        packs[path] = [digest, len(raw)]
        web['assets/transfer/' + digest + '.gz'] = packed
    table = json.dumps(packs, ensure_ascii=True, separators=(',', ':')).encode()
    web[entry] = web[entry].replace(marker, b'const packs=' + table + b';')


def build(root, output):
    root = root.resolve()
    output = output.resolve()
    if output == root or root.is_relative_to(output):
        raise ValueError('Output cannot contain or replace the project')
    if any(output.is_relative_to(root / n) for n in ['dist', 'scripts', 'source', '.github']):
        raise ValueError('Output cannot replace source or input assets')
    files = verified_files(root)
    web = {n[5:]: b for n, b in files.items() if n.startswith('dist/')}
    add_transfer_copies(web)
    expected = set(web) | {'source.zip', '.nojekyll'}
    if output.exists():
        if output.is_symlink() or any(p.is_symlink() for p in output.rglob('*')):
            raise ValueError('Linked output is not supported')
        old = {p.relative_to(output).as_posix() for p in output.rglob('*') if p.is_file()}
        if old - expected:
            raise ValueError('Output contains unrelated/stale files; choose a fresh directory')
    source = {n: b for n, b in files.items() if source_eligible(n)}
    source_index = {'algorithm': 'SHA-256', 'selfExcluded': 'SOURCE-ARCHIVE-MANIFEST.json',
                    'files': [{'path': n, 'bytes': len(b), 'sha256': sha(b)}
                              for n, b in sorted(source.items())],
                    'prebuiltGeometryExtensionsAvailableAtSite': sorted(GEOMETRY)}
    source['SOURCE-ARCHIVE-MANIFEST.json'] = (json.dumps(source_index, ensure_ascii=False, indent=2) + '\n').encode()
    output.mkdir(parents=True, exist_ok=True)
    for name, b in sorted(web.items()):
        q = output / name
        q.parent.mkdir(parents=True, exist_ok=True)
        q.write_bytes(b)
    credit = output / 'credits.html'
    text = credit.read_text(encoding='utf-8')
    if text.count('</body>') != 1 or SOURCE_LINK in text:
        raise ValueError('Expected one unmodified source-page body')
    credit.write_bytes(text.replace('</body>', SOURCE_LINK + '</body>').encode())
    (output / '.nojekyll').write_bytes(b'')
    write_zip(output / 'source.zip', source)
    return {'sourceFiles': len(files), 'webFiles': len(web), 'pagesFiles': len(expected),
            'sourceArchiveFiles': len(source), 'sourceZipBytes': (output / 'source.zip').stat().st_size,
            'sourceZipSha256': sha((output / 'source.zip').read_bytes())}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    target = args.output if args.output else args.root / '.pages-build'
    print(json.dumps(build(args.root, target)))
