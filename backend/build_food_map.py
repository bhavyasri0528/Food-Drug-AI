"""
Build backend/food_to_compounds.pkl: whole food -> constituent compounds.

Two paths (auto-selected):
  FULL    — backend/foodb_raw/ contains Food.csv + Content.csv + Compound.csv
            (FooDB bulk dump). Inspects real headers, joins on IDs, ranks
            compounds per food by content amount, caps at 25, RDKit-validates.
  CURATED — fallback from whole_foods_curated.csv (characteristic bioactive
            compounds per food). SMILES resolved via local CSV then PubChem.

Either way the output schema is identical:
  {food_name_casefolded: {"food_name": str,
                          "compounds": [{"name": str, "smiles": str}, ...]}}

Run:  venv/Scripts/python build_food_map.py
"""
import joblib
import httpx
import pandas as pd
from pathlib import Path
from urllib.parse import quote
from rdkit import Chem
from rdkit import RDLogger
from rdkit.Chem import Descriptors

RDLogger.DisableLog('rdApp.*')
BASE = Path(__file__).resolve().parent
RAW = BASE / "foodb_raw"
if not (RAW / "Food.csv").exists() and (BASE / "foodb_2020_04_07_csv" / "Food.csv").exists():
    RAW = BASE / "foodb_2020_04_07_csv"
OUT = BASE / "food_to_compounds.pkl"
MAX_PER_FOOD = 25


def canon(s):
    try:
        m = Chem.MolFromSmiles(str(s))
        return Chem.MolToSmiles(m) if m else None
    except Exception:
        return None


# Nutritionally meaningful elements: kept even though they are tiny.
# Everything else sub-molecular (bulk gases, water, bare carbon/sulfur…)
# is a FooDB bulk-annotation artifact, not a screenable constituent.
MINERALS = {
    "calcium", "iron", "magnesium", "zinc", "potassium", "sodium",
    "phosphorus", "iodine", "selenium", "copper", "manganese",
    "chromium", "molybdenum", "fluoride", "chloride",
}


def keep_compound(name, smiles):
    """True for screenable food constituents.

    Drops elemental artifacts: <3 heavy atoms, or single-element molecules
    (N2, O2, O3, bare C/S…), unless a nutritionally relevant mineral.
    """
    if str(name).strip().casefold() in MINERALS:
        return True
    try:
        mol = Chem.MolFromSmiles(str(smiles))
        if mol is None:
            return False
        if Descriptors.HeavyAtomCount(mol) < 3:
            return False
        if len({a.GetSymbol() for a in mol.GetAtoms()}) == 1:
            return False
        return True
    except Exception:
        return False


def pubchem_smiles(name):
    """Lenient resolver: first CID wins (map-building only)."""
    try:
        r = httpx.get(
            "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/"
            + quote(name) + "/cids/JSON",
            timeout=20, headers={"User-Agent": "FoodDrugAI-Educational/5.0"})
        if r.status_code != 200:
            return None
        cids = r.json().get("IdentifierList", {}).get("CID", [])
        if not cids:
            return None
        r = httpx.get(
            "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/"
            f"{cids[0]}/property/IsomericSMILES/JSON",
            timeout=20, headers={"User-Agent": "FoodDrugAI-Educational/5.0"})
        if r.status_code != 200:
            return None
        props = r.json().get("PropertyTable", {}).get("Properties", [])
        if not props:
            return None
        return props[0].get("IsomericSMILES") or props[0].get("SMILES")
    except Exception:
        return None


def to_mg(value, unit):
    try:
        v = float(value)
    except (TypeError, ValueError):
        return 0.0
    u = str(unit).strip().lower().replace("μ", "u").replace("µ", "u")
    for prefix, mult in (("mcg", 1e-3), ("ug", 1e-3), ("mg", 1.0),
                         ("ng", 1e-6), ("pg", 1e-9), ("g", 1000.0),
                         ("%", 1000.0), ("percent", 1000.0)):
        if u.startswith(prefix):
            return v * mult
    return 0.0


