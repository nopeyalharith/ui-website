# PhishLens DL — SAIA2153 Phishing & Spam Email Detection UI

**Live Demo:** [https://nopeyalharith.github.io/ui-website/](https://nopeyalharith.github.io/ui-website/)

Interactive web UI and live neural phrase-inspection studio built for the **SAIA2153 Deep Learning Group Project** ([luqmanks/deep-learning-group-project](https://github.com/luqmanks/deep-learning-group-project)).

## Highlights

- **Live Neural Email Scanner & X-Ray**:
  - Faithful TypeScript port of `preprocessing.py` (`decode_email_codes`, `clean_text`, `tokenize(cues=False/True)`, `encode(MAX_LEN=200)`).
  - Exact 20,000-word vocabularies (`vocab_plain.json` & `vocab_cues.json`) and real L-BFGS binary cross-entropy `(1, 3, 4, 5)`-gram phrase weights trained on the 47,197 cleaned training emails (`~0.980` validation F1 in `< 2 ms` client-side).
  - Interactive **Conv1D Phrase Saliency (`k = 3, 4, 5`)**, **Cue-Token 200-Word Window Displacement Proof**, **200-Token Integer Tensor Matrix**, and live **Sigmoid Threshold (`τ`) Slider**.
- **Dataset & Leakage-Proof Pipeline Explorer**:
  - Visualizes the 6 constituent corpora (`CEAS_08`, `Enron`, `Ling`, `Nazario`, `Nigerian_Fraud`, `SpamAssasin`), the 6-stage deduplication & TF-IDF (`cos ≥ 0.90`) connected-component grouping (`61,119` clusters), token length distributions, top words per class, and one-click sample inspection.
- **Controlled Single-Variable Ablations**:
  - Compares **Baseline TextCNN (`0.9895 ± 0.0004`)**, **Experiment 1 BiLSTM (`0.9890 ± 0.0005`)**, and **Experiment 2 TextCNN + Cue Tokens (`0.9878 ± 0.0009`)** at matched `~2.08M` parameter counts, alongside interactive layer topologies and early-stopping loss dynamics.
- **Domain Shift & Unseen Source Stress Test**:
  - Side-by-side confusion matrices for the In-Distribution Test Set (`F1 = 0.986`, `ROC-AUC = 0.999`, `1.5%` false alarms) vs Unseen `SpamAssasin` (`F1 = 0.773`, `ROC-AUC = 0.965`, `17.5%` false alarms) with a live decision-threshold simulator.

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```
