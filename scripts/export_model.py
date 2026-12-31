"""Run from the ML repo root AFTER spam_detector.py has finished:
    python path/to/export_model.py path/to/ui-website/public/model
"""
import json, shutil, sys
from pathlib import Path
sys.path.insert(0, ".")
import keras, numpy as np, pandas as pd
from preprocessing import clean_text, encode
from spam_detector import EXPERIMENTS, metrics

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
scores = pd.read_csv("results/experiments.csv").groupby("experiment", sort=False).f1.mean()
cfg = EXPERIMENTS[scores.idxmax()]
if cfg["model"] != "cnn":
    raise SystemExit("The BiLSTM won. The website only runs the CNN: add LSTM support in model.ts first.")
cues = cfg["text"] == "cues"
model = keras.models.load_model("results/spam_model.keras")
vocab = Path("results/vocabulary.txt").read_text(encoding="utf-8").split("\n")
ids = {t: i for i, t in enumerate(vocab)}

emb = next(l for l in model.layers if isinstance(l, keras.layers.Embedding)).get_weights()[0]
convs = sorted((l for l in model.layers if isinstance(l, keras.layers.Conv1D)), key=lambda l: l.kernel_size[0])
kernel, bias = next(l for l in model.layers if isinstance(l, keras.layers.Dense)).get_weights()
parts = [emb] + [w for l in convs for w in l.get_weights()] + [kernel]
np.concatenate([p.ravel() for p in parts]).astype("<f4").tofile(out / "weights.bin")

# Parity checks: the website must reproduce these Python probabilities
samples = [("Meeting tomorrow", "Can we move our project meeting to 3pm? Thanks."),
           ("Verify your account", "<a href='http://bad.example.com'>Click here</a> within 24 hours or lose $500!"),
           ("=?UTF-8?B?V2lubmVy?=", "You won 1000000 dollars. Mail claims @ prize . com &amp; reply now")]
x = np.array([encode(clean_text(s, b), ids, cues) for s, b in samples])
probs = model.predict(x, verbose=0).ravel()

held_out = {}
arrays = np.load("processed/sequences.npz")
for name in ("test", "external"):
    y = pd.read_csv(f"processed/{name}.csv").label
    p = model.predict(arrays[f"X_{cfg['text']}_{name}"], batch_size=512, verbose=0).ravel()
    held_out[name] = dict(metrics(y, p), false_alarm=float((p[y.values == 0] > 0.5).mean()))

info = dict(cues=cues, embed=emb.shape[1], filters=convs[0].filters, bias=float(bias[0]), vocab=vocab,
            metrics=held_out, checks=[dict(subject=s, body=b, prob=float(p)) for (s, b), p in zip(samples, probs)])
(out / "model.json").write_text(json.dumps(info), encoding="utf-8")
for png in ("learning_curves.png", "final_evaluation.png"):
    shutil.copy(f"results/{png}", out / png)
print("Exported to", out)
