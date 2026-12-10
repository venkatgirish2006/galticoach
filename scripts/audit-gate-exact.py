"""Screen a checksummed GATE PDF archive and validate the hand-reviewed reference list.

Requires Python 3.11+ and PyMuPDF. Run from the repository, for example:
  python3 scripts/audit-gate-exact.py --papers /path/to/verified/papers
Only source references and counts are written to standard output.
"""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
import hashlib
import importlib.util
import json
from pathlib import Path
import re

import pymupdf

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("recurrence", ROOT / "scripts/index-recurrence.py")
recurrence = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recurrence)


def digest(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def inspect(paper):
    return [(str(n), page, hashlib.sha256(exact.encode()).hexdigest())
            for n, page, _, exact in recurrence.pages_and_blocks(paper) if exact]


def audit(papers, workers):
    data = recurrence.load_js_or_json(ROOT / "dist/gate-repeat-evidence.js")
    manifest = json.loads((ROOT / "server/exam-hashes.json").read_text())
    printed = recurrence.load_js_or_json(ROOT / "dist/official-keys.js")
    files = sorted(papers.glob("*/*/paper.pdf"))
    expected = {route for route in manifest if route.endswith("/paper")}
    routes = ["/exam-file/" + "/".join(p.relative_to(papers).parts[:2]) + "/paper" for p in files]
    if set(routes) != expected:
        raise ValueError("Supply the complete archived papers directory.")
    groups, refs = defaultdict(list), {}
    stats = defaultdict(Counter)
    for path, route in zip(files, routes):
        if digest(path) != manifest[route]["sha256"]:
            raise ValueError(f"Paper checksum mismatch for {route}.")
    with ProcessPoolExecutor(max_workers=workers) as pool:
        for path, matches in zip(files, pool.map(inspect, files)):
            year, code = path.relative_to(papers).parts[:2]
            stats[year]["checked"] += 1
            stats[year]["editions"] += int(bool(matches))
            stats[year]["questions"] += len(matches)
            for n, page, fingerprint in matches:
                ref = (int(year), code, n, page)
                groups[fingerprint].append(ref)
                refs[ref] = fingerprint

    across = [g for g in groups.values() if len({r[0] for r in g}) > 1]
    key_cache = {}
    for category in ("sameYear", "crossYear"):
        for example in data[category]:
            fingerprints, answers, years = set(), set(), set()
            for ref in example["refs"]:
                edition, number, page = ref["edition"], ref["number"], ref["page"]
                year, code = edition.split("|")
                years.add(year)
                fingerprints.add(refs[(int(year), code, number, page)])
                if ref["year"] != int(year) or ref["branch"] != code[:2] or ref["section"] != "GA":
                    raise ValueError(f"Ambiguous source for {edition}, Q{number}.")
                stored = [q for q in printed[edition] if q["n"] == number and q["section"] == "GA" and q["type"] == "MCQ"]
                if edition not in key_cache:
                    key = papers / year / code / "key.pdf"
                    if digest(key) != manifest[f"/exam-file/{year}/{code}/key"]["sha256"]:
                        raise ValueError(f"Final key checksum mismatch for {edition}.")
                    with pymupdf.open(key) as document:
                        key_cache[edition] = document[0].get_text(sort=True)
                match = re.search(rf"(?m)^\s*{number}\s+\d+\s+MCQ\s+GA\s+([A-D])\s+([12])\s*$", key_cache[edition])
                if len(stored) != 1 or not match or (stored[0]["answer"], str(stored[0]["marks"])) != match.groups():
                    raise ValueError(f"Printed key differs for {edition}, Q{number}.")
                answers.add(match.groups())
            if len(fingerprints) != 1 or len(answers) != 1 or ((category == "sameYear") != (len(years) == 1)):
                raise ValueError(f"Changed match for {example['label']}.")
    counts = dict(questions=sum(v["questions"] for v in stats.values()),
                  editions=sum(v["editions"] for v in stats.values()), checkedEditions=len(files))
    if any(data["coverage"][key] != value for key, value in counts.items()):
        raise ValueError(f"Coverage differs from the published snapshot: {counts}")
    return {"byYear": dict(stats), "crossYearCandidates": across,
            "sameYearReviewed": len(data["sameYear"]), **counts}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--papers", type=Path, required=True)
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    print(json.dumps(audit(args.papers, args.workers), indent=2))
