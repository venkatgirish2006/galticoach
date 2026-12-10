# Training and testing GaltiCoach hints

The model chooses from three prewritten English/Hinglish prompts. It can suggest checking a coefficient sum, a signed constant sum, or the division used to isolate x. GaltiCoach first checks the typed step with exact arithmetic. Only an incorrect step with the broad one-side or changed-solution message is eligible for a learned hint.

## Data and splits

The source contains 480 published equation–answer pairs. The labels for mistakes come entirely from a local simulator. Source and extraction details appear in [SOURCE.md](SOURCE.md).

Before generating attempts, the script groups equations by the counts of variable terms and constant terms on each side. It ignores signs, numeric values, order of terms, and which side comes first. For example, `3x − x = 2` and `8 = x + 5x` belong to the same family. Four of the 19 raw families were reserved for validation and four for testing. The fixed hash assignment uses the first seed giving at least 25 raw equations with repeated variable terms and 25 with repeated constant terms in each partition. An initial unstratified assignment left categories unrepresented. The coverage criterion uses only raw equations. The tree and confidence settings were fixed across partitions.

The simulator constructs six labeled types of wrong step.

| Label | Operation represented |
| --- | --- |
| Coefficients | Collect two or more variable terms, with an incorrect coefficient total. |
| Constants | Collect two or more signed constants, with an incorrect total. |
| Division | Start from an equivalent `ax = b` line derived from the source, isolate x, and supply an incorrect quotient. |
| One side | Add a signed number on only one side. |
| Opposite signs | Add an amount to one side while subtracting it from the other. |
| Other | Change multiple coefficients and constants, leaving no single supported diagnosis. |

Training introduces off-by-one totals and omitted divisors or multiplication in place of division. Validation uses off-by-two totals or adding the coefficient. Testing negates a combined total, or uses a reciprocal or wrong sign when isolating x. The control examples also use different perturbation amounts across splits. All candidate mistakes pass through the exact checker. Accidentally valid attempts, repeated pairs, and repeated derived starting lines across partitions are discarded. Identical correct answers can appear in different partitions. The model receives neither those answers nor the problem IDs.

## Model and scoring

A dependency-free CART classifier learns binary splits over 17 features of the student's two lines. These record changes in variable coefficients and numeric constants, counts of terms, simplification, and whether x is isolated. Training uses Gini impurity, a maximum depth of eight, and at least eight examples per leaf. The browser issues a learned prompt only for a structural feature vector seen in training, at a leaf with at least 90% training-label agreement. That threshold measures training agreement, not a calibrated probability of understanding student intent. Parenthesized lines stay with the exact checker because the source sample has no brackets.

The score is **exact diagnostic-category match** against the simulator's assigned category. A generic rule hint can be mathematically sound and still miss a more specific target. The one-side default counts as a match on unilateral edits, the opposite-sign hint counts on opposite edits, and generic feedback counts on mixed edits. The majority baseline always selects the most frequent training category, with a deterministic tie break. Evaluation calls the same bundled hint function as the browser.

| Partition | Original equations | Simulated wrong steps | Majority matches | Original checker matches | Checker + model matches |
| --- | ---: | ---: | ---: | ---: | ---: |
| Train | 249 | 1,183 | — | — | — |
| Validation | 70 | 356 | 70 | 210 | 336 |
| Test | 161 | 727 | 161 | 483 | 727 |

On test, 244 hints gained the target category, with zero losses. The gains included 61 coefficient hints, 33 constant hints and 150 division hints. On validation, the model improved 126 matches, retained all previous matches, and missed 20 opportunities to specialize. Several attempts may come from one equation. The task uses a small set of generated error patterns and structured features chosen to describe them. A perfect test score on these patterns gives no estimate of how often the same prompts help real students. New notation, compound errors and alternative intentions can change which hint makes sense.

## Reproduce

With Node.js 22, run these commands from the project root.

```sh
node training/train.cjs
node --test tests/*.test.cjs
```

Training requires no network access or package installation. It rebuilds `dist/hints.js` and [metrics.json](metrics.json) from the included source sample. The metrics file includes the family split, class counts, per-class matches, interventions and before/after examples. The prompts are hand-authored. The fitted decision tree and observed feature signatures are learned from the training partition.
