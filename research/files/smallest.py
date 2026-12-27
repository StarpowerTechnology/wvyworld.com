# The smallest calculated-weights language model from WVY Research: 816 weights, no training. Needs only numpy.
#   pip install numpy
#   python smallest.py
import numpy as np

G, S = 2.0**19, 4000.0                      # gate strength, score of the right token
lanes, vocab, E, U, N, H = {}, {}, {}, {}, {}, {}
lane = lambda n: lanes.setdefault(n, len(lanes))
tok = lambda s: vocab.setdefault(s, len(vocab))

def add(table, t, row):
    for k, w in row.items():
        lane(k); table.setdefault(t, {})[k] = table.get(t, {}).get(k, 0) + w

embed, out = (lambda t, r: add(E, t, r)), (lambda t, r: add(U, t, r))

def neuron(L, ins, bias, outs):             # ReLU(sum(ins) + bias) is added to outs
    [lane(k) for k in (*ins, *outs)]
    N.setdefault(L, []).append((ins, bias, outs))

def head(L, q, k, v):                       # q and k: one row per dimension. v: {from lane: (to lane, weight)}
    [lane(n) for r in (*q, *k, v) for n in r] + [lane(o) for o, _ in v.values()]
    H.setdefault(L, []).append((q, k, v))

# 1. what it can say: blocks of fixed text, {slots}, and what may follow
blocks = {
    "hi":   ("Hey. Give me an animal.", "end"),
    "film": ("Here is a{mat}{subj}.", "end"),
    "huh":  ("I only know foxes, owls, jade and gold.", "end"),
}
openers = {"hi": {"nw.i.hi": 80}, "film": {"nw.any.subj": 60}, "huh": {"one": 20}}

BOS, USER, BOT, END = map(tok, ["<bos>", "<user>", "<bot>", "<end>"])
embed(BOS, {"bos": 1}); embed(USER, {"mark": 1, "isU": 1}); embed(BOT, {"mark": 1, "hd": 1, "h.open": 1})

# 2. what words mean: the same token carries the idea in and gets the vote out
for role, words in {"subj": ["fox", "owl"], "mat": ["jade", "gold"]}.items():
    for w in words:
        t = tok(" " + w)
        embed(t, {f"{role}.{w}": 1, f"is.{role}": 1, f"any.{role}": 1})
        out(t, {f"uv.{role}.{w}": 150, f"fam.{role}": S})
for w in ["hi", "hey"]: embed(tok(" " + w), {"i.hi": 1})
for w in ["make", "a", "me"]: tok(" " + w)

# 3. lay every block out as (block, offset) -> next token
states = [("open", 0, {"fam.open": 1})]
for name, (text, nxt) in blocks.items():
    h = tok(f"<|{name}|>"); embed(h, {"hd": 1, f"h.{name}": 1}); out(h, {"fam.open": S, **openers[name]})
    o = 0
    for i, part in enumerate(text.replace("}", "{").split("{")):
        for piece in ([part] if i % 2 else list(part)):
            if i % 2: states.append((name, o, {f"fam.{piece}": 1, f"wU.{piece}": 1}))
            else:
                t = tok(piece); lane(f"nx.{t}"); states.append((name, o, {f"nx.{t}": 1})); out(t, {f"nx.{t}": S})
            o += 1
    states.append((name, o, {f"nx.{END}": 1}))
out(END, {f"nx.{END}": S})

# layer 0: a neuron copies the position, but only on signposts
for f in ["hd", "mark"]: neuron(0, {"pos": 1, f: G}, -G, {"p." + f: 1})
# layer 1: the latest signpost wins. which block am I in, how far, and who is talking
names = ["open", *blocks]
head(1, [{"one": 400}, {"one": 40}], [{"p.hd": 1}, {"bos": 1}],
     {**{f"h.{n}": (f"at.{n}", 1) for n in names}, "pos": ("off", -1)})
