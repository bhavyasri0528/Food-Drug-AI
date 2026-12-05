"""
Extract CYP450 substrate (drug) + inhibitor (food) info from ArcDFI.
Chunked read to handle malformed rows.
"""
import pandas as pd
import joblib
from pathlib import Path
from rdkit import Chem
from rdkit import RDLogger

RDLogger.DisableLog('rdApp.*')

BASE = Path(__file__).resolve().parent
DFI_PATH = BASE / "arcdfi_data" / "dfi_final.csv"

CYP_ENZYMES = ["1A2", "2C9", "2C19", "2D6", "3A4"]
SUBS_COLS = [f"{e}_Sub" for e in CYP_ENZYMES]
INH_COLS = [f"{e}_Inh" for e in CYP_ENZYMES]
WANT = ["drugcompound_smiles", "foodcompound_smiles"] + SUBS_COLS + INH_COLS


def canon(smiles):
    try:
        mol = Chem.MolFromSmiles(str(smiles))
        if mol is None:
            return None
        return Chem.MolToSmiles(mol)
    except Exception:
        return None


drug_subs = {}
food_inh = {}
row_count = 0
skipped = 0

print("Reading ArcDFI in chunks of 50k...")
chunks = pd.read_csv(
    DFI_PATH,
    usecols=WANT,
    chunksize=50_000,
    engine="python",
    on_bad_lines="skip",
)

for chunk in chunks:
    row_count += len(chunk)
    if row_count % 100_000 < 50_000:
        print(f"  processed ~{row_count} rows")

    for _, row in chunk.iterrows():
        # Drug side
        csmi = canon(row["drugcompound_smiles"])
        if csmi is not None:
            subs = set()
            for col, enz in zip(SUBS_COLS, CYP_ENZYMES):
                if pd.notna(row[col]) and row[col] is True:
                    subs.add(enz)
            if subs:
                drug_subs.setdefault(csmi, set()).update(subs)

        # Food side
        fsmi = canon(row["foodcompound_smiles"])
        if fsmi is not None:
            inhs = set()
            for col, enz in zip(INH_COLS, CYP_ENZYMES):
                if pd.notna(row[col]) and row[col] is True:
                    inhs.add(enz)
            if inhs:
                food_inh.setdefault(fsmi, set()).update(inhs)

print(f"\nTotal rows processed: {row_count}")
print(f"Drug substrates (unique SMILES): {len(drug_subs)}")
print(f"Food inhibitors  (unique SMILES): {len(food_inh)}")

joblib.dump(drug_subs, BASE / "cyp_drug_substrates.pkl")
joblib.dump(food_inh, BASE / "cyp_food_inhibitors.pkl")
print("\nSaved: cyp_drug_substrates.pkl, cyp_food_inhibitors.pkl")