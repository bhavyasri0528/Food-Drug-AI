"""Run curated clinical DFI test set against live backend."""
import csv
import httpx
from pathlib import Path

BASE = Path(__file__).resolve().parent
CSV = BASE / "curated_test_set.csv"
API = "http://localhost:8000"

def predict(drug, food):
    r = httpx.post(
        f"{API}/predict_interaction",
        json={"drug_name": drug, "food_name": food},
        timeout=60,
    )
    if r.status_code != 200:
        return None, r.text[:100]
    return r.json(), None

correct = 0
total = 0
results = []

with open(CSV) as f:
    for row in csv.DictReader(f):
        drug = row["drug_name"]
        food = row["food_name"]
        expected = int(row["expected_class"])
        note = row["note"]

        data, err = predict(drug, food)
        if err:
            print(f"  SKIP  {drug:<15} x {food:<25} ({err})")
            continue

        predicted = data["interaction"]["combined_class"]
        conf = data["interaction"]["probabilities"][str(predicted)]
        cyp = data.get("cyp", {})
        shared = cyp.get("shared_enzymes", [])

        ok = predicted == expected
        correct += int(ok)
        total += 1

        marker = "OK  " if ok else "MISS"
        cyp_str = f" CYP:{','.join(shared)}" if shared else ""
        print(
            f"  {marker}  {drug:<15} x {food:<25}  "
            f"exp={expected} got={predicted} conf={conf*100:5.1f}%{cyp_str}"
        )
        results.append((drug, food, expected, predicted, ok, note))

print()
print(f"=== Curated evaluation: {correct}/{total} = {100*correct/max(total,1):.1f}% ===")

# Breakdown by expected class
for exp_cls in [0, 1, 2]:
    subset = [r for r in results if r[2] == exp_cls]
    if not subset:
        continue
    n_ok = sum(1 for r in subset if r[4])
    labels = {0: "Negative", 1: "Positive", 2: "Non-significant"}
    print(f"  {labels[exp_cls]}: {n_ok}/{len(subset)} = {100*n_ok/len(subset):.0f}%")