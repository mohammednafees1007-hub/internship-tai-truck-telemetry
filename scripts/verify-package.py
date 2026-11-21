"""Verify tracked package hashes and the included APK (stdlib only)."""
from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parents[1]
def canonical(path):
    data=path.read_bytes()
    return data if path.suffix.lower() in {'.docx','.pptx','.apk','.onnx','.pth','.rknn','.png','.jpg','.jpeg','.ttf','.stl','.zip','.gif','.ico','.pdf','.webm','.step','.stp','.3mf'} else data.replace(b'\r\n',b'\n')
manifest=json.loads((root/'docs/SOURCE_MANIFEST.json').read_text(encoding='utf-8'))
for name,expected in manifest.items():
    path=root/name
    assert path.name not in {'.pairing-token','.relay-reader-token','.env','config.yaml','relay-config.json'}, f'Private runtime file: {name}'
    assert not {'.private','signing','node_modules','.venv'}.intersection(path.relative_to(root).parts), f'Private/dependency path: {name}'
    assert path.suffix.lower() not in {'.p12','.jks','.keystore','.key'}, f'Private key: {name}'
    assert path.is_file(), f'Missing: {name}'
    assert hashlib.sha256(canonical(path)).hexdigest()==expected, f'Changed: {name}'
apk=root/'releases/android/PiGPS.apk'
assert hashlib.sha256(apk.read_bytes()).hexdigest()=='2edf8e4b74f8d9cd63fa5cb6e90bbc82f10ab944a7b956ec26e56a71f05cf6c1'
print(f'Package verified: {len(manifest)} source/artifact hashes; APK checksum matches.')
