"""Build augment_pairs.csv: known CYP substrates x key food inhibitors -> label 0."""
import joblib
import pandas as pd
import random
from collections import Counter
from pathlib import Path
from rdkit import Chem
from rdkit import RDLogger

RDLogger.DisableLog('rdApp.*')
BASE = Path('.')
random.seed(42)


def canon(s):
    try:
        m = Chem.MolFromSmiles(str(s))
        return Chem.MolToSmiles(m) if m else None
    except Exception:
        return None


drug_subs = joblib.load('cyp_drug_substrates.pkl')
print('substrate drugs:', len(drug_subs))

# Key inhibitors: resolve canonical SMILES (local CSV exact, then PubChem note)
food = pd.read_csv('food_compounds_cleaned.csv', usecols=['name', 'smiles'])
by_name = {}
for row in food.dropna().itertuples(index=False):
    cs = canon(row.smiles)
    if cs:
        by_name.setdefault(str(row.name).strip().casefold(), cs)

INH = {
    'bergamottin': by_name.get('bergamottin'),
    'dhb': None, 'bergapten': by_name.get('bergapten'),
    'naringin': by_name.get('naringin'),
    'naringenin': by_name.get('(s)-naringenin') or by_name.get('naringenin'),
    'egcg': by_name.get('epigallocatechin-3-gallate'),
}
# DHB + EGCG came via PubChem in the rebuild; pull their SMILES from the lookup
inh_lookup = joblib.load('cyp_food_inhibitors.pkl')
print('inhibitor lookup:', len(inh_lookup))
# Identify by matching: DHB/EGCG are the 2 entries NOT from local CSV matching
local_all = set(by_name.values())
outside = [k for k in inh_lookup if k not in local_all]
print('non-local lookup entries:', len(outside))
# Heuristic: DHB is the furanocoumarin (contains 'COc1c2ccoc2'), EGCG the catechin gallate
for k in outside:
    if 'COc1c2ccoc2' in k.replace('/', ''):
        INH['dhb'] = k
print('resolved:', {k: (v[:40] if v else None) for k, v in INH.items()})

# EGCG resolved from local CSV above; DHB came via PubChem (the single
# non-local lookup entry with a furanocoumarin core)
if INH['dhb'] is None:
    for k in outside:
        if 'COc1c2ccoc2' in k.replace('/', ''):
            INH['dhb'] = k
            break
print('dhb:', (INH['dhb'] or '')[:60])

assert all(INH.values()), f'unresolved: {[k for k, v in INH.items() if not v]}'

# Sample diverse substrate drugs per enzyme
by_enz = {'3A4': [], '1A2': [], '2C9': [], '2C19': [], '2D6': []}
for smi, enzs in drug_subs.items():
    for e in enzs:
        if e in by_enz:
            by_enz[e].append(smi)
print('substrates per enzyme:', {e: len(v) for e, v in by_enz.items()})

plan = [('3A4', ['bergamottin', 'dhb', 'bergapten', 'naringin'], 1200),
        ('1A2', ['naringenin', 'egcg'], 400),
        ('2C9', ['egcg', 'naringenin'], 400)]
pairs = set()
for enz, inhibitors, n in plan:
    pool = by_enz[enz]
    for _ in range(n):
        d = random.choice(pool)
        f = INH[random.choice(inhibitors)]
        pairs.add((d, f, enz))
print('augmented pairs:', len(pairs))

pd.DataFrame([{'drug_smiles': d, 'food_smiles': f, 'label': 0,
               'source': f'augment:{enz}'} for d, f, enz in sorted(pairs)]
             ).to_csv('augment_pairs.csv', index=False)
print('Saved augment_pairs.csv')
