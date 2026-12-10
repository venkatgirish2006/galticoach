"""Extract 2022–24 official keys, supplementing 2021 with visually checked rows.

Run with Python 3, pypdf and curl:
  python scripts/extract_gate_keys_2021_24.py catalog.json cache/ output.json
The input is a JSON object with a papers list containing year, code and official key URL.
The cache retains only the necessary historical answer keys. Scan transcriptions are bound to
specific PDF digests. The script reports every omitted row or paper in a sibling audit file.
"""
import argparse
import collections
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import subprocess

from pypdf import PdfReader


ROW = re.compile(r'^(\d+) (\d+) (MCQ|MSQ|NAT) ([A-Za-z0-9-]+) (.+?) ([12])$')
VALUE = r'[+-]?(?:\d+(?:\.\d*)?|\.\d+)'
RANGE = re.compile(rf'({VALUE})\s+to\s+({VALUE})', re.I)
SOURCE_HOST = 'https://gate2027.iitm.ac.in/static/doc/download/'


def parse_answer(kind, raw):
    if kind == 'MCQ':
        return raw if re.fullmatch('[A-D]', raw) else None
    if kind == 'MSQ':
        if not re.fullmatch(r'[A-D](?:\s*[,;.]\s*[A-D])*', raw):
            return None
        letters = re.findall('[A-D]', raw)
        return ''.join(sorted(letters)) if len(set(letters)) == len(letters) else None
    raw = re.sub(r'[−–]\s*', '-', raw)
    bounds = RANGE.fullmatch(raw)
    if bounds:
        lo, hi = map(float, bounds.groups())
        if lo <= hi:
            return [lo, hi]
    return None


# Page numbers refer to the printed PDF viewer pages, starting at one for this table.
# The complete question PDFs include the official keys immediately after each original set.
EMBEDDED = {
    'CE': ('e05028402f84652bf039b52995ae13217d835870da1c816fea927e8404bdfccd',
           [(44, 'CE-1'), (87, 'CE-2')]),
    'XH': ('a8d04e55762d336c628ec3fa4185e6f912f46e7f5a11e04278ac5386bd961377',
           [(43, 'XH-C1'), (89, 'XH-C2'), (135, 'XH-C3'), (178, 'XH-C4'), (216, 'XH-C5'), (259, 'XH-C6')])
}


def print_rows(reader, year, code, omitted, embedded=None):
    grouped = (year == 2022 and code in ('ME', 'GG')) or (year == 2023 and code == 'XH')
    sections = {}
    if grouped:
        for bookmark in reader.outline:
            if isinstance(bookmark, list):
                continue
            label = bookmark.title.upper()
            if code == 'XH':
                match = re.fullmatch(r'XH_(C[1-6])_ANS_GATE2023', label)
                label = 'XH-' + match[1] if match else None
            else:
                match = re.fullmatch(code + r'([12])_2022', label)
                label = code + '-' + match[1] if match else None
            if label:
                sections[reader.get_destination_page_number(bookmark)] = label
        if len(sections) != (6 if code == 'XH' else 2) or 0 not in sections:
            raise ValueError(f'Unexpected bookmark layout for {year} {code}')
    rows = []
    seen = set()
    numbers = collections.defaultdict(list)
    group = ''
    if embedded:
        sections = {first - 1: label for first, label in embedded}
        pages = [(i, reader.pages[i]) for first, label in embedded for i in (first - 1, first)]
    else:
        pages = enumerate(reader.pages)
    for page_index, page in pages:
        group = sections.get(page_index, group)
        lines = (page.extract_text(extraction_mode='layout') or '').splitlines()
        if not any(ROW.fullmatch(' '.join(line.split())) for line in lines):
            raise ValueError(f'Unreadable key page {page_index+1} in {year} {code}')
        for line in lines:
            line = ' '.join(line.split())
            match = ROW.fullmatch(line)
            if not match:
                if re.match(r'^\d+ \d+ ', line):
                    raise ValueError(f'Unparsed row in {year} {code}: {line}')
                continue
            n, session, kind, section, raw, marks = match.groups()
            numbers[group].append(int(n))
            if group and group != section:
                section = group + ' · ' + section
            if (section, n) in seen:
                raise ValueError(f'Duplicate row {year} {code} {section} {n}')
            seen.add((section, n))
            answer = parse_answer(kind, raw)
            if answer is None:
                omitted.append({'section': section, 'n': n, 'sourceAnswer': raw})
                continue
            rows.append({'n': n, 'section': section, 'type': kind, 'marks': int(marks), 'answer': answer})
    for group, sequence in numbers.items():
        if not sequence or len(sequence) < 65 or sequence != list(range(1, len(sequence)+1)):
            raise ValueError(f'Unexpected numbering in {year} {code} {group}')
    return rows


def extract(paper, cache, manual):
    year, code = int(paper['year']), paper['code']
    key = f'{year}|{code}'
    if not re.fullmatch(r'[A-Z]{2}(?:-[A-Z0-9]+)?', code):
        raise ValueError('Unexpected paper code')
    if not paper['key'].startswith((SOURCE_HOST + str(year) + '/', SOURCE_HOST + 'Answer_keys' + str(year) + '/')):
        raise ValueError('Expected an official IIT Madras key URL')
    doc_url = paper['key']
    embedded = EMBEDDED.get(code) if year == 2022 else None
    if embedded:
        doc_url = paper['url']
        if not doc_url.startswith(SOURCE_HOST + '2022/'):
            raise ValueError('Expected the official combined question/key document')
    path = cache / (f'{code}-2022-questions.pdf' if embedded else f'{year}_{code}.pdf')
    if not path.exists():
        partial = path.with_suffix('.tmp')
        subprocess.run(['curl', '-fsSL', '--retry', '2', '--max-time', '120', doc_url, '-o', str(partial)], check=True)
        partial.replace(path)
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    omitted = []
    if year == 2021:
        data = manual.get(code, {})
        if data and digest != data['sha256']:
            raise ValueError(f'Source scan for {code} changed')
        rows = data.get('rows', [])
        omitted.append('Only individually reviewed rows from this scanned final key appear.')
    else:
        if embedded and digest != embedded[0]:
            raise ValueError(f'The bookmarked embedded answer source for {code} changed')
        rows = print_rows(PdfReader(path), year, code, omitted, embedded[1] if embedded else None)
    return key, rows, {'sha256': digest, 'keySource': doc_url, 'graded': len(rows), 'excluded': omitted}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ['catalog', 'cache', 'output']:
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    inputs = [r for r in json.loads(args.catalog.read_text())['papers'] if 2021 <= int(r['year']) <= 2024]
    args.cache.mkdir(parents=True, exist_ok=True)
    manual = json.loads(Path(__file__).with_name('gate_2021_reviewed.json').read_text())
    result, audit = {}, {}
    with ThreadPoolExecutor(max_workers=6) as pool:
        for key, rows, evidence in pool.map(lambda p: extract(p, args.cache, manual), inputs):
            result[key], audit[key] = rows, evidence
    args.output.write_text(json.dumps(result, separators=(',', ':'), ensure_ascii=False) + '\n')
    args.output.with_suffix('.audit.json').write_text(json.dumps(audit, indent=2, ensure_ascii=False) + '\n')
    for year in (2024, 2023, 2022, 2021):
        sizes = [len(rows) for key, rows in result.items() if key.startswith(str(year) + '|')]
        print(year, 'papers with marked rows:', sum(n > 0 for n in sizes), '/', len(sizes), 'rows:', sum(sizes))


if __name__ == '__main__':
    main()
