"""Stage intended files first, then refresh the file index and package hashes."""
from pathlib import Path
import subprocess,json,hashlib,re
repo=Path(__file__).resolve().parents[1]
files=[x for x in subprocess.check_output(['git','ls-files','-z'],cwd=repo).decode('utf-8').split('\0') if x]
files=[n for n in files if n!='docs/SOURCE_MANIFEST.json']
index=['# Complete file index','','Every included source, guide and release artifact is linked below. See the root README key-file table for detailed roles; folder labels identify each fileâ€™s component. Private configs, recordings and installed dependencies are excluded.','','| File | Component |','|---|---|']
for n in sorted(files):
 group='/'.join(n.split('/')[:2]) if '/' in n else 'Repository documentation/configuration'
 index.append(f'| [{n}](../{n.replace(" ","%20")}) | {group} |')
index.append('| [docs/SOURCE_MANIFEST.json](SOURCE_MANIFEST.json) | Package checksums (excludes itself) |')
(repo/'docs/FILE_INDEX.md').write_text('\n'.join(index)+'\n',encoding='utf-8')
binary={'.docx','.pptx','.apk','.onnx','.pth','.rknn','.png','.jpg','.jpeg','.ttf','.stl','.zip','.gif','.ico','.pdf','.webm','.step','.stp','.3mf'}
manifest={}
for n in files:
 p=repo/n;data=p.read_bytes();manifest[n]=hashlib.sha256(data if p.suffix.lower() in binary else data.replace(b'\r\n',b'\n')).hexdigest()
(repo/'docs/SOURCE_MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'manifest_files':len(manifest),'largest_file_bytes':max((repo/n).stat().st_size for n in files)}))
