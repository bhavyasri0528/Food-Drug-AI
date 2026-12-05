"""
Train 3-class XGBoost on ArcDFI + CYP450 features.
Features: 18 MOE + 10 CYP flags = 28 total.
Labels: 0=Negative, 1=Positive, 2=Non-significant (paper §2.1.3 scheme)
"""
import pandas as pd
import numpy as np
import joblib
import xgboost as xgb
import shap
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from rdkit import Chem
from rdkit import RDLogger

RDLogger.DisableLog('rdApp.*')

from biomed_features import compute_moe, pairwise_from_cached, FEATURE_18

BASE = Path(__file__).resolve().parent
DFI_PATH = BASE / "arcdfi_data" / "dfi_final.csv"
DRUG_SUBS_PATH = BASE / "cyp_drug_substrates.pkl"
FOOD_INH_PATH = BASE / "cyp_food_inhibitors.pkl"

CYP_ENZYMES = ["1A2", "2C9", "2C19", "2D6", "3A4"]
SAMPLE_PER_CLASS = 30_000

FEATURE_28 = list(FEATURE_18) + [f"drug_sub_{e}" for e in CYP_ENZYMES] + [f"food_inh_{e}" for e in CYP_ENZYMES]

def canon(s):
    try:
        m = Chem.MolFromSmiles(str(s))
        return Chem.MolToSmiles(m) if m else None
    except Exception:
        return None

print("Loading CYP lookup tables...")
drug_subs = joblib.load(DRUG_SUBS_PATH)
food_inh = joblib.load(FOOD_INH_PATH)
print(f"  {len(drug_subs)} drug substrates, {len(food_inh)} food inhibitors")

print("\nReading ArcDFI (chunked)...")
chunks = pd.read_csv(
    DFI_PATH,
    usecols=['drugcompound_smiles', 'foodcompound_smiles', 'dfi_label', 'split'],
    chunksize=50_000,
    engine='python',
    on_bad_lines='skip',
)

rows = []
for chunk in chunks:
    chunk = chunk[chunk['split'] == 'train']
    rows.append(chunk)
    total = sum(len(r) for r in rows)
    if total > 200_000:
        break

df = pd.concat(rows, ignore_index=True)
print(f"Loaded {len(df)} training rows")

print("\nAssigning 3-class labels using CYP rules...")
def assign_label(row):
    d = canon(row['drugcompound_smiles'])
    f = canon(row['foodcompound_smiles'])
    d_subs = drug_subs.get(d, set()) if d else set()
    f_inh = food_inh.get(f, set()) if f else set()
    shared = d_subs & f_inh

    if shared:
        return 0  # CYP conflict → Negative
    if row['dfi_label'] == True:
        return 1  # interaction, no CYP → Positive
    return 2  # no interaction → Non-significant

df['label_3'] = df.apply(assign_label, axis=1)
print("\nLabel distribution:")
print(df['label_3'].value_counts().sort_index())

# Sample balanced
samples = []
for cls in [0, 1, 2]:
    subset = df[df['label_3'] == cls]
    n = min(SAMPLE_PER_CLASS, len(subset))
    if n > 0:
        samples.append(subset.sample(n=n, random_state=42))
    print(f"  Class {cls}: using {n} of {len(subset)}")
df_sample = pd.concat(samples).sample(frac=1, random_state=42).reset_index(drop=True)
print(f"\nTotal training samples: {len(df_sample)}")

_drug_cache = {}
_food_cache = {}

def get_moe(s, cache):
    if s in cache: return cache[s]
    m = compute_moe(s)
    cache[s] = m
    return m

def build_cyp_row(d_smi, f_smi):
    d = canon(d_smi)
    f = canon(f_smi)
    d_subs = drug_subs.get(d, set()) if d else set()
    f_inh = food_inh.get(f, set()) if f else set()
    cyp = [1.0 if e in d_subs else 0.0 for e in CYP_ENZYMES] + \
          [1.0 if e in f_inh else 0.0 for e in CYP_ENZYMES]
    return cyp, d_subs, f_inh

print("\nComputing 28 features per pair (slow, ~15-25 min)...")
feats, labels = [], []
errors = 0
for i, row in df_sample.iterrows():
    d_moe = get_moe(str(row['drugcompound_smiles']), _drug_cache)
    f_moe = get_moe(str(row['foodcompound_smiles']), _food_cache)
    if d_moe is None or f_moe is None:
        errors += 1; continue
    moe = pairwise_from_cached(d_moe, f_moe)
    if moe is None:
        errors += 1; continue
    cyp, _, _ = build_cyp_row(row['drugcompound_smiles'], row['foodcompound_smiles'])
    feats.append(moe + cyp)
    labels.append(int(row['label_3']))
    if (i + 1) % 5000 == 0:
        print(f"  {i+1}/{len(df_sample)}  (errors: {errors})")

X = np.asarray(feats, dtype=float)
y = np.asarray(labels)
print(f"\nValid: {len(X)}, skipped: {errors}")
print("Final label counts:", np.bincount(y))

# Supervised augmentation: known CYP substrate x key food inhibitor pairs
# are label 0 by the same CYP-conflict rule (teaches furanocoumarin-type
# chemistry the base set never shows). Optional; skipped if file missing.
AUG_PATH = BASE / "augment_pairs.csv"
if AUG_PATH.exists():
    aug = pd.read_csv(AUG_PATH)
    added = 0
    for row in aug.itertuples(index=False):
        d_moe = get_moe(str(row.drug_smiles), _drug_cache)
        f_moe = get_moe(str(row.food_smiles), _food_cache)
        if d_moe is None or f_moe is None:
            continue
        moe = pairwise_from_cached(d_moe, f_moe)
        if moe is None:
            continue
        cyp, _, _ = build_cyp_row(row.drug_smiles, row.food_smiles)
        feats.append(moe + cyp)
        labels.append(int(row.label))
        added += 1
    X = np.asarray(feats, dtype=float)
    y = np.asarray(labels)
    print(f"Augmentation: +{added} rows -> label counts: {np.bincount(y)}")

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

print(f"\nTraining 3-class XGBoost on {len(X_train)} samples...")
model = xgb.XGBClassifier(
    n_estimators=300,
    max_depth=7,
    learning_rate=0.08,
    objective='multi:softprob',
    num_class=3,
    random_state=42,
    n_jobs=-1,
)
model.fit(X_train, y_train)

y_pred = model.predict(X_test)
acc = accuracy_score(y_test, y_pred)
print(f"\n=== Test Accuracy: {acc:.4f} ===\n")
print(classification_report(
    y_test, y_pred, digits=4,
    labels=[0, 1, 2],
    target_names=['Negative', 'Positive', 'Non-significant'],
    zero_division=0,
))
print("Confusion matrix:")
print(confusion_matrix(y_test, y_pred, labels=[0, 1, 2]))

joblib.dump(model, BASE / "xgb_pairwise.pkl")
joblib.dump(shap.TreeExplainer(model), BASE / "shap_explainer.pkl")
joblib.dump(FEATURE_28, BASE / "feature_names.pkl")
print("\nSaved: xgb_pairwise.pkl, shap_explainer.pkl, feature_names.pkl (28 features)")
print(f"Model classes: {list(model.classes_)}")