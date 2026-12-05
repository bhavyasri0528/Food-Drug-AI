"""
Live evaluation of the deployed Food_DrugAI pipeline.
Hits the running FastAPI server with the paper's Table 5 pairs,
compares predicted classes against expected labels.

Run with the backend server up:
    python live_eval.py
"""
import json
import httpx

API = "http://localhost:8000"

# From the paper's Table 5 (Kha et al., Sensors 2023):
# drugs that should NOT be taken with specific food compounds.
# Expected class follows the 3-class scheme:
#   0 = Negative (CYP-shared conflict), 1 = Positive (real non-CYP
#   interaction: chelation, synergy, induction...), 2 = Non-significant.
TABLE5_PAIRS = [
    ("Tetracycline", "Calcium", 1),
    ("Methotrexate", "Ethanol", 1),
    ("Diazepam", "Ethanol", 1),
    ("Nitroglycerin", "Ethanol", 1),
    ("Digoxin", "Hyperforin", 1),  # induction: no inhibitor flags
    ("Nisoldipine", "Bergamottin", 0),
    ("Midazolam", "Bergamottin", 0),
    ("Warfarin", "Quercetin", 0),
    ("Warfarin", "Dimethyl disulfide", 1),
]

# Additional sanity checks (positive / non-significant)
SANITY_PAIRS = [
    ("Midazolam", "Oleic acid",      None),  # unsure — let's see what it says
    ("Metformin", "Glucose",         2),     # non-significant
    ("Ibuprofen", "Caffeine",        2),     # non-significant
]


def predict(drug: str, food: str):
    r = httpx.post(
        f"{API}/predict_interaction",
        json={"drug_name": drug, "food_name": food},
        timeout=30,
    )
    if r.status_code != 200:
        return None, r.text[:120]
    return r.json(), None


def main():
    print("=" * 70)
    print("LIVE PIPELINE EVALUATION")
    print("=" * 70)

    print("\n[Paper Table 5 pairs — scheme-correct expectations]")
    correct = total = 0
    unsafe_missed = 0
    for drug, food, expected in TABLE5_PAIRS:
        data, err = predict(drug, food)
        if err:
            print(f"  {drug:<16} x {food:<20} SKIP  ({err})")
            continue
        cls = data["interaction"]["combined_class"]
        conf = data["interaction"]["probabilities"][str(cls)]
        ok = cls == expected
        # Safety view: every Table 5 pair must at least NOT read "no interaction"
        safe = cls != 2
        unsafe_missed += int(not safe)
        correct += int(ok)
        total += 1
        mark = "OK " if ok else "MISS"
        flag = "" if safe else "  <-- UNSAFE-AS-SAFE"
        print(
            f"  {drug:<16} x {food:<20} "
            f"{mark}  class={cls} (exp={expected}) conf={conf*100:5.1f}%{flag}"
        )
    if total:
        print(f"\n  Scheme-match: {correct}/{total} = {100*correct/total:.1f}%")
        print(f"  Unsafe-as-safe (predicted 2): {unsafe_missed}/{total}")

    print("\n[Sanity pairs]")
    for entry in SANITY_PAIRS:
        drug, food = entry[0], entry[1]
        expected = entry[2]
        data, err = predict(drug, food)
        if err:
            print(f"  {drug:<16} x {food:<20} SKIP  ({err})")
            continue
        cls = data["interaction"]["combined_class"]
        label = data["interaction"]["class_label"]
        conf = data["interaction"]["probabilities"][str(cls)]
        exp_str = f"expected={expected}" if expected is not None else "no expectation"
        print(
            f"  {drug:<16} x {food:<20} "
            f"class={cls} ({label}) conf={conf*100:5.1f}%  [{exp_str}]"
        )

    print("\n" + "=" * 70)


if __name__ == "__main__":
    main()