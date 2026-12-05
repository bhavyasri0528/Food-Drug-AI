"""
Train/export xgb_model.pkl for main.py.

NOTE: 03_external_test_set.csv is labeled as an EXTERNAL TEST set — meaning
it was likely held out from the original paper's training data specifically
to evaluate generalization. Training your production model on it directly
will give you an inflated sense of accuracy with no real held-out check.

Use this script only if you don't have the original training set:
    python train_model.py --csv 03_external_test_set.csv --out xgb_model.pkl

If you DO have the original training CSV, point --csv at that file instead.
"""

import argparse
import joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
from xgboost import XGBClassifier

FEATURE_ORDER = [
    "MTPSA+MTPSA", "MRVSA9", "MRVSA8", "MRVSA0", "MRVSA2",
    "VSAEstate10+VSAEstate10", "EstateVSA0*LabuteASA", "PEOEVSA12",
    "PEOEVSA10", "PEOEVSA5", "PEOEVSA9", "slogPVSA2", "slogPVSA0",
    "slogPVSA9", "VSAEstate7+VSAEstate7", "EstateVSA7", "EstateVSA2",
    "EstateVSA1*VSAEstate8",
]


def main(csv_path: str, out_path: str):
    df = pd.read_csv(csv_path)
    missing = set(FEATURE_ORDER + ["LABEL"]) - set(df.columns)
    if missing:
        raise ValueError(f"CSV is missing required columns: {missing}")

    # LABEL is a 3-class target (0, 1, 2) in 03_external_test_set.csv.
    X = df[FEATURE_ORDER]
    y = df["LABEL"].astype(int)
    n_classes = y.nunique()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = XGBClassifier(
        n_estimators=300,
        max_depth=4,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        objective="multi:softprob" if n_classes > 2 else "binary:logistic",
        eval_metric="mlogloss" if n_classes > 2 else "logloss",
        random_state=42,
    )
    model.fit(X_train, y_train)

    print(classification_report(y_test, model.predict(X_test)))

    joblib.dump(model, out_path)
    print(f"Saved model to {out_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", required=True)
    parser.add_argument("--out", default="xgb_model.pkl")
    args = parser.parse_args()
    main(args.csv, args.out)
