"""The numbers in the article "Finding copied text: word sequences vs. TF-IDF".

    git clone https://github.com/facur3/plagios
    pip install scikit-learn
    python plagiarism-benchmark.py plagios/set-grande

The corpus has no labels, so the test plants its own copies: it takes two unrelated essays and replaces a known
share of the second with a passage from the first. What it measures is how often each method flags those pairs.
"""
import os, random, sys, time
from collections import Counter, defaultdict
from sklearn.feature_extraction.text import TfidfVectorizer

SIGNS = ",.¡¿!?!¡?¿+-_)[¡¿?!¡¿'"
N, NGRAM_LIMIT, COSINE_LIMIT, PAIRS = 4, .15, .75, 300


def words(text):
    return "".join(c for c in text.lower() if c not in SIGNS).split()


def grams(ws, n=N):
    return Counter(tuple(ws[i:i + n]) for i in range(len(ws) - n + 1))


def overlap(a, b):
    """jaccard() from plagios.py: repeated sequences count as often as they appear."""
    total = sum(a.values()) + sum(b.values())
    return sum(a[g] + b[g] for g in a.keys() & b.keys()) / total if total else 0


def plant(source, target, share, every=0):
    """Replace a share of target with one passage of source; optionally change one word in every few."""
    size = min(int(len(target) * share), len(source)); at = random.randrange(len(source) - size + 1); to = random.randrange(len(target) - size + 1)
    passage = source[at:at + size]
    if every: passage = [random.choice(target) if i % every == every - 1 else w for i, w in enumerate(passage)]
    return target[:to] + passage + target[to + size:]


folder = sys.argv[1]
docs = {f: words(open(os.path.join(folder, f), encoding="utf-8", errors="replace").read()) for f in sorted(os.listdir(folder))}
docs = {f: w for f, w in docs.items() if len(w) >= 100}
print(len(docs), "essays, median", sorted(map(len, docs.values()))[len(docs) // 2], "words")

start = time.perf_counter(); G = {f: grams(w) for f, w in docs.items()}; names = list(docs); size = {f: sum(g.values()) for f, g in G.items()}
where = defaultdict(list); shared = Counter()
for f, g in G.items():
    for k in g: where[k].append(f)
for k, fs in where.items():
    for i, a in enumerate(fs):
        for b in fs[i + 1:]: shared[a, b] += G[a][k] + G[b][k]
flagged = [(p, s / (size[p[0]] + size[p[1]])) for p, s in shared.items() if s / (size[p[0]] + size[p[1]]) >= NGRAM_LIMIT]
print("whole corpus:", len(names) * (len(names) - 1) // 2, "pairs,", len(flagged), "flagged by sequences,", round(time.perf_counter() - start, 1), "s with an index")

from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS as STOP
tfidf = TfidfVectorizer(analyzer=lambda ws: [w for w in ws if w not in STOP], min_df=2).fit(docs.values())
M = tfidf.transform(docs[n] for n in names); C = (M @ M.T).tocoo()
high = sum(1 for i, j, v in zip(C.row, C.col, C.data) if i < j and v >= COSINE_LIMIT)
print("whole corpus:", high, "flagged by TF-IDF at", COSINE_LIMIT)

random.seed(7); pairs = []
while len(pairs) < PAIRS:
    a, b = random.sample(names, 2)
    if overlap(G[a], G[b]) < NGRAM_LIMIT: pairs.append((a, b))
print("%-34s %10s %10s" % ("planted copy", "sequences", "TF-IDF"))
for label, share, every in [("none", 0, 0), ("10%", .1, 0), ("25%", .25, 0), ("50%", .5, 0), ("50%, 1 word in 8 changed", .5, 8), ("50%, 1 word in 4 changed", .5, 4)]:
    s = t = 0
    for a, b in pairs:
        copy = plant(docs[a], docs[b], share, every) if share else docs[b]
        s += overlap(G[a], grams(copy)) >= NGRAM_LIMIT
        t += (tfidf.transform([docs[a]]) @ tfidf.transform([copy]).T).toarray()[0, 0] >= COSINE_LIMIT
    print("%-34s %9.1f%% %9.1f%%" % (label, 100 * s / PAIRS, 100 * t / PAIRS))
