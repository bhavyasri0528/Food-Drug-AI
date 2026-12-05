"""Export per-medicine accuracy from a completed grouped evaluation run."""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd


def export(run, output):
    records = pd.read_csv(run / "selected_records.csv", usecols=["row_id", "drug_canon", "label"])
    records = records.set_index("row_id")
    if not records.index.is_unique:
        raise ValueError("Duplicate evaluation record IDs")
    with np.load(run / "out_of_fold_probabilities.npz") as predictions:
        ids = predictions["row_ids"]
        if len(np.unique(ids)) != len(ids):
            raise ValueError("Duplicate prediction row IDs")
        rows = records.loc[ids].copy()
        labels = predictions["y_true"]
        scores = predictions["drug_probabilities"]
        if not np.array_equal(rows["label"], labels) or rows["drug_canon"].isna().any():
            raise ValueError("Incomplete or mismatched evaluation records")
        if scores.shape != (len(rows), 3) or not np.isfinite(scores).all():
            raise ValueError("Invalid held-out drug scores")
        rows["correct"] = scores.argmax(axis=1) == labels
    counts = rows.groupby("drug_canon").correct.agg(tested="size", correct="sum")
    output.write_text(counts.to_json(orient="index"), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    export(args.run, args.output)
