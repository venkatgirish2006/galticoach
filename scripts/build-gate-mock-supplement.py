"""Complete the 2022–26 GATE answer rows omitted from the short-practice bank.

Run with the directory of official PDFs (YEAR/CODE/paper.pdf and key.pdf):
    python3 scripts/build-gate-mock-supplement.py /path/to/papers
Requires PyMuPDF and pypdf. Input PDFs are checked against the project's published key audit.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re

import pymupdf

import extract_gate_keys_2021_24 as historical

ROOT = Path(__file__).resolve().parents[1]


def parse_key(kind, raw):
    if raw in {"MTA", "MTA*"}:
        return {"answer": None, "allCredit": True}
    if kind == "NAT" and raw == "6 or greater than 6":
        return {"answer": [6, None], "keyText": raw}
    if kind == "MSQ" and raw == "A;B:D":
        return {"answer": None, "unresolved": True, "keyText": raw}
    answers = []
    for part in re.split(r"\s+OR\s+", raw, flags=re.IGNORECASE):
        answer = historical.parse_answer(kind, part)
        if answer is None and kind == "NAT" and re.fullmatch(historical.VALUE, part):
            answer = [float(part), float(part)]
        if answer is None:
            raise ValueError(f"Unrecognised {kind} key {raw!r}")
        if answer not in answers:
            answers.append(answer)
    result = {"answer": answers[0]}
    if len(answers) > 1:
        result["alternates"] = answers[1:]
    return result


def printed_rows(pdf, year, code):
    anchors = {}
    included = None
    if year == 2022 and code in historical.EMBEDDED:
        anchors = dict(historical.EMBEDDED[code][1])
        included = {page + offset for page in anchors for offset in range(2)}
    elif (year, code) in {(2022, "ME"), (2022, "GG"), (2023, "XH")}:
        for _, title, page in pdf.get_toc():
            label = title.upper()
            if year == 2023:
                match = re.fullmatch(r"XH_(C[1-6])_ANS_GATE2023", label)
            else:
                match = re.fullmatch(code + r"([12])_2022", label)
            if match:
                anchors[page] = code + "-" + match[1]
        if len(anchors) != (6 if code == "XH" else 2):
            raise ValueError(f"Missing answer-key session bookmarks for {year} {code}")
    result = {}
    group = ""
    for page in pdf:
        page_number = page.number + 1
        if included is not None and page_number not in included:
            continue
        group = anchors.get(page_number, group)
        for line in page.get_text(sort=True).splitlines():
            collapsed = " ".join(line.split())
            match = historical.ROW.fullmatch(collapsed)
            if not match:
                continue
            n, _, kind, section, raw, marks = match.groups()
            if group and group != section:
                section = group + " · " + section
            if (section, n) in result:
                raise ValueError(f"Duplicate question {year} {code} {section} {n}")
            result[section, n] = dict(n=n, section=section, type=kind, marks=int(marks), answer=raw)
    return result


def build(directory):
    supplement = {}
    for audit in ("key-audit-2021-24.json", "key-audit-2025-26.json"):
        for edition, info in json.loads((ROOT / "data" / audit).read_text()).items():
            year_str, code = edition.split("|")
            year = int(year_str)
            omitted = info["excluded"]
            if year == 2021 or not omitted:
                continue
            embedded = year == 2022 and code in historical.EMBEDDED
            pdf = directory / year_str / code / ("paper.pdf" if embedded else "key.pdf")
            if hashlib.sha256(pdf.read_bytes()).hexdigest() != info["sha256"]:
                raise ValueError(f"Source PDF changed for {edition}")
            with pymupdf.open(pdf) as document:
                printed = printed_rows(document, year, code)
            recovered = []
            for excluded in omitted:
                row = printed[excluded["section"], excluded["n"]].copy()
                source = row.pop("answer")
                if source != excluded.get("printed", excluded.get("sourceAnswer")):
                    raise ValueError(f"Source row changed for {edition}: {row}")
                row.update(parse_key(row["type"], source))
                recovered.append(row)
            supplement[edition] = recovered
    return supplement


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("papers", type=Path)
    parser.add_argument("--out", type=Path, default=ROOT / "dist/gate-mock-supplement.js")
    args = parser.parse_args()
    recovered = build(args.papers)
    payload = json.dumps(recovered, separators=(",", ":"), ensure_ascii=False)
    args.out.write_text(
        "// Published final key entries, including full-credit questions and alternative answers.\n"
        "(function () {\n  const rows = " + payload + ";\n"
        "  if (typeof window !== 'undefined') window.GaltiGateMockSupplement = rows;\n"
        "  if (typeof module !== 'undefined') module.exports = rows;\n})();\n"
    )
    print(f"Verified {sum(map(len, recovered.values()))} additional rows in {len(recovered)} editions.")
