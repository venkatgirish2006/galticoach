"""Build the static GitHub Pages site with verified GATE papers and answer keys."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
ROUTE = re.compile(r"/exam-file/(\d{4})/([A-Z0-9-]+)/(paper|key)")
OFFICIAL_DOWNLOADS = "https://gate2027.iitm.ac.in/static/doc/download/"


def paper_files():
    hashes = json.loads((ROOT / "server/exam-hashes.json").read_text())
    sources = json.loads((ROOT / "server/exam-files.json").read_text())
    if hashes.keys() != sources.keys() or not hashes:
        raise ValueError("Paper source URLs and checksum records do not match.")
    files = {}
    for route, record in hashes.items():
        match = ROUTE.fullmatch(route)
        url = sources[route]
        if not match or not url.startswith(OFFICIAL_DOWNLOADS):
            raise ValueError(f"Unexpected paper route or source: {route}")
        year, code, kind = match.groups()
        files[f"papers/{year}/{code}/{kind}.pdf"] = (url, record)
    return files


def verify_file(path, record):
    if path.stat().st_size != record["size"]:
        raise ValueError(f"Unexpected size for {path}.")
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    if digest != record["sha256"]:
        raise ValueError(f"SHA-256 mismatch for {path}.")


def unpack_library(archive_path, files, site):
    with ZipFile(archive_path) as archive:
        names = [entry.filename for entry in archive.infolist() if not entry.is_dir()]
        if len(names) != len(files) or set(names) != files.keys():
            raise ValueError("Release ZIP does not contain the expected paper and key files.")
        for name, (_, record) in files.items():
            if archive.getinfo(name).file_size != record["size"]:
                raise ValueError(f"Unexpected ZIP entry size for {name}.")
            output = site / name
            output.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(name) as source, output.open("wb") as dest:
                shutil.copyfileobj(source, dest)
            verify_file(output, record)


def fetch_library(files, site):
    def fetch(item):
        name, (url, record) = item
        output = site / name
        output.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run([
            "curl", "--fail", "--silent", "--show-error", "--location",
            "--proto", "=https", "--proto-redir", "=https", "--connect-timeout", "15",
            "--max-time", "210", "--retry", "2", "--retry-all-errors",
            "--max-filesize", str(record["size"]), "--output", str(output), url,
        ], check=True)
        verify_file(output, record)

    with ThreadPoolExecutor(max_workers=4) as workers:
        for _ in workers.map(fetch, files.items()):
            pass


def build(out, archive):
    out = out.resolve()
    if out == ROOT or out in ROOT.parents or out.is_relative_to(DIST):
        raise ValueError("--out must be a dedicated output directory outside dist.")
    if out.exists() and any(out.iterdir()) and not (out / "paper-service.json").is_file():
        raise ValueError(f"Refusing to replace a non-build directory: {out}")
    out.parent.mkdir(parents=True, exist_ok=True)
    files = paper_files()
    with TemporaryDirectory(prefix=".pages-build-", dir=out.parent) as temp:
        stage = Path(temp) / "site"
        shutil.copytree(DIST, stage, ignore=shutil.ignore_patterns("server", "library-import.html", "library-import.js"))
        if archive:
            unpack_library(archive, files, stage)
        else:
            fetch_library(files, stage)
        (stage / "paper-service.json").write_text('{"staticPapers":true}\n')
        (stage / ".nojekyll").touch()
        previous = Path(temp) / "previous"
        if out.exists():
            out.rename(previous)
        try:
            stage.rename(out)
        except OSError:
            if previous.exists():
                previous.rename(out)
            raise
    size = sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
    print(f"Built {out} with {len(files)} verified PDFs. Total {size:,} bytes.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--paper-zip", type=Path, help="The official GaltiCoach paper library release ZIP.")
    source.add_argument("--fetch-official", action="store_true", help="Fetch the recorded original PDFs from IIT Madras.")
    args = parser.parse_args()
    build(args.out, args.paper_zip)
