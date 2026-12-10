# GaltiCoach

Scan one printed school maths or BiPC question, practise algebra with bilingual hints, or practise with previous GATE and NEET-UG papers.

## GitHub Pages

The GitHub Actions workflow builds and deploys the site from `main` with Python 3.11 or newer. It serves each official GATE PDF under the repository’s own Pages path. The build verifies the recorded SHA-256 checksum of every paper and key. It can use the `GATE-papers-2021-2026.zip` asset from the `gate-papers-2021-2026` GitHub release or fetch the originals from IIT Madras.

## Run it locally

From the unzipped project folder, run the following command with Python 3.

```sh
python3 serve.py --open
```

The command opens **http://127.0.0.1:8000** in your browser. The local server supports paper downloads, PDF previews and on-device OCR. It uses curl to request PDFs from the official GATE archive. The bundled OCR and hint models work offline. For offline GATE practice, extract the optional GATE paper library ZIP into the project folder so it contains `papers/2026/CS-1/paper.pdf`. The server uses these files when available. You can also select a single saved paper. Other papers require internet access on first use.

## Practise for NEET-UG

Open **NEET prep**. **Past papers** lists booklets by year, language and code. The PDFs open from their publishers. Some download directly, while others open in a PDF tab where you can use the download button. For those booklets, **Use a saved PDF** opens the file inside GaltiCoach.

**Beginner tests** counts the distinct years in which a topic appears in the curated questions. Expand **Questions by year and booklet** for the exact references. Choose **Original exam questions** to use the original booklet and its final key, or **Guided questions** for short GaltiCoach exercises on the same topic.

**Mock test** uses a complete 180-question booklet, its exam order and the matching final key. The selected mock runs for three hours. The question palette lets you move between questions and return to flagged answers before submitting.

## Take a timed GATE mock

Open **GATE prep → Timed mock**, then choose your branch, year and edition. For papers with electives or combined sessions, select the sections you would sit. The 201 paper editions from 2021–2026 support 413 valid combinations. Each timed mock has 65 original questions, three hours and 100 available marks. Robotics and Automation joins GATE in 2027 and has no historical edition in this archive.

On a phone, **Question paper** opens the original PDF at the numbered question. **Answer sheet** returns to the choices or numerical entry. The clock stays visible in either view. Responses and review flags are saved in the browser. Submit early or let the timer expire to see raw marks and check the final key.

## Write a GATE test

Open **GATE prep** and choose a paper code, exam year, edition and section. The 2027 catalogue has 30 papers. Robotics and Automation is new in 2027, so its entry links to IIT Madras’s sample. Earlier Textile Engineering papers remain accessible under TF.

- **Frequently asked topics · All years** ranks a subject’s topics by the number of different exam years in which they appeared. You can choose topics found every indexed year, practise one-mark questions, or take a five-question set drawn from different editions. Each question opens its original page and uses its matching official answer key.
- **Recurring topics in this edition** selects up to five actual questions from the selected edition, using topics identified in papers from multiple years. Expand a topic to see the source year, edition and question number. The same input produces the same test. Different numerical values and wording can occur in questions on the same topic.
- **Beginner · Guided practice** begins with up to five lower-mark questions, gives a format tip, and lets you skip and inspect the key. Refreshing the browser tab restores your place.
- **Build my own test** lets you pick questions by number or enter a range such as `12, 18-20, 41`. For papers with duplicate numbering, select the intended session or section.
- **Full verified set** uses the verified keys for the selected section or edition. Scores reflect the questions in that practice set. Review your responses and the published key after the attempt.

Use **Past papers** to filter 201 original editions from 2021–2026. The built-in reader displays the original pages, including scanned papers. Use Previous, Next, a page number or Zoom to navigate. For pages with extractable text, expand **Read page as text** for a larger, wrapping version. During a test, the reader opens the page containing the current question when its position is known. **Download PDF** saves the selected paper. **Practise this paper** opens its matching questions and answer key in GATE prep. For earlier years the official archive also provides subject ZIP files. The shorter practice modes use their original verified key subset. The timed mocks include the complete scoring records, including the scanned 2021 keys and marks-to-all questions. See [the source and scoring notes](data/GATE.md).

## Scan and solve

Use a clear, close-up photo of one printed English maths question. Choose a level, take a photo or select an image, and review the recognized text alongside the image before solving. Check powers, signs, fractions and bounds carefully. Use `x^2` for x squared and parentheses for fractions such as `(x+1)/3`. You can also type a question directly. The examples in each level demonstrate the supported question formats.

| Study level | Worked topics |
| --- | --- |
| Class 9 | Linear equations in x and triangle area using Heron’s formula |
| Class 10 | Quadratic equations and arithmetic progressions |
| Inter 1 | Standard-angle trigonometry, polynomial derivatives and two-point coordinate geometry |
| Inter 2 | Polynomial integration with or without bounds, and polynomial derivatives |

Choose **Physics**, **Chemistry** or **Biology** for school and Inter BiPC practice. Physics numericals include motion, circuits, force and capacitance. Chemistry includes mass fractions, mole calculations and molarity. Biology includes cell processes, plant physiology and inheritance. Inter subjects include original NEET-style multiple-choice examples. For supported MCQs, the solver matches the answer to the choices you actually entered.

These are starter topics across the four levels. Handwriting, stacked fractions, diagrams and dense layouts can produce incomplete or incorrect transcriptions. The worked solver handles the supported mathematical forms and asks for edits when a question falls outside them.

## Try the step checker

Choose the linear-equation practice tab and the first exercise, `3(x + 4) = 21`. Enter `3x + 4 = 21` for a hint, then try `x + 4 = 7` and `x = 3`. Switch the hint language at any time. Use **Try your own equation** for another starting line.

## Implementation

- `dist/scan.js` handles photo input, OCR review, levels and worked answers. `dist/ocr.js` runs recognition on the device. OCR dependencies and their licenses are bundled under `dist/vendor/`.
- `dist/solver.js` and `dist/extra-topics.js` compute worked solutions for the supported topics.
- `dist/math.js` compares single-variable linear equations using exact fraction arithmetic. `dist/practice.js` contains the ten built-in linear exercises. `dist/app.js` saves practice progress and hint language in this browser.
- `dist/hints.js` contains the trained decision tree for choosing specific hints on eligible incorrect steps. The symbolic checker decides mathematical correctness. The OCR engine uses a separate, pretrained English recognition model.
- `training/` contains source equations, attribution, the training scripts, the model evaluation and examples. Student photos and typed work are processed on the device and never used for training.

## Rebuild and evaluate the hint model

From the project folder, use Node.js 22 or newer.

```sh
node training/train.cjs
node --test tests/*.test.cjs
node tests/check-hints.cjs
```

The first command recreates the browser model from the bundled equations. The second runs the mathematical regression suite, including all 480 published equation–answer pairs. The third runs a separate set of 20 authored cases that were withheld from model development. It lists cases where the model declines to provide a specific hint.

On 727 held-out simulated mistakes, the original checker matched the intended diagnostic category 483 times. Adding the decision tree raised this to 727. On the separate authored set it gave the intended specific hint for 9 of 12 targeted mistakes and left the original feedback intact in all 8 control cases. The other 3 targeted cases included parentheses and kept the rule-based feedback. Student learning and handwriting accuracy were outside this benchmark. Details of the dataset, partitioning and limitations are in [the model evaluation](training/METHOD.md) and [the source record](training/SOURCE.md).
