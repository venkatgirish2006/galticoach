"""Read the official 2025–26 master keys. Requires Python 3.10+, pypdf and curl.

From the project directory:
  python3 scripts/read-modern-keys.py --cache /tmp/gate-keys --out /tmp/official-keys.json

An adjacent *.audit.json records source digests and all withheld entries.
"""
import argparse
import hashlib
import json
import re
import subprocess
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

from pypdf import PdfReader

ROW = re.compile(r'^\s*(\d+)\s+(\d+)\s+(MCQ|MSQ|NAT)\s+([A-Za-z0-9-]+)\s+(.+?)\s+([12])\s*$')
NUMBER = r'[+-]?(?:\d+(?:\.\d*)?|\.\d+)'
NUMERIC = re.compile(rf'({NUMBER})\s+to\s+({NUMBER})', re.I)
SPECIAL_COUNTS = {'AR': 81, 'GE': 84, 'XL': 122}
# Confirmed in the organising institute's second official copy as well.
# Preserve this literal in the audit and withhold the row from automated scoring.
UNINTERPRETED = {(2026,'XH-C2','39'): 'A;B:D'}


def source_catalog(path):
    text = path.read_text()
    if path.suffix == '.js':
        text = text.split('const catalog =', 1)[1].lstrip()
        return json.JSONDecoder().raw_decode(text)[0]['papers']
    return json.loads(text)['papers']


def fetch(record, cache):
    url = record['key']
    parts = urlsplit(url)
    if parts.scheme != 'https' or parts.hostname != 'gate2027.iitm.ac.in':
        raise ValueError(f'Unexpected source host: {url}')
    file = cache / f"{record['year']}-{record['code']}.pdf"
    if not file.exists():
        temporary = file.with_suffix('.part')
        subprocess.run(['curl', '--fail', '--silent', '--show-error', '--location',
                        '--retry','2', '--max-time', '35', '--output', str(temporary), url], check=True)
        if not temporary.read_bytes().startswith(b'%PDF'):
            raise ValueError(f'Not a PDF at {url}')
        temporary.replace(file)
    return file


def answer_parts(kind, printed):
    result = []
    for option in re.split(r'\s+OR\s+', printed):
        if kind == 'NAT':
            match = NUMERIC.fullmatch(option)
            if match is None:
                raise ValueError(f'Unknown numeric range {option!r}')
            bounds = [float(num) if '.' in num else int(num) for num in match.groups()]
            if bounds[1] < bounds[0]:
                raise ValueError(f'Reversed range {option!r}')
            result.append(bounds)
        else:
            if not re.fullmatch(r'[A-D](?:\s*;\s*[A-D])*', option):
                raise ValueError(f'Unknown choice specification {option!r}')
            letters = re.findall('[A-D]', option)
            if len(set(letters)) != len(letters) or (kind == 'MCQ' and len(letters) != 1):
                raise ValueError(f'Inconsistent choice specification {option!r}')
            result.append(''.join(sorted(letters)))
    return result


def extract(record, cache):
    year, code = record['year'], record['code']
    path = fetch(record, cache)
    edition = f'{year}|{code}'
    result, excluded, seen, sessions = [], [], [], set()
    section_counts = Counter()
    by_type = Counter()
    alternative_rows = []
    pages = PdfReader(path).pages
    for page_number, page in enumerate(pages, start=1):
        text = page.extract_text(extraction_mode='layout')
        for line in text.splitlines():
            match = ROW.fullmatch(line)
            if not match:
                if re.match(r'^\s*\d+\s', line) or re.search(r'\b(MCQ|MSQ|NAT)\b', line):
                    raise ValueError(f'{edition} p{page_number}: unparsed row {line!r}')
                continue
            n, session, kind, section, printed, marks = match.groups()
            seen.append(int(n))
            sessions.add(session)
            section_counts[section] += 1
            if re.fullmatch(r'MTA\*?', printed):
                reason = 'Marks to all'
            elif UNINTERPRETED.get((year,code,n)) == printed:
                reason = 'Ambiguous delimiter in the published MSQ key'
            else:
                reason = None
            if reason:
                excluded.append({'n':n, 'section':section, 'type':kind, 'marks':int(marks),
                                 'page':page_number, 'printed':printed, 'reason':reason})
                continue
            answers = answer_parts(kind, printed)
            row = {'n':n, 'section':section, 'type':kind, 'marks':int(marks), 'answer':answers[0]}
            if len(answers) > 1:
                row['alternates'] = answers[1:]
                alternative_rows.append({'n':n,'section':section,'page':page_number,'printed':printed})
            result.append(row)
            by_type[kind] += 1
    # The published master keys use ascending, globally numbered question IDs,
    # including all option groups. Distinct sessions are distinct archive entries.
    expected = (175 if year == 2025 else 197) if code == 'XE' else SPECIAL_COUNTS.get(code,65)
    if seen != list(range(1,expected+1)) or len(sessions) != 1:
        raise ValueError(f'{edition}: question-number sequence or session differs; inspect PDF')
    report = {'edition':edition, 'session':next(iter(sessions)), 'source':record['key'],
              'sha256':hashlib.sha256(path.read_bytes()).hexdigest(), 'pages':len(pages),
              'publishedRows':len(seen),'scorableRows':len(result),'publishedBySection':section_counts,
              'scorableByType':by_type,'excluded':excluded,'multipleAcceptedAnswers':alternative_rows}
    return edition, result, report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive',type=Path,default=Path(__file__).resolve().parents[1]/'dist'/'gate-archive-data.js')
    parser.add_argument('--cache',type=Path,required=True)
    parser.add_argument('--out',type=Path,required=True)
    args = parser.parse_args()
    args.cache.mkdir(parents=True,exist_ok=True)
    args.out.parent.mkdir(parents=True,exist_ok=True)
    papers = [r for r in source_catalog(args.archive) if r['year'] in (2025,2026)]
    if Counter(r['year'] for r in papers) != {2025:38,2026:38}:
        raise ValueError('Expected 38 source editions in each of 2025 and 2026.')
    with ThreadPoolExecutor(max_workers=6) as workers:
        editions = dict()
        audits = dict()
        for name, rows, report in workers.map(lambda row: extract(row,args.cache), papers):
            if name in editions:
                raise ValueError(f'Duplicate edition {name}')
            editions[name] = rows
            audits[name] = report
    args.out.write_text(json.dumps(editions,ensure_ascii=False,separators=(',',':'))+'\n')
    args.out.with_suffix('.audit.json').write_text(json.dumps(audits,ensure_ascii=False,indent=2)+'\n')
    for year in [2025,2026]:
        records = [r for name,r in audits.items() if name.startswith(str(year)+'|')]
        print(year, 'editions',len(records),'published',sum(r['publishedRows'] for r in records),
              'scorable',sum(r['scorableRows'] for r in records),
              'excluded',sum(len(r['excluded']) for r in records),
              'alternative answers',sum(len(r['multipleAcceptedAnswers']) for r in records))


if __name__ == '__main__':
    main()