head(1, [{"one": 400}, {"one": 40}], [{"p.mark": 1}, {"bos": 1}], {"isU": ("user", 1)})
for k in range(max(o for _, o, _ in states) + 1):   # three ramps make a bump: o.k is 1 only when off == k
    for d, w in ((-1, 1), (0, -2), (1, 1)): neuron(1, {"off": 1}, -(k + d), {f"o.{k}": w})
# layer 2: one neuron for each place in everything it can write
for h, o, outs in states: neuron(2, {f"at.{h}": 1, f"o.{o}": 1}, -1, outs)
for r in ["subj", "mat"]: neuron(2, {"is." + r: 1, "user": 1}, -1, {"k." + r: 1})
neuron(2, {"user": 1}, 0, {"uc": 1})
# layer 3: look back at the message. an open slot finds its word, and all ideas are gathered for the opener
for r in ["subj", "mat"]:
    head(3, [{"wU." + r: 4000}, {"one": 40}], [{"k." + r: 1}, {"bos": 1}],
         {n: ("uv." + n, 1) for n in list(lanes) if n.startswith(r + ".")})
ideas = [n for n in list(lanes) if n.startswith(("i.", "any."))]
head(3, [{"one": 200}, {"one": 60}], [{"uc": 1}, {"bos": 1}], {n: ("m." + n, 1) for n in ideas})
for n in ideas:                             # "was it there at all": clamp(60 * average) to 0..1
    neuron(3, {"m." + n: 60}, 0, {"nw." + n: 1}); neuron(3, {"m." + n: 60}, -1, {"nw." + n: -1})

# 4. turn the names into matrices. from here on it is an ordinary transformer
D = len(lanes)
def mat(rows):
    M = np.zeros((len(rows), D))
    for i, r in enumerate(rows):
        for k, w in r.items(): M[i, lane(k)] += w
    return M
W_E, W_U = (mat([T.get(t, {}) for t in range(len(vocab))]) for T in (E, U))
heads = {L: [(mat(q), mat(k), mat([{a: 1} for a in v]), mat([{b: w} for b, w in v.values()])) for q, k, v in hs]
         for L, hs in H.items()}
ffn = {L: (mat([n[0] for n in ns]), np.array([n[1] for n in ns]), mat([n[2] for n in ns])) for L, ns in N.items()}

def forward(ids):
    x = W_E[ids]
    x[:, lane("one")] += 1
    for p in ("pos", "off"): x[:, lane(p)] += np.arange(len(ids))   # position goes in as a plain number
    for L in range(4):
        new = 0
        for q, k, v, o in heads.get(L, []):
            s = (x @ q.T) @ (x @ k.T).T
            s[np.triu_indices(len(ids), 1)] = -np.inf
            a = np.exp(s - s.max(1, keepdims=True)); a /= a.sum(1, keepdims=True)
            new = new + a @ (x @ v.T) @ o
        x = x + new
        i, b, o = ffn.get(L, (np.zeros((0, D)), np.zeros(0), np.zeros((0, D))))
        x = x + np.maximum(x @ i.T + b, 0) @ o
    return x[-1] @ W_U.T

text = {t: s for s, t in vocab.items()}
def chat(message, rng=np.random.default_rng(0)):
    ids = [BOS, USER, *[vocab[" " + w] for w in message.split()], BOT]; said = ""
    while len(ids) < 200:
        y = forward(ids); p = np.exp(y - y.max()); t = int(rng.choice(len(p), p=p / p.sum()))
        if t == END: return said
        ids.append(t); said += "" if text[t].startswith("<") else text[t]
    return said

if __name__ == "__main__":
    for m in ["hi", "make me a jade fox", "make a gold owl", "make a fox", "make a"]: print(f"{m} -> {chat(m)}")
    parts = [W_E, W_U, *(m for hs in heads.values() for h in hs for m in h), *(m for f in ffn.values() for m in f)]
    print(sum(np.count_nonzero(m) for m in parts), "weights")
