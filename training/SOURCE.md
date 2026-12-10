# Source equations

The 480 rows in `equations.jsonl` come from DeepMind’s published Mathematics Dataset v1.0. Each row contains a procedurally generated equation and its published answer. The source has no student work, mistake labels, or teacher feedback. [DeepMind release](https://github.com/google-deepmind/mathematics_dataset#pre-generated-data)

David Saxton, Edward Grefenstette, Felix Hill, and Pushmeet Kohli described the dataset in 2019. [Analysing Mathematical Reasoning Abilities of Neural Models](https://arxiv.org/abs/1904.01557)

## Source and extraction

- Archive member `mathematics_dataset-v1.0/train-medium/algebra__linear_1d.txt` in Google Cloud Storage object generation `1565196705731724`. [Original release archive](https://storage.googleapis.com/mathematics-dataset/mathematics_dataset-v1.0.tar.gz?generation=1565196705731724)
- Selection uses the first 480 distinct equations in original source order after standardizing the variable to `x`. Each ID ends with the one-based question number in that member. The full prompt and original answer are preserved.
- The publisher’s `train-medium` label applies to every source row. Any local train, validation, or test partition is a separate partition of this sample. These are single-variable integer equations. The sample contains no handwritten equations or actual student interactions.
- Running `python3 training/fetch_equations.py` from the project root recreates the file with Python 3 and curl. It verifies the SHA-256 of the first 65,536 compressed bytes, reads complete question-answer pairs from the first regular tar member, and writes the JSONL using ASCII and LF. The regenerated file has SHA-256 `8fb75ef3c051c66903616b3788e7fce51e9df636eab5d9b156eb2f51cab08459`.

## Attribution and license

The Mathematics Dataset project is credited to DeepMind Technologies Limited. Its source repository publishes Apache License 2.0, reproduced in `DeepMind-repository-LICENSE.txt`. The linked release documentation does not specify separate terms for its pre-generated archive. [Project license](https://github.com/google-deepmind/mathematics_dataset/blob/427f45075f84b8b9774950196ad63867ca20ffb3/LICENSE) · [Generator attribution](https://github.com/google-deepmind/mathematics_dataset/blob/427f45075f84b8b9774950196ad63867ca20ffb3/mathematics_dataset/modules/algebra.py)
