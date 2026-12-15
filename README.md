# GaltiCoach

[Open the study dashboard](https://venkatgirish2006.github.io/galticoach/) · [Start today's GATE set](https://venkatgirish2006.github.io/galticoach/#gate-daily)

GaltiCoach turns mistakes into short practice sessions. Start a daily quiz, solve a question from a photo, or work through original GATE and NEET-UG papers. Progress stays in the browser.

![Study dashboard with a daily quiz, activity calendar, GATE paper selector and study tools](docs/dashboard.png)

## Daily GATE practice

Choose a paper on **Home** and select **Start GATE set**. You can also use **GATE → Daily practice**. Each paper has a separate set of five questions for the local calendar day. Switch papers or reload the page without losing a checked answer.

- Choose from 30 historical paper families, including the older TF paper, or choose **GA** for General Aptitude. The new RA paper has no prior edition in this archive.
- Each branch set mixes four subject questions with a General Aptitude question where available. The selection rotates through editions and uses only questions with supported official keys and known PDF pages. The GA set uses aptitude questions across papers.
- Read the original page, then enter a single choice, multiple choices or a number. MCQs use a one-third wrong-answer penalty. Numerical responses use the accepted range. Skips score zero.
- After checking an answer, select **Save for revision** to add the source page and key to the GATE notebook. Choose a review date from the dashboard.
- Daily GATE progress and streaks use the most recent 60 local dates per paper. These scores are separate from school quizzes and timed mocks.

## Adaptive quizzes and saved solutions

**Start quiz** gives you five questions. **Customise** lets you pick Maths, Physics, Chemistry, Biology or a mixed set, then choose Adaptive, Core or Advanced. The bank contains 96 original questions, with 12 core and 12 advanced exercises per subject. Keys 1–4 select an answer.

Every answer comes with a short explanation. **Review mistakes** lets you retry immediately. Missed questions are due the next day. After a successful correction, reinforcement is scheduled after 3, 7 and 14 days when each review is answered correctly. The dashboard shows a week of activity, all-time quiz accuracy and subject-level suggestions.

In **Scan & solve**, select **Save solution** to keep a worked answer. Open **Saved** to search your questions, filter by subject or write a note. The notebook holds up to 200 worked solutions. Photos are excluded. Clearing browser data removes local study records, and private browsing can limit how long they persist.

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

## Review a GATE or NEET mock

After submitting, open **Review mistakes** to retry incorrect and unanswered questions in an untimed session. Choose a question, read the original paper page and enter a fresh response. **Check answer** reveals the official key. GATE supports single-select, multiple-select and numerical responses. You can close or refresh the page and resume practice on the same device. Your submitted mock keeps its original score.

Open **Performance breakdown** to see attempted accuracy alongside incorrect and skipped counts. GATE groups questions by section and response format. NEET uses the subjects in the selected booklet. The recent history stores up to five attempts per exam on the device.

Use **Save for revision** on a question you want to revisit across mocks. The revision notebook keeps its original paper page and official answer together. You can reveal the key after trying it, then choose a review date using the self-rating controls. Saved practice, history and review dates are local to this browser.

## Take a timed GATE mock

Open **GATE prep → Timed mock**, then choose your branch, year and edition. For papers with electives or combined sessions, select the sections you would sit. The 201 paper editions from 2021–2026 support 413 valid combinations. Each timed mock has 65 original questions, three hours and 100 available marks. Robotics and Automation joins GATE in 2027 and has no historical edition in this archive.

On a phone, **Question paper** opens the original PDF at the numbered question. **Answer sheet** returns to the choices or numerical entry. The clock stays visible in either view. Responses and review flags are saved in the browser. Submit early or let the timer expire to see raw marks and check the final key.

## Study recurring questions for GATE 2027

Open **GATE → 2027 revision class**, select a paper and choose a lesson. The year labels count distinct exam years in the indexed references. Open a reference to inspect the original page, or try a short set with the official keys. Completed sets save your progress on this device. The class includes 48 original quick-recall exercises across the 29 paper families with historical material. Robotics and Automation students can start with General Aptitude questions from other papers.

**Identical questions across papers** shows a separate word-for-word comparison. Of 2,793 eligible four-option questions checked in the 2022–2026 editions, none matched across different years. Six reviewed General Aptitude questions matched in multiple papers within the same year. Scans, diagrams and incomplete text can fall outside the comparison. Use the class to practise recurring skills and check each topic against the [official 2027 syllabus](https://gate2027.iitm.ac.in/exam_papers_and_syllabus). [Audit method and coverage](data/GATE.md)

## Write a GATE test

Open **GATE prep** and choose a paper code, exam year, edition and section. The 2027 catalogue has 30 papers. Robotics and Automation is new in 2027, so its entry links to IIT Madras’s sample. Earlier Textile Engineering papers remain accessible under TF.

- **Frequently asked topics · All years** ranks a subject’s topics by the number of different exam years in which they appeared. You can choose topics found every indexed year, practise one-mark questions, or take a five-question set drawn from different editions. Each question opens its original page and uses its matching official answer key.
- **Recurring topics in this edition** selects up to five actual questions from the selected edition, using topics identified in papers from multiple years. Expand a topic to see the source year, edition and question number. The same input produces the same test. Different numerical values and wording can occur in questions on the same topic.
- **Beginner · Guided practice** begins with up to five lower-mark questions, gives a format tip, and lets you skip and inspect the key. Refreshing the browser tab restores your place.
- **Build my own test** lets you pick questions by number or enter a range such as `12, 18-20, 41`. For papers with duplicate numbering, select the intended session or section.
- **Full verified set** uses the verified keys for the selected section or edition. Scores reflect the questions in that practice set. Review your responses and the published key after the attempt.

Use **Past papers** to filter 201 original editions from 2021–2026. The built-in reader displays the original pages, including scanned papers. Use Previous, Next, a page number or Zoom to navigate. For pages with extractable text, expand **Read page as text** for a larger, wrapping version. During a test, the reader opens the page containing the current question when its position is known. **Download PDF** saves the selected paper. **Practise this paper** opens its matching questions and answer key in GATE prep. For earlier years the official archive also provides subject ZIP files. The shorter practice modes use their original verified key subset. The timed mocks include the complete scoring records, including the scanned 2021 keys and marks-to-all questions. See [the source and scoring notes](data/GATE.md).

## Scan and solve

Open **Scan & solve → Maths**. Upload or photograph your worksheet. Use **Rotate 90°** to turn it upright and **Crop question** to select one question, including the sentence that asks what to find. Choose **Read & solve**. The printed reader adjusts for tilt, shadows and dark backgrounds. It checks raised characters separately to recover exponents. When the reader is uncertain, it shows the transcription and any alternative reading for you to check. You can edit any word or sign and tap **Solve question**. **Read text only** lets you review every scan yourself. Use `x^2` for x squared and parentheses for fractions such as `(x+1)/3`.

You can also type the question in English. At all four levels, **English to maths** shows what the unknown means, the equation, and the steps to the answer. For example, “Twice a number plus five is nineteen. Find the number.” gives **2x + 5 = 19**, then **x = 7**. Supported word problems include number relationships, ages, shopping in rupees, percentages, sharing in a ratio, speed and rectangle measurements. The solver also expands squared or cubed binomials and shows each term in the expansion. For some other one-step arithmetic stories, a small on-device model offers an editable equation and asks you to confirm it.

For a handwritten line, open **Handwritten question?** and choose **Read handwriting** after cropping. This optional reader downloads about 19 MB of local model and runtime files on first use. The transcription always opens for your review. Handwriting, especially a `1` beside a letter or a stacked fraction, can still need manual correction. [Model, runtime and licences](dist/vendor/handwriting/SOURCES.md)

| Study level | Worked topics |
| --- | --- |
| Class 9 | Linear equations in x and triangle area using Heron’s formula |
| Class 10 | Quadratic equations and arithmetic progressions |
| Inter 1 | Standard-angle trigonometry, polynomial derivatives and two-point coordinate geometry |
| Inter 2 | Polynomial integration with or without bounds, and polynomial derivatives |

Choose **Physics**, **Chemistry** or **Biology** for school and Inter BiPC practice. Physics numericals include motion, circuits, force and capacitance. Chemistry includes mass fractions, mole calculations and molarity. Biology includes cell processes, plant physiology and inheritance. Inter subjects include original NEET-style multiple-choice examples. For supported MCQs, the solver matches the answer to the choices you actually entered.

These are starter topics across the four levels. Handwriting, stacked fractions, diagrams and dense layouts can produce incomplete or incorrect transcriptions. The worked solver handles the supported mathematical forms and asks for edits when a question falls outside them.

## Try the step checker

Choose the **Algebra** tab and the first exercise, `3(x + 4) = 21`. Enter `3x + 4 = 21` for a hint, then try `x + 4 = 7` and `x = 3`. Switch the hint language at any time. Use **Try your own equation** for another starting line.

## Implementation

- `dist/gate-daily-model.js` rotates through paper editions using the local date, matches questions to PDF pages and reuses the mock exam grader. `dist/gate-daily.js` handles the paper reader, response controls and review.
- `dist/daily-model.js` schedules practice by topic, difficulty and previous results. `dist/dashboard.js` connects the model to the quiz and activity calendar.
- `dist/saved-solutions.js` manages the searchable notebook in browser storage. The separate GATE and NEET revision notebooks keep references to exam questions.
- `dist/scan.js` handles photo input, OCR review, levels and worked answers. `dist/ocr.js` runs recognition on the device. OCR dependencies and their licenses are bundled under `dist/vendor/`.
- `dist/word-maths.js` translates supported English questions. `dist/solver.js` and `dist/extra-topics.js` compute worked solutions. `dist/operation-reader.js` loads a trained operation classifier on demand for eligible two-number stories.
- `dist/math.js` compares single-variable linear equations using exact fraction arithmetic. `dist/practice.js` contains the ten built-in linear exercises. `dist/app.js` saves practice progress and hint language in this browser.
- `dist/hints.js` contains the trained decision tree for choosing specific hints on eligible incorrect steps. The symbolic checker decides mathematical correctness. The OCR engine uses a separate, pretrained English recognition model.
- `training/` contains source equations, attribution, the training scripts, the model evaluation and examples. Student photos and typed work are processed on the device and never used for training.

## Browser checks

Run the optional end-to-end tests with Node.js 22 or newer, `playwright-core` installed and `BROWSER_EXECUTABLE` set to a Chromium executable. Set `GALTICOACH_URL` to the root URL of a served Pages build with the verified PDF archive to include the daily GATE test. It checks all five source pages and answers, reload recovery, switching papers, scoring and saving for revision in a fresh mobile browser.

```sh
node --test tests/*browser.cjs
```

## Rebuild and evaluate the hint model

From the project folder, use Node.js 22 or newer.

```sh
node training/train.cjs
node --test tests/*.test.cjs
node tests/check-hints.cjs
```

The first command recreates the browser model from the bundled equations. The second runs the mathematical regression suite, including all 480 published equation–answer pairs. The third runs a separate set of 20 authored cases that were withheld from model development. It lists cases where the model declines to provide a specific hint.

On 727 held-out simulated mistakes, the original checker matched the intended diagnostic category 483 times. Adding the decision tree raised this to 727. On the separate authored set it gave the intended specific hint for 9 of 12 targeted mistakes and left the original feedback intact in all 8 control cases. The other 3 targeted cases included parentheses and kept the rule-based feedback. Student learning and handwriting accuracy were outside this benchmark. Details of the dataset, partitioning and limitations are in [the model evaluation](training/METHOD.md) and [the source record](training/SOURCE.md).


## Rebuild the word-problem model

The classifier was trained on 195 one-step English stories from a pinned revision of SVAMP. The evaluation groups stories by their opening sentence with numbers removed. Similar story families can still appear across groups. Of 53 eligible held-out stories, the model offered 15 equations, 12 of which had the correct operation and operand order. It left 38 without a suggestion. These counts measure the operation model alone. [SVAMP dataset and licence](https://github.com/arkilpatel/SVAMP/tree/78e727689e1c1bebfc4be39c446898e8e10b0518) · [Evaluation results](training/word-operation-metrics.json)

To reproduce the browser weights and metrics, run these commands from the project directory.

```sh
curl -fLo SVAMP.json https://raw.githubusercontent.com/arkilpatel/SVAMP/78e727689e1c1bebfc4be39c446898e8e10b0518/SVAMP.json
node training/train-word-operations.cjs SVAMP.json
```

## Design credits

[Study owl artwork and generation prompt](docs/artwork.txt) · [DM Sans licence](dist/assets/DM-Sans-LICENSE.txt)
