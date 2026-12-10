# Official papers and answer keys

The catalogue records the 201 original paper editions and 201 matching answer-key links published in IIT Madras’s year-wise tables for 2021–2026. Each URL was checked for a PDF signature. The complete official bulk archive spans 2007–2026. Branches introduced later have fewer past years. This app retrieves a PDF on request and preserves the publisher’s original pages and diagrams. [Official downloads](https://gate2027.iitm.ac.in/download) · [2027 papers and syllabi](https://gate2027.iitm.ac.in/exam_papers_and_syllabus)

## Practice selection

Each exercise points to a published year, edition, section and question number. The full original PDF is available in the reading pane. Page jumps are enabled where the printed question number has a sufficiently reliable page match. The page index contains 11,932 question-number positions in 169 editions from 2022–2026. Scanned or ambiguously numbered papers display the printed question number for manual navigation. A saved PDF of the same edition can also be opened locally.

The recurrence index compares named concepts in identifiable question stems across distinct exam years of the same paper family. The evidence links allow a student to inspect the original numbered questions. A concept can recur across questions with different values, diagrams and answers. The coverage depends on extractable text, selected concept patterns and available answer keys. Unmatched questions stay available through custom and full practice. This index is retrospective and does not predict which topics will appear in a future exam.

The 2022–2026 analysis screened 9,577 readable subject-question stems and identified 159 recurring concepts in 29 current paper families with historical exams. The index provides 771 topic and question references. A second PDF reader independently confirmed a pair of references from different years for each family. In a separate exact-text comparison of 2,065 complete, substantial four-option questions, no identical question was found across years. Diagram-based questions, unreadable scans and complex mathematical layouts can fall outside that comparison.

## GATE 2027 revision class

The class uses the concept index and the final keys to create short practice sets across years. A lesson shows source references by edition, printed question number and page. Original GaltiCoach warm-ups are separate from the official-paper questions. Five lessons also describe how two original questions tested the same concept differently. For Civil Engineering, the effective-stress lesson requires a soil or pore-pressure context so that the stress in a prestressed-concrete tendon does not count as a soil question. Verify the scope of a topic against the [official 2027 syllabus](https://gate2027.iitm.ac.in/exam_papers_and_syllabus).

## Scoring

The app accepts official letter sets and inclusive numeric ranges. It awards full marks for a correct answer, deducts one third of the question's marks for a wrong MCQ, and awards zero for a wrong MSQ or NAT or a skipped question. MSQs earn no partial credit. All scores are stored in integer thirds. [IIT Madras question paper pattern](https://gate2027.iitm.ac.in/question_paper_pattern)

The untimed practice modes use 13,177 verified scoring entries. The 2025–26 set has 5,342, verified with two PDF readers. Alternative accepted responses in these editions are retained. The 2022–24 set has 7,702 entries checked with two PDF readers. The 2021 set has 133 individually inspected entries from scanned keys. Some combined PDFs contain several exam sessions or optional sections. For 2022 CE and XH the grading key comes from the tables within the official combined paper. Full source URLs, document hashes and exclusions are in the adjacent key audit JSON files.

The school algebra hint model uses a separate training set. Neither its classifier nor the scanner determines a GATE mark.

## Full-length mock coverage

The timed runner builds each exam from compulsory questions and the selected session or electives. The 201 editions have 413 valid selections. Each question opens at its original PDF page, including questions whose printed numbers restart across sections.

The 2021 mock keys include 2,445 positions across 27 archived paper codes. The scanned keys were transcribed and checked against the original tables, including 25 entries with alternative answers and 12 entries awarding marks to all. The edition digests, section totals and exception references are in the [2021 key audit](gate-mock-2021-audit.json). For 2022–2026 the mocks combine the existing keys with 143 recovered scoring entries. Wrong MCQs lose one third of their marks, wrong MSQs and NATs earn zero, and marks-to-all follow the published key. [Official paper and key downloads](https://gate2027.iitm.ac.in/download)

Two discrepancies affect score interpretation in 2026. For Engineering Sciences XE-H Q162, the booklet assigns one mark and the key lists two. The mock follows the booklet, preserving the 35-mark elective and 100-mark exam total. For Humanities and Social Sciences English Q39, the published MSQ answer has an ambiguous delimiter. A submitted response to that item is shown with a possible score range and the official key for review.

## Exact-question checks for the GATE 2027 class

The class audit inspected all 201 local official paper editions from 2021–2026. Its comparison included 2,793 qualifying four-option question occurrences from 169 editions in 2022–2026. It compared complete extracted wording and ordered options across every paper family, including General Aptitude. It collapsed whitespace and preserved case, punctuation and numerical values. It found zero cross-year exact-text candidates within this set.

The comparison needs substantial, machine-readable ASCII text, all four option markers and a verifiable question boundary. Scans, many diagram or formula questions, numeric-answer questions and questions spanning pages fall outside its coverage. Some papers also restart numbering within the same file. The 2021 scanned papers supplied no qualifying items. This is a bounded check of past editions and does not estimate what will appear in 2027.

Six reviewed General Aptitude examples match within a single year across 19 paper references. Their original PDF pages were visually compared for wording, options, figures and numbers, and their final keys agree. The published examples contain page and question references. Running the command below from the repository checks the official file digests and the printed key for every example, then reports coverage and any cross-year candidates for source review. It requires Python 3.11 or later, PyMuPDF, and the extracted paper library.

```sh
python3 scripts/audit-gate-exact.py --papers /path/to/papers
```