def build_full():
    print("FULL path: reading FooDB dump...")
    food = pd.read_csv(RAW / "Food.csv", usecols=["id", "name"])
    print("  Food.csv: id, name OK —", len(food), "foods")
    compound = pd.read_csv(RAW / "Compound.csv", usecols=["id", "public_id"])
    print("  Compound.csv: id, public_id OK —", len(compound), "compounds")

    # Structures come from our validated local CSV via FooDB public_id.
    local = {}
    for row in pd.read_csv(BASE / "food_compounds_cleaned.csv",
                           usecols=["public_id", "name",
                                    "smiles"]).dropna().itertuples(index=False):
        cs = canon(row.smiles)
        if cs:
            local[str(row.public_id).strip()] = {
                "name": str(row.name).strip(), "smiles": cs}
    print(f"  Local validated structures: {len(local)}")

    comp_pid = {r.id: str(r.public_id).strip()
                for r in compound.itertuples(index=False)}
    del compound

    food_name = {r.id: str(r.name).strip()
                 for r in food.itertuples(index=False)}
    del food

    # Stream the 5M-row Content table: keep Compound sources only,
    # normalize amounts to mg, track max per (food, compound).
    best = {}
    n_comp = 0
    chunks = pd.read_csv(RAW / "Content.csv",
                         usecols=["food_id", "source_type", "source_id",
                                  "orig_content", "orig_unit"],
                         chunksize=200_000, engine="python",
                         on_bad_lines="skip")
    for ch in chunks:
        ch = ch[ch["source_type"] == "Compound"]
        for row in ch.itertuples(index=False):
            if row.food_id not in food_name:
                continue
            pid = comp_pid.get(row.source_id)
            if not pid or pid not in local:
                continue
            n_comp += 1
            mg = to_mg(row.orig_content, row.orig_unit)
            key = (row.food_id, pid)
            if key not in best or mg > best[key]:
                best[key] = mg
    print(f"  Content rows (resolved compounds): {n_comp}")

    # Per food: rank by mg, cap 25, then guarantee known CYP inhibitors.
    inhibitors = set(joblib.load(BASE / "cyp_food_inhibitors.pkl"))
    per_food = {}
    for (fid, pid), mg in best.items():
        per_food.setdefault(fid, []).append((mg, pid))
    del best

    food_map = {}
    for fid, items in per_food.items():
        items.sort(reverse=True)
        picked = []
        seen = set()
        for mg, pid in items:
            if len(picked) >= MAX_PER_FOOD:
                break
            smi = local[pid]["smiles"]
            nm = local[pid]["name"]
            if smi in seen or not keep_compound(nm, smi):
                continue
            seen.add(smi)
            picked.append({"name": nm, "smiles": smi,
                           "mg": mg, "_inh": smi in inhibitors})
        # Guarantee inhibitors: append any missing, then keep top 25
        # with inhibitors ranked first so they are never trimmed.
        have = {c["smiles"] for c in picked}
        for mg, pid in items:
            smi = local[pid]["smiles"]
            if smi in inhibitors and smi not in have:
                have.add(smi)
                picked.append({"name": local[pid]["name"], "smiles": smi,
                               "mg": mg, "_inh": True})
        picked = sorted(picked, key=lambda c: (c["_inh"], c["mg"]),
                        reverse=True)[:MAX_PER_FOOD]
        compounds = [{"name": c["name"], "smiles": c["smiles"]} for c in picked]
        if not compounds:
            continue
        fname = food_name[fid]
        food_map[fname.casefold()] = {"food_name": fname,
                                      "compounds": compounds}
    return food_map


def build_curated():
    print("CURATED path: whole_foods_curated.csv + PubChem resolution...")
    local = {}
    for row in pd.read_csv(BASE / "food_compounds_cleaned.csv",
                           usecols=["name", "smiles"]).dropna().itertuples(index=False):
        cs = canon(row.smiles)
        if cs:
            local.setdefault(str(row.name).strip().casefold(), cs)

    df = pd.read_csv(BASE / "whole_foods_curated.csv")
    grouped, skipped = {}, []
    for row in df.itertuples(index=False):
        food, comp = str(row.food_name).strip(), str(row.compound_name).strip()
        cs = local.get(comp.casefold()) or canon(pubchem_smiles(comp))
        if not cs:
            skipped.append(f"{food} / {comp}")
            continue
        key = food.casefold()
        entry = grouped.setdefault(key, {"food_name": food, "compounds": []})
        if len(entry["compounds"]) < MAX_PER_FOOD and all(
                c["smiles"] != cs for c in entry["compounds"]):
            if keep_compound(comp, cs):
                entry["compounds"].append({"name": comp, "smiles": cs})
            else:
                skipped.append(f"{food} / {comp} (elemental artifact)")
    print(f"  skipped (unresolvable): {len(skipped)}")
    for s in skipped:
        print("   -", s)
    return grouped


def main():
    if (RAW / "Food.csv").exists() and (RAW / "Content.csv").exists() \
            and (RAW / "Compound.csv").exists():
        food_map = build_full()
    else:
        print("No FooDB dump in backend/foodb_raw/ — using curated fallback.")
        food_map = build_curated()

    joblib.dump(food_map, OUT)
    n = len(food_map)
    avg = sum(len(v["compounds"]) for v in food_map.values()) / max(n, 1)
    print(f"\nSaved {OUT}: {n} whole foods, "
          f"avg {avg:.1f} compounds/food")
    print("Sample foods:")
    for k in sorted(food_map)[:5]:
        v = food_map[k]
        names = ", ".join(c["name"] for c in v["compounds"][:4])
        print(("  " + v["food_name"] + ": " + names).encode(
            "ascii", "replace").decode())


if __name__ == "__main__":
    main()
