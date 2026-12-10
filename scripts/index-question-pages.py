"""Build GaltiGatePages from official GATE paper PDFs using PyMuPDF and curl.

From the project root, run:
  python3 scripts/index-question-pages.py --catalog ../pastpapers.json --cache ../questions --out dist/gate-pages.js

The checked-in asset contains only edition IDs, question numbers, and 1-based PDF
page numbers. The scan rejects range headings and leaves repeated question numbers
unmapped. A JSON catalog or the project's gate-archive-data.js may be supplied.
"""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit

import pymupdf

QUESTION = re.compile(r'^\s*Q\s*[.]\s*(\d{1,3})(?!\d)\s*[.)]?\s*(.*)$', re.I)
RANGE = re.compile(r'^\s*(?:(?:[-–—~]|to|and|through|&)\s*(?:Q\s*[.]?\s*)?\d|(?:carry|carries)\b)', re.I)
MAX_BYTES = 45 * 1024 * 1024


def catalog_records(path):
    raw = path.read_text()
    if path.suffix == '.js':
        marker = 'const catalog = '
        raw = raw[raw.index(marker) + len(marker):]
        data, _ = json.JSONDecoder().raw_decode(raw)
    else:
        data = json.loads(raw)
    return sorted(data['papers'], key=lambda item: -item['year'])


def fetch(record, cache):
    path = cache / (str(record['year']) + '-' + record['code'] + '.pdf')
    parsed = urlsplit(record['url'])
    if parsed.scheme != 'https' or parsed.hostname != 'gate2027.iitm.ac.in':
        raise ValueError('unexpected download host')
    if not re.fullmatch(r'[A-Z0-9-]+', record['code']):
        raise ValueError('unexpected edition code')
    if not path.exists():
        temp = path.with_suffix('.part')
        try:
            subprocess.run(['curl', '-fsSL', '--retry', '1', '--connect-timeout', '8',
                            '--max-time', '100', '--max-filesize', str(MAX_BYTES),
                            '--output', str(temp), record['url']], check=True,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            with temp.open('rb') as stream:
                if stream.read(4) != b'%PDF':
                    raise ValueError('unexpected response format')
            temp.replace(path)
        finally:
            temp.unlink(missing_ok=True)
    return path


def labels_on_page(page):
    """Read the left question-number column even if the stem sits half a line higher."""
    words = page.get_text('words')
    for word in words:
        x0, y0, _, y1, text = word[:5]
        if x0 > page.rect.width * 0.20 or not text.upper().startswith('Q'):
            continue
        # Account for split labels (Q. 11) and recognise range headings from the
        # neighbouring words, without treating a second number in the heading as a question.
        middle = (y0 + y1) / 2
        neighbours = sorted((w for w in words if abs((w[1] + w[3])/2 - middle) <= 2.5), key=lambda w: w[0])
        if not neighbours or neighbours[0][:5] != word[:5]:
            continue
        line = ' '.join(w[4] for w in neighbours)
        match = QUESTION.match(line)
        if match and not RANGE.match(match[2]):
            number = int(match[1])
            if 0 < number <= 250:
                yield number


def question_pages(path):
    candidates = defaultdict(set)
    with pymupdf.open(path) as doc:
        if doc.needs_pass:
            return {}
        for pg, page in enumerate(doc, start=1):
            for number in labels_on_page(page):
                candidates[number].add(pg)
    # A numbering restart points to a compiled or section-local paper. An edition-
    # wide jump could open a different section with the same question number.
    if sum(len(pages) > 1 for pages in candidates.values()) >= 3:
        return {}
    unique = [(n, next(iter(pages))) for n, pages in sorted(candidates.items()) if len(pages) == 1]
    # Withhold both ends of any inversion in the printed question sequence.
    clean = {}
    for i, (number, pg) in enumerate(unique):
        if any(earlier > pg for _, earlier in unique[:i]) or any(later < pg for _, later in unique[i+1:]):
            continue
        clean[str(number)] = pg
    return clean


def index_one(args):
    item, cache = args
    edition = str(item['year']) + '|' + item['code']
    try:
        return edition, question_pages(fetch(item, cache)), ''
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        return edition, {}, str(error)


def write_index(out, maps):
    code = '/* Official question numbers and 1-based PDF page offsets. */\n(function () {\n'
    code += '  const pages = ' + json.dumps(maps, sort_keys=True, separators=(',', ':')) + ';\n'
    code += "  if (typeof window !== 'undefined') window.GaltiGatePages = pages;\n"
    code += "  if (typeof module !== 'undefined' && module.exports) module.exports = pages;\n})();\n"
    temp = out.with_suffix('.new')
    temp.write_text(code)
    temp.replace(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--catalog', type=Path, default=Path('dist/gate-archive-data.js'))
    parser.add_argument('--cache', type=Path, required=True)
    parser.add_argument('--out', type=Path, default=Path('dist/gate-pages.js'))
    parser.add_argument('--workers', type=int, choices=range(1, 5), default=4)
    parser.add_argument('--years', type=int, nargs='+')
    parser.add_argument('--cached-only', action='store_true', help='Reindex downloaded PDFs without network access.')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    items = catalog_records(args.catalog)
    if args.years:
        items = [item for item in items if item['year'] in args.years]
    if args.cached_only:
        items = [item for item in items if (args.cache / (str(item['year']) + '-' + item['code'] + '.pdf')).is_file()]
    maps = {}
    pages_by_year = Counter()
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        for i, (edition, pages, failure) in enumerate(pool.map(index_one, [(item,args.cache) for item in items]), start=1):
            if pages:
                maps[edition] = pages
                pages_by_year[edition[:4]] += len(pages)
            if failure:
                print(edition, failure, flush=True)
            if i % 15 == 0 or i == len(items):
                write_index(args.out, maps)
                print(f'{i}/{len(items)} processed, {len(maps)} editions, {sum(pages_by_year.values())} offsets', flush=True)
    print('Offsets by year:', dict(sorted(pages_by_year.items(), reverse=True)), flush=True)


if __name__ == '__main__':
    main()
