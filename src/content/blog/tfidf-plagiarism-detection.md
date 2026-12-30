---
title: "Finding copied text: word sequences vs. TF-IDF"
description: "I planted copied passages in a set of 1,351 essays to see which method finds them, and where each one fails."
pubDate: 2025-10-10
updatedDate: 2026-12-30
tags: ["Python", "NLP", "Algorithms"]
---

## Two ways to compare two texts

My [plagiarism detector](https://github.com/facur3/plagios) reads a folder of text files and lists the pairs that look too similar. "Similar" can mean two different things:

- **They use the same words.** That is what TF-IDF with cosine similarity measures. Rare words count more than common ones.
- **They use the same words in the same order.** That is what comparing word sequences (n-grams) measures.

Two essays about the same film share a lot of vocabulary without anyone copying. They rarely share the same four words in a row, over and over. The detector uses the second idea.

## How it works

First it lowercases the text, removes the punctuation and slides a window of N words over it. With N = 4, "the last juror to change his vote" becomes:

```
the last juror to
last juror to change
juror to change his
to change his vote
```

Then it compares the two sets of sequences with a version of Jaccard similarity that takes repetition into account:

```python
def jaccard(ngramas1, ngramas2):
    interseccion = 0
    union = sum(ngramas1.values()) + sum(ngramas2.values())
    for ngrama, cantidad1 in ngramas1.items():
        if ngrama in ngramas2:
            cantidad2 = ngramas2[ngrama]
            interseccion += cantidad1 + cantidad2
    return interseccion / union
```

A pair is reported when at least 15% of its sequences are shared.

## Measuring it

An earlier version of this article described TF-IDF and quoted accuracy figures without showing where they came from. This one replaces them with a test you can run.

The repository includes 1,351 essays, with a median length of 948 words. They don't come labelled as copied or original, so I planted the copies. I took 300 pairs of essays the detector doesn't flag, and replaced part of the second essay with a passage from the first. Then I counted how many pairs each method caught.

| Copied from the other essay | Word sequences | TF-IDF |
|---|---|---|
| Nothing | 0.0% | 0.0% |
| 10% | 10.0% | 0.0% |
| 25% | 77.3% | 0.3% |
| 50% | 95.0% | 5.7% |
| 50%, with 1 word in 8 changed | 75.7% | 2.3% |
| 50%, with 1 word in 4 changed | 0.0% | 0.7% |

Word sequences use N = 4 and the 15% limit. TF-IDF ignores common English words and uses a limit of 0.75, the one I had suggested before.

## What the numbers say

**Order matters more than vocabulary here.** When a quarter of the essay is copied, sequences catch 77% of the pairs. TF-IDF catches almost none, because the other three quarters still talk about something else.

**The limit decides what you miss.** If 10% of an essay is copied, the score stays near 10%, below the limit of 15%. A lower limit would catch more and would also flag more innocent pairs.

**Changing one word in four defeats it.** Every sequence of four words then contains a changed one, so nothing matches. A smaller N resists that better, with more coincidences in exchange.

## What this test doesn't prove

- The first row is not a false positive rate. I chose pairs that were not flagged to begin with, so sequences score zero there by design.
- TF-IDF could do better with a lower limit. I tested one setting, not the best possible one.
- Planted copies are tidier than real ones. Nobody paraphrased, translated or mixed several sources.

Across the whole folder, 911,925 pairs, the detector flags 28. I haven't judged them one by one. A high score means "read these two side by side", and a person still has to decide.

## Try it

The [detector](https://github.com/facur3/plagios) and the [script behind the table](https://github.com/facur3/my-portfolio/blob/master/docs/plagiarism-benchmark.py) are both on GitHub.
