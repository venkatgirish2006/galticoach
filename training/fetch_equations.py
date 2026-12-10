"""Recreate the frozen 480-question DeepMind algebra sample with Python 3 and curl."""

import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import tarfile
import zlib

ARCHIVE = (
    "https://storage.googleapis.com/mathematics-dataset/"
    "mathematics_dataset-v1.0.tar.gz?generation=1565196705731724"
)
MEMBER = "mathematics_dataset-v1.0/train-medium/algebra__linear_1d.txt"
PREFIX_SIZE = 65536
PREFIX_SHA256 = "fff1eac926b7ce88ef4fb3934e00be1f77341a8064a0f3fd25bd60ca79f4b844"
COUNT = 480
OUTPUT = Path(__file__).with_name("equations.jsonl")


def source_lines():
    compressed = subprocess.check_output([
        "curl", "--fail", "--silent", "--show-error", "--location", "--retry", "3",
        "--max-time", "45", "--range", f"0-{PREFIX_SIZE - 1}",
        "--max-filesize", str(PREFIX_SIZE), ARCHIVE,
    ])
    if len(compressed) != PREFIX_SIZE or hashlib.sha256(compressed).hexdigest() != PREFIX_SHA256:
        raise ValueError("The source archive prefix differs from the verified release.")
    prefix = zlib.decompressobj(wbits=31).decompress(compressed)
    with tarfile.open(fileobj=io.BytesIO(prefix), mode="r:") as archive:
        for member in archive:
            if member.name != MEMBER:
                continue
            size = min(member.size, len(prefix) - member.offset_data)
            contents = prefix[member.offset_data : member.offset_data + size].decode("ascii")
            # The bounded fetch can end mid-line. Consume only complete pairs.
            return contents[:contents.rfind("\n")].splitlines()
    raise ValueError("Expected algebra module was absent from the archive prefix.")


def main():
    lines = source_lines()
    records = []
    seen = set()
    for index, (question, answer) in enumerate(zip(lines[::2], lines[1::2]), start=1):
        match = re.fullmatch(r"Solve (.+) for ([a-z])\.", question)
        if not match:
            raise ValueError(f"Unexpected question format in source row {index}")
        body, variable = match.groups()
        equation = re.sub(r"\b" + variable + r"\b", "x", body)
        if equation in seen:
            continue
        seen.add(equation)
        records.append({"id": f"dm-v1-medium-linear1d-{index:06d}",
                        "equation": equation, "answer": answer, "source_question": question})
        if len(records) == COUNT:
            break
    if len(records) != COUNT:
        raise ValueError(f"Expected {COUNT} distinct equations, found {len(records)}")
    data = "".join(json.dumps(row, separators=(",", ":")) + "\n" for row in records)
    staging = OUTPUT.with_suffix(".jsonl.temp")
    staging.write_bytes(data.encode("ascii"))
    staging.replace(OUTPUT)
    print(f"Saved {len(records)} original equation-answer pairs. SHA256 {hashlib.sha256(data.encode()).hexdigest()}")


if __name__ == "__main__":
    main()
