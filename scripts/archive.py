"""Check ZIP boundaries before review. Only the preview is extracted."""
import stat, sys, unicodedata, zipfile, shutil
from pathlib import Path

def require(condition, reason):
    if not condition:
        raise ValueError(reason)

def verify(source, target=None):
    with zipfile.ZipFile(source) as archive:
        entries = archive.infolist()
        require(len(entries) <= 5000 and sum(i.file_size for i in entries) <= 256*1024**2, 'Archive exceeds review limits')
        names = set()
        for item in entries:
            path = item.filename.rstrip('/')
            parts = path.split('/')
            mode = stat.S_IFMT(item.external_attr >> 16)
            require(item.orig_filename == item.filename and mode in (0, stat.S_IFREG, stat.S_IFDIR)
                    and not item.flag_bits & 1 and '\\' not in path and ':' not in path
                    and not any(ord(c)<32 for c in path)
                    and not any(not p or p.startswith('.') or p.lower() in ('node_modules','cname') for p in parts), 'Unsafe ZIP entry')
            key = unicodedata.normalize('NFC', path).casefold()
            require(key not in names, 'Duplicate ZIP destination')
            names.add(key)
        if target:
            require(not names.intersection({'thumbnail.webp','release.json'}), 'Reserved deployment path')
            target.mkdir()
        for item in entries:
            if item.is_dir():
                continue
            with archive.open(item) as stream:
                if target:
                    dest = target / item.filename
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    with dest.open('xb') as out:
                        shutil.copyfileobj(stream, out)
                else:
                    root = Path(sys.argv[3]).resolve()
                    file = root / item.filename
                    require(file.resolve() == file and file.is_file(), 'Invalid project source')
                    require(stream.read() == file.read_bytes(), 'Source differs from project.zip')

if __name__ == '__main__':
    assets = Path(sys.argv[1])
    verify(assets / 'project.zip')
    verify(assets / 'preview.zip', Path(sys.argv[2]))
